import { getPath, isPlainObject, stableStringify } from './text.js'
import { requiredFields } from './validate.js'
import { describeWhen, layoutOf } from './graph.js'

/**
 * @typedef {object} RunNodeState
 * @property {'pending'|'running'|'waiting'|'ok'|'failed'|'skipped'} status
 * @property {number|null} startedAt
 * @property {number|null} endedAt
 * @property {number|null} askedAt
 * @property {object|null} decision
 * @property {number} visits
 */

/**
 * @returns {object}
 */
export function emptyState() {
  return {
    v: 1,
    loadedSkills: [],
    run: null,
    history: [],
    pending: {},
    violations: 0,
    lastError: null,
  }
}

/**
 * Compact, JSON-safe summary of a settled run. The projection keeps a bounded
 * list of these so the panel can show run statistics without re-reading the
 * session log.
 * @param {object} run
 * @returns {object}
 */
export function summarizeRun(run) {
  const nodes = Object.entries(run.nodes ?? {}).map(([id, state]) => ({
    id,
    title: nodeById(run.definition, id)?.title ?? id,
    status: state.status,
    durationMs: state.startedAt != null && state.endedAt != null ? Math.max(0, state.endedAt - state.startedAt) : null,
  }))
  const decisions = Object.entries(run.nodes ?? {})
    .filter(([, state]) => state.decision)
    .map(([id, state]) => ({
      nodeId: id,
      title: nodeById(run.definition, id)?.title ?? id,
      optionId: state.decision.optionId,
      label: state.decision.label,
    }))
  return {
    runId: run.runId,
    workflowId: run.workflowId,
    version: run.version,
    status: run.status,
    startedAt: run.startedAt,
    endedAt: run.endedAt,
    durationMs: run.startedAt != null && run.endedAt != null ? Math.max(0, run.endedAt - run.startedAt) : null,
    decisions,
    nodes,
  }
}

/**
 * Aggregate the finished runs of this session. Pure: the client receives the
 * numbers already computed.
 * @param {object[]} history
 * @returns {object}
 */
export function statsOf(history) {
  const entries = (Array.isArray(history) ? history : []).filter(entry => entry && typeof entry === 'object')
  const finished = entries.filter(entry => entry.status === 'completed' || entry.status === 'rejected' || entry.status === 'failed')
  const completed = finished.filter(entry => entry.status === 'completed').length
  const rejected = finished.filter(entry => entry.status === 'rejected').length
  const failed = finished.filter(entry => entry.status === 'failed').length
  const durations = finished.map(entry => entry.durationMs).filter(value => typeof value === 'number' && Number.isFinite(value))
  const decisions = new Map()
  for (const entry of finished) {
    for (const decision of entry.decisions ?? []) {
      const key = decision.label ?? decision.optionId ?? '?'
      decisions.set(key, (decisions.get(key) ?? 0) + 1)
    }
  }
  const timings = new Map()
  for (const entry of finished) {
    for (const node of entry.nodes ?? []) {
      if (node.status === 'skipped' || typeof node.durationMs !== 'number') continue
      const item = timings.get(node.id) ?? { id: node.id, title: node.title ?? node.id, total: 0, count: 0 }
      item.total += node.durationMs
      item.count += 1
      timings.set(node.id, item)
    }
  }
  return {
    runs: finished.length,
    completed,
    rejected,
    failed,
    avgDurationMs: durations.length > 0 ? Math.round(durations.reduce((sum, value) => sum + value, 0) / durations.length) : null,
    decisions: [...decisions.entries()].map(([label, count]) => ({ label, count })),
    nodes: [...timings.values()]
      .map(item => ({ id: item.id, title: item.title, runs: item.count, avgMs: Math.round(item.total / item.count) }))
      .sort((left, right) => right.avgMs - left.avgMs),
    recent: finished.slice(-6).reverse().map(entry => ({
      runId: entry.runId,
      workflowId: entry.workflowId,
      status: entry.status,
      durationMs: entry.durationMs ?? null,
      endedAt: entry.endedAt ?? null,
    })),
  }
}

/**
 * @param {object|null|undefined} run
 * @returns {boolean}
 */
export function isActive(run) {
  return Boolean(run && (run.status === 'running' || run.status === 'waiting-gate'))
}

/**
 * @param {object} definition
 * @param {string} nodeId
 * @returns {object|undefined}
 */
export function nodeById(definition, nodeId) {
  return definition.nodes.find(node => node.id === nodeId)
}

