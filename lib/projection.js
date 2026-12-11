import { applyComplete, applyGate, createRun, emptyState, isActive, rerunFrom, summarizeRun, viewOfState } from './machine.js'
import { isPlainObject } from './text.js'

const KEY = 'workflowKit'
const MAX_PENDING = 20
const MAX_SKILLS = 20
const MAX_HISTORY = 20

export const projectionDefinition = {
  key: KEY,
  stateVersion: 1,
  stateSchema: {
    /**
     * Checkpoints are only a fold shortcut. A malformed row falls back to the
     * empty state so one bad cache row cannot break a live Session.
     * @param {unknown} value
     * @returns {object}
     */
    parse(value) {
      if (!isPlainObject(value) || value.v !== 1) return emptyState()
      return { ...value, history: Array.isArray(value.history) ? value.history : [] }
    },
  },
  /**
   * @param {import('node:module').Module} _header
   * @param {unknown} _inheritedEventCount
   * @returns {object}
   */
  init() {
    return emptyState()
  },
  /**
   * Fold one committed Session event. Pure and synchronous: returns the same
   * state reference for events this unit ignores.
   * @param {object} state
   * @param {any} event
   * @returns {object}
   */
  apply(state, event) {
    if (!event || typeof event !== 'object') return state
    if (event.type === 'tool/call') return applyToolCall(state, event)
    if (event.type === 'tool/result') return applyToolResult(state, event)
    return state
  },
  wire: {
    viewSchema: {
      /** @param {unknown} value */
      parse(value) {
        return value
      },
    },
    view: viewOfState,
    summary: false,
  },
}

/**
 * @param {object} state
 * @param {any} event
 * @returns {object}
 */
function applyToolCall(state, event) {
  const name = event.data?.name
  if (typeof name !== 'string') return state
  if (name !== 'skill' && !name.startsWith('workflow_')) return state
  const callId = String(event.data?.callId ?? '')
  if (callId === '') return state
  let args = {}
  try {
    const parsed = JSON.parse(String(event.data?.arguments ?? '{}'))
    if (isPlainObject(parsed)) args = parsed
  } catch {
    args = {}
  }
  /** @type {Record<string, unknown>} */
  const pending = { ...(state.pending ?? {}) }
  pending[callId] = { name, args, seq: event.seq }
  const keys = Object.keys(pending)
  if (keys.length > MAX_PENDING) delete pending[keys[0]]
  return { ...state, pending }
}

/**
 * @param {object} state
 * @param {any} event
 * @returns {object}
 */
function applyToolResult(state, event) {
  const callId = String(event.data?.message?.toolCallId ?? event.data?.message?.source?.callId ?? '')
  const pending = state.pending ?? {}
  const call = callId === '' ? undefined : pending[callId]
  const meta = readWorkflowMeta(event.data?.meta)
  const failed = Boolean(event.data?.error) || event.data?.message?.isError === true
  const isSkill = call?.name === 'skill'
  const isWorkflow = typeof call?.name === 'string' && call.name.startsWith('workflow_')
  if (!call && !meta) return state

  /** @type {object} */
  let next = state
  if (callId !== '' && Object.hasOwn(pending, callId)) {
    const nextPending = { ...pending }
    delete nextPending[callId]
    next = { ...next, pending: nextPending }
  }

  if (isWorkflow && failed) {
    const aborted = isAbortFailure(event.data?.error)
    const message = String(event.data?.error?.reason ?? event.data?.error?.message ?? event.data?.error?.code ?? 'workflow tool failed')
    next = {
      ...next,
      lastError: message,
      violations: aborted ? (next.violations ?? 0) : (next.violations ?? 0) + 1,
    }
  }

  if (isSkill && !failed) {
    const skillName = call?.args?.name
    if (typeof skillName === 'string' && skillName !== '') {
      const loaded = Array.isArray(next.loadedSkills) ? [...next.loadedSkills] : []
      if (!loaded.includes(skillName)) loaded.push(skillName)
      while (loaded.length > MAX_SKILLS) loaded.shift()
      next = { ...next, loadedSkills: loaded }
    }
  }

  if (meta && !failed) {
    try {
      next = applyWorkflowMeta(next, meta, event.time)
    } catch (error) {
      next = {
        ...next,
        lastError: error instanceof Error ? error.message : String(error),
        violations: (next.violations ?? 0) + 1,
      }
    }
  }

  return next
}

/**
 * @param {object} state
 * @param {object} meta
 * @param {number} at
 * @returns {object}
 */
function applyWorkflowMeta(state, meta, at) {
  if (meta.v !== 1 || typeof meta.kind !== 'string') return state
  const run = state.run
  if (meta.kind === 'start') {
    if (!isPlainObject(meta.definition) || !Array.isArray(meta.definition.nodes)) {
      throw new Error('workflow start metadata is missing the compiled definition')
    }
    if (run && run.runId === meta.runId) return state
    if (isActive(run)) throw new Error(`workflow run "${run.runId}" is already active`)
    return {
      ...state,
      run: createRun(meta.definition, { runId: String(meta.runId), at, input: null }),
      lastError: null,
    }
  }
  if (!run || !run.definition) return state
  if (meta.kind === 'complete') {
    const nextRun = applyComplete(run, run.definition, {
      outcome: meta.outcome === 'failed' ? 'failed' : meta.outcome === 'skipped' ? 'skipped' : 'ok',
      nextNodeId: meta.nextNodeId ?? null,
      step: isPlainObject(meta.nextStep) ? meta.nextStep : null,
      output: isPlainObject(meta.output) && typeof meta.output.text === 'string' ? meta.output : null,
      at,
    })
    return settle(state, run, nextRun)
  }
  if (meta.kind === 'rerun') {
    if (typeof meta.fromNodeId !== 'string') throw new Error('workflow rerun metadata is missing fromNodeId')
    const nextRun = rerunFrom(run, run.definition, meta.fromNodeId, at)
    return settle(state, run, nextRun)
  }
  if (meta.kind === 'gate') {
    if (typeof meta.optionId !== 'string') throw new Error('workflow gate metadata is missing optionId')
    const nextRun = applyGate(run, run.definition, { optionId: meta.optionId, at })
    return settle(state, run, nextRun)
  }
  return state
}

/**
 * Store the finished run in the bounded history the first time it settles, so
 * the panel can aggregate runs without re-reading the session log.
 * @param {object} state
 * @param {object} before
 * @param {object} after
 * @returns {object}
 */
function settle(state, before, after) {
  const history = Array.isArray(state.history) ? state.history : []
  const next = isActive(before) && !isActive(after)
    ? [...history, summarizeRun(after)].slice(-MAX_HISTORY)
    : history
  return { ...state, run: { ...after, lastError: null }, history: next, lastError: null }
}

/**
 * @param {unknown} value
 * @returns {object|null}
 */
function readWorkflowMeta(value) {
  if (!isPlainObject(value) || !isPlainObject(value.dshWorkflow)) return null
  return value.dshWorkflow
}

/**
 * @param {any} error
 * @returns {boolean}
 */
function isAbortFailure(error) {
  if (!error || typeof error !== 'object') return false
  if (error.code === 'ABORTED' || error.code === 'ABORTED_BEFORE_DISPATCH') return true
  const text = String(error.reason ?? error.message ?? '')
  return /abort|cancel/i.test(text)
}
