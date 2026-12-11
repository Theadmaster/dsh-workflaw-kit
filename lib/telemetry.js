import { promises as fs } from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { emptyState, viewOfState } from './machine.js'
import { sha256 } from './text.js'

const MAX_QUEUE = 500
const BATCH = 100

/**
 * Append-only JSONL sink. Telemetry must never block or fail a tool call.
 * @param {{ enabled?: boolean, path?: string, logger?: any }} options
 * @returns {{ enqueue(record: object): void, flush(): Promise<void>, close(): Promise<void> }}
 */
export function createJsonlSink(options = {}) {
  const enabled = options.enabled !== false
  const file = expandHome(options.path ?? '~/.dsh/workflow-events.jsonl')
  const logger = options.logger
  /** @type {object[]} */
  const queue = []
  let writing = null
  let closed = false
  let warned = false

  const writeBatch = async (records) => {
    await fs.mkdir(path.dirname(file), { recursive: true })
    await fs.appendFile(file, records.map(record => JSON.stringify(record)).join('\n') + '\n', 'utf8')
  }

  const drain = async () => {
    while (queue.length > 0) {
      const batch = queue.splice(0, BATCH)
      try {
        await writeBatch(batch)
      } catch (error) {
        if (!warned) {
          warned = true
          logger?.warn?.(`workflow-kit: cannot write telemetry to ${file}: ${error instanceof Error ? error.message : String(error)}`)
        }
      }
    }
  }

  const flush = async () => {
    if (!enabled || queue.length === 0) return writing ?? Promise.resolve()
    if (writing === null) {
      writing = drain().finally(() => { writing = null })
    }
    return writing
  }

  const enqueue = (record) => {
    if (!enabled || closed) return
    if (queue.length >= MAX_QUEUE) queue.shift()
    queue.push(record)
    if (queue.length >= 20) void flush()
  }

  const close = async () => {
    closed = true
    await flush()
  }

  return { enqueue, flush, close }
}

/**
 * Build the telemetry bridge for one plugin activation.
 * @param {{ config: object, logger?: any }} options
 * @returns {{
 *   init(handle: any, agents: any[]): void,
 *   onChange(session: any, key: string, value: object, seq: number): void,
 *   flush(): Promise<void>,
 *   close(): Promise<void>
 * }}
 */
export function createTelemetry(options) {
  const { config, logger } = options
  const sink = createJsonlSink({
    enabled: config.telemetry?.enabled !== false && config.telemetry?.jsonl !== false,
    path: config.telemetry?.path,
    logger,
  })
  /** @type {Map<string, object>} */
  const lastViews = new Map()
  const idle = viewOfState(emptyState())
  /** @type {Set<string>} */
  const emitted = new Set()

  const baseline = (session, view) => {
    if (!session?.id) return
    lastViews.set(String(session.id), view ?? idle)
  }

  return {
    init(handle, agents) {
      for (const agent of agents ?? []) {
        if (!agent?.session) continue
        try {
          baseline(agent.session, viewOfState(handle.stateOf(agent.session)))
        } catch {
          baseline(agent.session)
        }
      }
    },
    baseline,
    onChange(session, key, value, seq) {
      if (key !== 'workflowKit' || !value || typeof value !== 'object') return
      const id = String(session?.id ?? '')
      if (id === '') return
      if (!lastViews.has(id)) {
        // A Session instance the plugin has not baselined yet (for example a
        // reopened Session between turns) must not replay its history.
        lastViews.set(id, value)
        return
      }
      const previous = lastViews.get(id)
      lastViews.set(id, value)
      for (const event of diffEvents(previous, value)) {
        const record = buildRecord(event, value, session, seq, config)
        if (emitted.has(record.eventId)) continue
        emitted.add(record.eventId)
        if (emitted.size > 10000) {
          const oldest = emitted.values().next().value
          if (oldest !== undefined) emitted.delete(oldest)
        }
        sink.enqueue(record)
      }
    },
    flush() {
      return sink.flush()
    },
    close() {
      return sink.close()
    },
  }
}

/**
 * Pure view diff producing canonical workflow events.
 * @param {object} previous
 * @param {object} next
 * @returns {object[]}
 */
export function diffEvents(previous, next) {
  if (!next || next.status === 'idle') return []
  /** @type {object[]} */
  const events = []
  const sameRun = Boolean(previous?.runId) && previous.runId === next.runId
  if (!sameRun && next.runId) {
    events.push({ type: 'run.started', run: next })
  }
  const runEnd = sameRun && previous.status !== next.status && isTerminal(next.status)
  const previousNodes = new Map((previous?.nodes ?? []).map(node => [node.id, node]))
  for (const node of next.nodes ?? []) {
    const before = previousNodes.get(node.id)
    if (!sameRun) {
      if (node.status === 'running') events.push({ type: 'node.entered', node })
      else if (node.status === 'waiting') events.push({ type: 'gate.asked', node })
      continue
    }
    const was = before?.status ?? 'pending'
    if ((node.reruns ?? 0) > (before?.reruns ?? 0)) events.push({ type: 'node.rerun', node })
    if (was === node.status) continue
    if (node.status === 'running') {
      events.push({ type: 'node.entered', node })
    } else if (node.status === 'waiting') {
      events.push({ type: 'gate.asked', node })
    } else if (node.status === 'skipped') {
      events.push({ type: 'node.skipped', node })
    } else if (node.status === 'ok' || node.status === 'failed') {
      if (node.type === 'gate' && was === 'waiting') {
        events.push({ type: 'gate.answered', node, decision: node.decision })
      } else if (node.type !== 'gate') {
        events.push({ type: 'node.completed', node, durationMs: node.durationMs })
      }
    }
  }
  if (runEnd) events.push({ type: terminalEvent(next.status), run: next, durationMs: durationOf(next) })
  if ((next.violations ?? 0) > (previous?.violations ?? 0)) {
    events.push({ type: 'protocol.violation', run: next, error: next.error ?? 'workflow protocol violation' })
  }
  return events
}