/**
 * @param {object} run
 * @param {object} definition
 * @returns {object}
 */
export function currentNode(run, definition) {
  const node = nodeById(definition, run.currentNode)
  if (!node) throw new Error(`workflow run ${run.runId} has no current node "${run.currentNode}"`)
  return node
}

/**
 * Start a run at the definition entry node.
 * @param {object} definition
 * @param {{ runId: string, at: number, input?: unknown }} options
 * @returns {object}
 */
export function createRun(definition, options) {
  const { runId, at, input = null } = options
  /** @type {Record<string, RunNodeState>} */
  const nodes = {}
  for (const node of definition.nodes) {
    nodes[node.id] = {
      status: 'pending',
      startedAt: null,
      endedAt: null,
      askedAt: null,
      decision: null,
      visits: 0,
      reruns: 0,
    }
  }
  const run = {
    runId,
    workflowId: definition.id,
    version: definition.version,
    definitionHash: definition.definitionHash,
    skill: definition.skill,
    status: 'running',
    startedAt: at,
    endedAt: null,
    updatedAt: at,
    currentNode: definition.entry,
    input,
    lastError: null,
    definition,
    nodes,
    outputs: {},
    trace: [],
  }
  enterNode(run, definition, definition.entry, at)
  return run
}

/**
 * Enter one node in place. Callers pass a fresh run clone.
 * @param {object} run
 * @param {object} definition
 * @param {string} nodeId
 * @param {number} at
 * @param {object} [step] How the run arrived here; recorded in the trace so the
 *   panel can show which branch was taken, not just which nodes ran.
 */
export function enterNode(run, definition, nodeId, at, step) {
  const node = nodeById(definition, nodeId)
  if (!node) throw new Error(`unknown workflow node "${nodeId}"`)
  const state = run.nodes[nodeId]
  state.visits += 1
  if (node.type !== 'end' && state.visits > definition.settings.maxLoops) {
    throw new Error(`workflow node "${nodeId}" exceeded maxLoops=${definition.settings.maxLoops}`)
  }
  state.status = node.type === 'gate' ? 'waiting' : node.type === 'end' ? 'ok' : 'running'
  state.startedAt = at
  state.endedAt = node.type === 'end' ? at : null
  state.askedAt = node.type === 'gate' ? at : null
  state.decision = null
  if (!Array.isArray(run.trace)) run.trace = []
  run.trace.push({
    from: step?.from ?? null,
    to: nodeId,
    kind: step?.kind ?? 'entry',
    label: step?.label ?? null,
    optionId: step?.optionId ?? null,
    at,
  })
  run.currentNode = nodeId
  run.updatedAt = at
  if (node.type === 'end') {
    skipPending(run, nodeId, at)
    run.status = node.endStatus
    run.endedAt = at
  } else if (node.type === 'gate') {
    run.status = 'waiting-gate'
    run.endedAt = null
  } else {
    run.status = 'running'
    run.endedAt = null
  }
}

/**
 * @param {object} node
 * @returns {string[]}
 */
function successorsOf(node) {
  if (node.type === 'gate') return node.options.map(option => option.next)
  if (node.type === 'end') return []
  return node.next.map(rule => rule.to)
}

/**
 * The node itself plus everything reachable from it.
 * @param {object} definition
 * @param {string} startId
 * @returns {Set<string>}
 */
export function descendantsOf(definition, startId) {
  const reached = new Set([startId])
  const queue = [startId]
  while (queue.length > 0) {
    const node = nodeById(definition, queue.shift())
    if (!node) continue
    for (const next of successorsOf(node)) {
      if (reached.has(next)) continue
      reached.add(next)
      queue.push(next)
    }
  }
  return reached
}

/**
 * Re-run from one node: the node and everything downstream lose their state
 * and are executed again; upstream results are kept. Restarting at the entry
 * node is therefore a full re-run.
 * @param {object} run
 * @param {object} definition
 * @param {string} fromNodeId
 * @param {number} at
 * @returns {object}
 */
