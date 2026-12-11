import test from 'node:test'
import assert from 'node:assert/strict'
import { compileDefinition } from '../lib/compiler.js'
import { projectionDefinition } from '../lib/projection.js'
import { emptyState, viewOfState } from '../lib/machine.js'

const DEF = compileDefinition({
  id: 'invoice-approval',
  version: 1,
  title: 'Invoice approval',
  skill: 'invoice-approval',
  entry: 'extract',
  nodes: [
    {
      id: 'extract',
      type: 'task',
      title: 'Extract',
      output: { schema: { type: 'object', required: ['invoiceNo'], properties: { invoiceNo: { type: 'string' } } } },
      next: ['validate'],
    },
    { id: 'validate', type: 'task', title: 'Validate', next: ['approve'] },
    {
      id: 'approve',
      type: 'gate',
      title: 'Approve',
      question: 'Approve?',
      options: [
        { id: 'approve', label: 'Approve', next: 'pay' },
        { id: 'reject', label: 'Reject', next: 'rejected' },
      ],
    },
    { id: 'pay', type: 'task', title: 'Pay', next: ['done'] },
    { id: 'rejected', type: 'end', title: 'Rejected', status: 'rejected' },
    { id: 'done', type: 'end', title: 'Done' },
  ],
})

let seq = 0
const event = (type, data) => {
  seq += 1
  return { type, seq, time: 1000 + seq, data }
}
const call = (callId, name, args) => event('tool/call', {
  turn: 1,
  step: 1,
  callId,
  name,
  arguments: JSON.stringify(args ?? {}),
})
const result = (callId, meta, extra = {}) => event('tool/result', {
  turn: 1,
  step: 1,
  message: { toolCallId: callId, isError: false },
  ...extra,
  ...(meta ? { meta } : {}),
})
const wf = (meta) => ({ dshWorkflow: { v: 1, ...meta } })

test('folds skill load, run start, task completion, gate answer, and run end', () => {
  seq = 0
  let state = emptyState()

  state = projectionDefinition.apply(state, call('c1', 'skill', { name: 'invoice-approval' }))
  state = projectionDefinition.apply(state, result('c1'))
  assert.deepEqual(state.loadedSkills, ['invoice-approval'])

  state = projectionDefinition.apply(state, call('c2', 'workflow_start', {}))
  state = projectionDefinition.apply(state, result('c2', wf({ kind: 'start', runId: 's:c2', definition: DEF })))
  let view = viewOfState(state)
  assert.equal(view.status, 'running')
  assert.equal(view.currentNode.id, 'extract')
  assert.equal(view.progress.done, 0)
  assert.equal(view.progress.total, 6)

  state = projectionDefinition.apply(state, call('c3', 'workflow_complete', {}))
  state = projectionDefinition.apply(state, result('c3', wf({
    kind: 'complete',
    runId: 's:c2',
    outcome: 'ok',
    nextNodeId: 'validate',
    runStatus: 'running',
  })))
  view = viewOfState(state)
  assert.equal(view.nodes.find(node => node.id === 'extract').status, 'ok')
  assert.equal(view.currentNode.id, 'validate')

  state = projectionDefinition.apply(state, call('c4', 'workflow_complete', {}))
  state = projectionDefinition.apply(state, result('c4', wf({
    kind: 'complete',
    runId: 's:c2',
    outcome: 'ok',
    nextNodeId: 'approve',
    runStatus: 'waiting-gate',
  })))
  view = viewOfState(state)
  assert.equal(view.status, 'waiting-gate')
  assert.equal(view.pendingGate.id, 'approve')
  assert.equal(view.pendingGate.options.length, 2)

  state = projectionDefinition.apply(state, call('c5', 'workflow_gate', {}))
  state = projectionDefinition.apply(state, result('c5', wf({
    kind: 'gate',
    runId: 's:c2',
    optionId: 'approve',
    nextNodeId: 'pay',
    runStatus: 'running',
  })))
  view = viewOfState(state)
  assert.equal(view.status, 'running')
  assert.equal(view.nodes.find(node => node.id === 'approve').decision.optionId, 'approve')
  assert.equal(view.currentNode.id, 'pay')

  state = projectionDefinition.apply(state, call('c6', 'workflow_complete', {}))
  state = projectionDefinition.apply(state, result('c6', wf({
    kind: 'complete',
    runId: 's:c2',
    outcome: 'ok',
    nextNodeId: 'done',
    runStatus: 'completed',
  })))
  view = viewOfState(state)
  assert.equal(view.status, 'completed')
  assert.equal(view.progress.done, 6)
  assert.equal(view.progress.total, 6)
})

test('ignores unrelated events without allocating a new state', () => {
  const state = emptyState()
  const next = projectionDefinition.apply(state, event('assistant/message', {}))
  assert.equal(next, state)
})