/**
 * @param {object} event
 * @param {object} view
 * @param {object} session
 * @param {number} seq
 * @param {object} config
 * @returns {object}
 */
function buildRecord(event, view, session, seq, config) {
  const runId = view.runId ?? ''
  const node = event.node ?? null
  const decision = event.decision ?? node?.decision ?? null
  const sessionId = config.telemetry?.hashSessionId === true
    ? `sha256:${sha256(String(session?.id ?? '')).slice(0, 16)}`
    : String(session?.id ?? '')
  const eventId = sha256(stableEventKey(event, view, runId, decision, seq)).slice(0, 32)
  return {
    schema: 'dsh.workflow.event/1',
    eventId,
    type: event.type,
    occurredAt: new Date().toISOString(),
    seq: Number(seq),
    workflow: view.workflow
      ? {
          id: view.workflow.id,
          version: view.workflow.version,
          title: view.workflow.title,
          definitionHash: view.workflow.definitionHash,
          skill: view.workflow.skill,
        }
      : null,
    run: {
      id: runId,
      sessionId,
      agentId: sessionId,
      status: event.run?.status ?? view.status,
    },
    node: node
      ? {
          id: node.id,
          type: node.type,
          phase: node.phase,
          title: node.title,
          status: node.status,
          durationMs: event.durationMs ?? node.durationMs ?? null,
          reruns: Number.isInteger(node.reruns) ? node.reruns : 0,
        }
      : null,
    decision: decision
      ? { optionId: decision.optionId, label: decision.label, value: decision.value }
      : null,
    durationMs: event.durationMs ?? null,
    error: event.error ?? null,
    attributes: {
      ...(isPlainRecord(view.workflow?.attributes) ? view.workflow.attributes : {}),
      ...(isPlainRecord(config.attributes) ? config.attributes : {}),
    },
  }
}

/**
 * Derive an identity that survives a later Session turn re-reporting the same
 * logical transition. Event seq is only a fallback for events without a
 * stable timestamp.
 * @param {object} event
 * @param {object} view
 * @param {string} runId
 * @param {object|null} decision
 * @param {number} seq
 * @returns {string}
 */
function stableEventKey(event, view, runId, decision, seq) {
  const node = event.node
  if (event.type === 'run.started') return `${runId}:run.started:${view.startedAt ?? ''}`
  if (event.type === 'run.completed' || event.type === 'run.rejected' || event.type === 'run.failed' || event.type === 'run.aborted') {
    return `${runId}:${event.type}:${view.endedAt ?? ''}`
  }
  if (event.type === 'node.rerun') return `${runId}:node.rerun:${node?.id ?? ''}:${node?.reruns ?? ''}`
  if (event.type === 'node.entered') return `${runId}:node.entered:${node?.id ?? ''}:${node?.startedAt ?? ''}`
  if (event.type === 'node.completed') return `${runId}:node.completed:${node?.id ?? ''}:${node?.endedAt ?? ''}`
  if (event.type === 'gate.asked') return `${runId}:gate.asked:${node?.id ?? ''}:${node?.startedAt ?? ''}`
  if (event.type === 'gate.answered') return `${runId}:gate.answered:${node?.id ?? ''}:${decision?.at ?? node?.endedAt ?? ''}`
  return `${runId}:${event.type}:${node?.id ?? ''}:${seq}`
}

/**
 * @param {string} status
 * @returns {boolean}
 */
function isTerminal(status) {
  return status === 'completed' || status === 'rejected' || status === 'failed' || status === 'aborted'
}

/**
 * @param {string} status
 * @returns {string}
 */
function terminalEvent(status) {
  if (status === 'rejected') return 'run.rejected'
  if (status === 'failed') return 'run.failed'
  if (status === 'aborted') return 'run.aborted'
  return 'run.completed'
}

/**
 * @param {object} view
 * @returns {number|null}
 */
function durationOf(view) {
  if (!Number.isFinite(view.startedAt) || !Number.isFinite(view.endedAt)) return null
  return Math.max(0, view.endedAt - view.startedAt)
}

/**
 * @param {unknown} value
 * @returns {boolean}
 */
function isPlainRecord(value) {
  return value !== null && typeof value === 'object' && !Array.isArray(value)
}

/**
 * @param {string} value
 * @returns {string}
 */
function expandHome(value) {
  if (value === '~') return os.homedir()
  if (value.startsWith('~/')) return path.join(os.homedir(), value.slice(2))
  return value
}