export function rerunFrom(run, definition, fromNodeId, at) {
  const node = nodeById(definition, fromNodeId)
  if (!node) throw new Error(`unknown workflow node "${fromNodeId}"`)
  if (node.type === 'end') throw new Error(`node "${fromNodeId}" ends the run and cannot be re-run`)
  const affected = descendantsOf(definition, fromNodeId)
  const next = cloneRun(run)
  for (const id of affected) {
    if (!next.nodes[id]) continue
    next.nodes[id] = {
      status: 'pending',
      startedAt: null,
      endedAt: null,
      askedAt: null,
      decision: null,
      visits: 0,
      reruns: (next.nodes[id].reruns ?? 0) + (id === fromNodeId ? 1 : 0),
    }
    if (next.outputs) delete next.outputs[id]
  }
  const cut = next.trace.findIndex(step => affected.has(step.to))
  if (cut >= 0) next.trace = next.trace.slice(0, cut)
  next.status = 'running'
  next.endedAt = null
  next.lastError = null
  next.updatedAt = at
  if (fromNodeId === definition.entry) next.startedAt = at
  enterNode(next, definition, fromNodeId, at, { from: null, kind: 'rerun' })
  return next
}

/**
 * Resolve the next node from a task node's output.
 * @param {object} node
 * @param {unknown} output
 * @returns {string}
 */
export function resolveNext(node, output) {
  return resolveNextRule(node, output).to
}

/**
 * Same resolution, but returns the matched rule so the caller can record which
 * branch (the `when` guard) it took.
 * @param {object} node
 * @param {unknown} output
 * @returns {{ to: string, when?: object }}
 */
export function resolveNextRule(node, output) {
  for (const rule of node.next) {
    if (rule.when === undefined) return rule
    if (matchesWhen(rule.when, output)) return rule
  }
  throw new Error(`no next rule matched node "${node.id}"; provide the expected output fields`)
}

/**
 * @param {object} when
 * @param {unknown} output
 * @returns {boolean}
 */
export function matchesWhen(when, output) {
  const value = getPath(output, when.field)
  if (when.exists === true) return value !== undefined
  if (Array.isArray(when.in)) return when.in.some(entry => deepEqual(entry, value))
  if (Object.hasOwn(when, 'equals')) return deepEqual(when.equals, value)
  return false
}

/**
 * @param {unknown} left
 * @param {unknown} right
 * @returns {boolean}
 */
function deepEqual(left, right) {
  if (Object.is(left, right)) return true
  if (left === null || right === null || typeof left !== 'object' || typeof right !== 'object') return false
  return stableStringify(left) === stableStringify(right)
}

/**
 * Clone a run so the previous projection state stays untouched.
 * @param {object} run
 * @returns {object}
 */
export function cloneRun(run) {
  /** @type {Record<string, RunNodeState>} */
  const nodes = {}
  for (const [id, state] of Object.entries(run.nodes)) {
    nodes[id] = {
      ...state,
      decision: state.decision === null ? null : { ...state.decision },
    }
  }
  return {
    ...run,
    nodes,
    outputs: Object.fromEntries(Object.entries(run.outputs ?? {}).map(([id, value]) => [id, { ...value }])),
    trace: Array.isArray(run.trace) ? run.trace.map(entry => ({ ...entry })) : [],
    lastError: run.lastError,
  }
}

/**
 * Complete the current task node and advance using its declared next rules.
 * @param {object} run
 * @param {object} definition
 * @param {{ outcome?: 'ok'|'failed'|'skipped', output?: unknown, at: number }} options
 * @returns {object}
 */
export function completeNode(run, definition, options) {
  const { outcome = 'ok', output, at } = options
  const node = currentNode(run, definition)
  if (node.type !== 'task') throw new Error(`node "${node.id}" is not a task node`)
  const next = cloneRun(run)
  const state = next.nodes[node.id]
  state.status = outcome === 'ok' ? 'ok' : outcome === 'skipped' ? 'skipped' : 'failed'
  state.endedAt = at
  next.updatedAt = at
  if (output && typeof output.text === 'string') next.outputs[node.id] = { text: output.text, truncated: output.truncated === true }
  if (outcome === 'failed') {
    next.status = 'failed'
    next.endedAt = at
    next.lastError = `node "${node.id}" failed`
    skipPending(next, node.id, at)
    return next
  }
  const target = resolveNextRule(node, output)
  enterNode(next, definition, target.to, at, {
    from: node.id,
    kind: target.when ? 'when' : 'next',
    label: describeWhen(target.when),
  })
  return next
}

/**
 * Projection-side completion: trusts the next node id recorded by the tool.
 * @param {object} run
 * @param {object} definition
 * @param {{ outcome?: 'ok'|'failed'|'skipped', nextNodeId?: string|null, step?: object|null, at: number }} options
 * @returns {object}
 */