test('records a protocol violation for a failed workflow tool call', () => {
  seq = 0
  let state = projectionDefinition.apply(emptyState(), call('c1', 'workflow_complete', {}))
  state = projectionDefinition.apply(state, result('c1', null, {
    message: { toolCallId: 'c1', isError: true },
    error: { name: 'Error', code: 'TOOL_ERROR', reason: 'node "x" is not a task node' },
  }))
  assert.equal(state.violations, 1)
  assert.match(state.lastError, /not a task node/)
})

test('does not advance for a failed start metadata payload', () => {
  seq = 0
  let state = projectionDefinition.apply(emptyState(), call('c1', 'workflow_start', {}))
  state = projectionDefinition.apply(state, result('c1', wf({ kind: 'start', runId: 's:c1', definition: null })))
  assert.equal(state.run, null)
  assert.equal(state.violations, 1)
})

test('successful progression clears a previous protocol error', () => {
  seq = 0
  let state = projectionDefinition.apply(emptyState(), call('c1', 'skill', { name: 'invoice-approval' }))
  state = projectionDefinition.apply(state, result('c1'))
  state = projectionDefinition.apply(state, call('c2', 'workflow_start', {}))
  state = projectionDefinition.apply(state, result('c2', wf({ kind: 'start', runId: 's:c2', definition: DEF })))
  state = projectionDefinition.apply(state, call('c3', 'workflow_complete', {}))
  state = projectionDefinition.apply(state, result('c3', null, {
    message: { toolCallId: 'c3', isError: true },
    error: { name: 'Error', code: 'TOOL_ERROR', reason: 'invalid output' },
  }))
  assert.match(state.lastError, /invalid output/)
  assert.match(viewOfState(state).error, /invalid output/)
  state = projectionDefinition.apply(state, call('c4', 'workflow_complete', {}))
  state = projectionDefinition.apply(state, result('c4', wf({
    kind: 'complete',
    runId: 's:c2',
    outcome: 'ok',
    nextNodeId: 'validate',
    runStatus: 'running',
  })))
  assert.equal(state.lastError, null)
  assert.equal(viewOfState(state).error, null)
})

test('folds a rerun into a reset run and keeps upstream results', () => {
  seq = 0
  let state = emptyState()
  state = projectionDefinition.apply(state, call('c1', 'skill', { name: 'invoice-approval' }))
  state = projectionDefinition.apply(state, result('c1'))
  state = projectionDefinition.apply(state, call('c2', 'workflow_start', {}))
  state = projectionDefinition.apply(state, result('c2', wf({ kind: 'start', runId: 's:c2', definition: DEF })))

  state = projectionDefinition.apply(state, call('c3', 'workflow_complete', {}))
  state = projectionDefinition.apply(state, result('c3', wf({ kind: 'complete', runId: 's:c2', nodeId: 'extract', nextNodeId: 'validate', outcome: 'ok', runStatus: 'running' })))
  state = projectionDefinition.apply(state, call('c4', 'workflow_complete', {}))
  state = projectionDefinition.apply(state, result('c4', wf({ kind: 'complete', runId: 's:c2', nodeId: 'validate', nextNodeId: 'approve', outcome: 'ok', runStatus: 'waiting-gate' })))
  state = projectionDefinition.apply(state, call('c5', 'workflow_gate', {}))
  state = projectionDefinition.apply(state, result('c5', wf({ kind: 'gate', runId: 's:c2', optionId: 'approve' })))
  state = projectionDefinition.apply(state, call('c6', 'workflow_complete', {}))
  state = projectionDefinition.apply(state, result('c6', wf({ kind: 'complete', runId: 's:c2', nodeId: 'pay', nextNodeId: 'done', outcome: 'ok', runStatus: 'completed' })))
  assert.equal(viewOfState(state).status, 'completed')

  state = projectionDefinition.apply(state, call('c7', 'workflow_rerun', { fromNodeId: 'validate' }))
  state = projectionDefinition.apply(state, result('c7', wf({ kind: 'rerun', runId: 's:c2', fromNodeId: 'validate', runStatus: 'running' })))

  const view = viewOfState(state)
  assert.equal(view.status, 'running')
  assert.equal(view.currentNode.id, 'validate')
  assert.equal(view.nodes.find(node => node.id === 'extract').status, 'ok')
  assert.equal(view.nodes.find(node => node.id === 'pay').status, 'pending')
  assert.equal(view.nodes.find(node => node.id === 'done').status, 'pending')
  assert.equal(view.nodes.find(node => node.id === 'validate').reruns, 1)
  assert.equal(view.stats.runs, 1, 'the finished run stays in history')
})