export function applyComplete(run, definition, options) {
  const { outcome = 'ok', nextNodeId = null, step = null, output = null, at } = options
  const node = nodeById(definition, run.currentNode)
  if (!node) throw new Error(`unknown current node "${run.currentNode}"`)
  const next = cloneRun(run)
  const state = next.nodes[node.id]
  state.status = outcome === 'ok' ? 'ok' : outcome === 'skipped' ? 'skipped' : 'failed'
  state.endedAt = at
  next.updatedAt = at
  if (output && typeof output.text === 'string') next.outputs[node.id] = { text: output.text, truncated: output.truncated === true }
  if (outcome === 'failed') {
    next.status = 'failed'
    next.endedAt = at
    next.lastError = `node "${node.id}" failed`
    skipPending(next, node.id, at)
    return next
  }
  if (!nextNodeId) throw new Error(`completion of node "${node.id}" is missing nextNodeId`)
  const walked = step && step.from === node.id && step.to === nextNodeId
    ? { from: node.id, kind: typeof step.kind === 'string' ? step.kind : 'next', label: step.label ?? null }
    : { from: node.id, kind: 'next', label: null }
  enterNode(next, definition, nextNodeId, at, walked)
  return next
}

/**
 * Answer the current gate and advance by the selected option.
 * @param {object} run
 * @param {object} definition
 * @param {{ optionId: string, at: number }} options
 * @returns {object}
 */
export function answerGate(run, definition, options) {
  const { optionId, at } = options
  const node = currentNode(run, definition)
  if (node.type !== 'gate') throw new Error(`node "${node.id}" is not a gate node`)
  const option = node.options.find(candidate => candidate.id === optionId)
  if (!option) throw new Error(`unknown gate option "${optionId}" for gate "${node.id}"`)
  const next = cloneRun(run)
  const state = next.nodes[node.id]
  state.status = 'ok'
  state.endedAt = at
  state.decision = { optionId: option.id, label: option.label, value: option.value, at }
  next.updatedAt = at
  enterNode(next, definition, option.next, at, {
    from: node.id,
    kind: 'gate',
    label: option.label,
    optionId: option.id,
  })
  return next
}

/**
 * Projection-side gate answer: trusts the selected option id recorded by the tool.
 * @param {object} run
 * @param {object} definition
 * @param {{ optionId: string, at: number }} options
 * @returns {object}
 */
export function applyGate(run, definition, options) {
  return answerGate(run, definition, options)
}

/**
 * Model-facing description of one node.
 * @param {object} definition
 * @param {object} node
 * @returns {object}
 */
export function nodeContract(definition, node) {
  const base = {
    id: node.id,
    type: node.type,
    title: node.title,
    phase: node.phase,
    instructions: node.instructions,
    requiredOutput: requiredFields(node.outputSchema),
    outputSchema: node.outputSchema,
    allowedNext: allowedNext(definition, node),
  }
  if (node.type === 'gate') {
    base.question = node.question
    base.options = node.options.map(option => ({
      id: option.id,
      label: option.label,
      description: option.description,
      value: option.value,
    }))
  }
  return base
}

/**
 * @param {object} definition
 * @param {object} node
 * @returns {{ id: string, title: string, type: string }[]}
 */
export function allowedNext(definition, node) {
  if (node.type === 'gate') {
    return node.options.map(option => {
      const target = nodeById(definition, option.next)
      return { id: option.next, title: target?.title ?? option.next, type: target?.type ?? 'task' }
    })
  }
  if (node.type === 'end') return []
  const seen = new Set()
  const targets = []
  for (const rule of node.next) {
    if (seen.has(rule.to)) continue
    seen.add(rule.to)
    const target = nodeById(definition, rule.to)
    targets.push({ id: rule.to, title: target?.title ?? rule.to, type: target?.type ?? 'task' })
  }
  return targets
}

const viewCache = new WeakMap()

/**
 * Build the client-visible projection view. The same state object always
 * returns the same view reference so unchanged publications stay suppressed.
 * @param {object} state
 * @returns {object}
 */
export function viewOfState(state) {
  if (state === null || typeof state !== 'object') return buildView(emptyState())
  const cached = viewCache.get(state)
  if (cached !== undefined) return cached
  const view = buildView(state)
  viewCache.set(state, view)
  return view
}

/**
 * Mark every branch node that was not taken as skipped at the terminal edge.
 * @param {object} run
 * @param {string} keepId
 * @param {number} at
 */
function skipPending(run, keepId, at) {
  for (const [id, state] of Object.entries(run.nodes)) {
    if (id === keepId) continue
    if (state.status === 'pending') {
      state.status = 'skipped'
      state.endedAt = at
    }
  }
}

/**
 * Declared graph plus which edges this run actually walked. A gate edge is
 * taken only when the recorded decision picked that option.
 * @param {object} run
 * @param {object} definition
 * @returns {{ rows: object[], ranks: number, columns: number, edges: object[] }}
 */
function graphOf(run, definition) {
  const layout = layoutOf(definition)
  /** @type {Map<string, Set<string|null>>} */
  const taken = new Map()
  for (const step of Array.isArray(run.trace) ? run.trace : []) {
    if (!step || typeof step.from !== 'string') continue
    const key = `${step.from}->${step.to}`
    const marks = taken.get(key) ?? new Set()
    marks.add(step.optionId ?? step.label ?? null)
    taken.set(key, marks)
  }
  const edges = layout.edges.map(edge => {
    const marks = taken.get(`${edge.from}->${edge.to}`)
    let walked = false
    if (marks !== undefined) {
      if (marks.has(null)) walked = true
      else if (edge.kind === 'gate') walked = marks.has(edge.optionId)
      else if (edge.kind === 'when') walked = marks.has(edge.label)
      else walked = false
    }
    return { ...edge, taken: walked }
  })
  return { rows: layout.rows, ranks: layout.ranks, columns: layout.columns, edges }
}

/**
 * @param {object} state
 * @returns {object}
 */
function buildView(state) {
  const base = {
    v: 1,
    status: 'idle',
    workflow: null,
    runId: null,
    startedAt: null,
    endedAt: null,
    updatedAt: null,
    currentNode: null,
    nodes: [],
    graph: { rows: [], ranks: 0, columns: 0, edges: [] },
    stats: { runs: 0, completed: 0, rejected: 0, failed: 0, avgDurationMs: null, decisions: [], nodes: [], recent: [] },
    phases: [],
    pendingGate: null,
    progress: { done: 0, total: 0 },
    violations: Number.isInteger(state.violations) ? state.violations : 0,
    error: typeof state.lastError === 'string' ? state.lastError : null,
  }
  const run = state.run
  if (!run || typeof run !== 'object' || !run.definition) return base
  const definition = run.definition
  const nodes = definition.nodes.map(node => {
    const nodeState = run.nodes?.[node.id] ?? {}
    const status = typeof nodeState.status === 'string' ? nodeState.status : 'pending'
    const startedAt = Number.isFinite(nodeState.startedAt) ? nodeState.startedAt : null
    const endedAt = Number.isFinite(nodeState.endedAt) ? nodeState.endedAt : null
    const entry = {
      id: node.id,
      title: node.title,
      type: node.type,
      phase: node.phase,
      instructions: typeof node.instructions === 'string' ? node.instructions : '',
      output: run.outputs?.[node.id] ?? null,
      status,
      startedAt,
      endedAt,
      durationMs: startedAt !== null && endedAt !== null ? Math.max(0, endedAt - startedAt) : null,
      decision: nodeState.decision ?? null,
      visits: Number.isInteger(nodeState.visits) ? nodeState.visits : 0,
      reruns: Number.isInteger(nodeState.reruns) ? nodeState.reruns : 0,
    }
    if (node.type === 'gate') {
      entry.question = node.question
      entry.options = node.options.map(option => ({ id: option.id, label: option.label, description: option.description }))
    }
    return entry
  })
  const done = nodes.filter(node => node.status === 'ok' || node.status === 'failed' || node.status === 'skipped').length
  const total = nodes.length
  const current = run.currentNode ? nodes.find(node => node.id === run.currentNode) ?? null : null
  const pendingGate = run.status === 'waiting-gate' && current && current.type === 'gate'
    ? {
        id: current.id,
        title: current.title,
        question: current.question,
        options: current.options,
        askedAt: run.nodes?.[current.id]?.askedAt ?? current.startedAt,
      }
    : null
  return {
    ...base,
    status: run.status,
    workflow: {
      id: definition.id,
      version: definition.version,
      title: definition.title,
      skill: definition.skill,
      definitionHash: definition.definitionHash,
      attributes: definition.telemetry?.attributes ?? {},
    },
    runId: run.runId,
    startedAt: run.startedAt,
    endedAt: run.endedAt,
    updatedAt: run.updatedAt,
    currentNode: current === null ? null : { id: current.id, title: current.title, type: current.type },
    nodes,
    graph: graphOf(run, definition),
    stats: statsOf(state.history),
    phases: definition.phases ?? [],
    pendingGate,
    progress: { done, total },
    error: run.lastError ?? base.error,
  }
}
