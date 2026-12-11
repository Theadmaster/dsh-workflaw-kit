import test from 'node:test'
import assert from 'node:assert/strict'
import { compileDefinition } from '../lib/compiler.js'
import {
  answerGate,
  completeNode,
  createRun,
  currentNode,
  emptyState,
  isActive,
  viewOfState,
} from '../lib/machine.js'
import { matchGateOption } from '../lib/tools.js'

const DEF = compileDefinition({
  id: 'invoice-approval',
  version: 3,
  title: { en: 'Invoice approval', zh: '发票审批' },
  skill: 'invoice-approval',
  entry: 'extract',
  nodes: [
    {
      id: 'extract',
      type: 'task',
      title: { en: 'Extract', zh: '提取' },
      output: { schema: { type: 'object', required: ['invoiceNo'], properties: { invoiceNo: { type: 'string' } } } },
      next: ['validate'],
    },
    {
      id: 'validate',
      type: 'task',
      title: { en: 'Validate', zh: '校验' },
      next: [{ when: { field: 'risk', equals: 'high' }, to: 'approve' }, { to: 'approve' }],
    },
    {
      id: 'approve',
      type: 'gate',
      title: { en: 'Approve', zh: '审批' },
      question: { en: 'Approve this invoice?', zh: '是否通过？' },
      options: [
        { id: 'approve', label: { en: 'Approve', zh: '通过' }, next: 'pay' },
        { id: 'reject', label: { en: 'Reject', zh: '驳回' }, next: 'rejected' },
      ],
    },
    { id: 'pay', type: 'task', title: { en: 'Pay', zh: '付款' }, next: ['done'] },
    { id: 'rejected', type: 'end', title: { en: 'Rejected', zh: '已驳回' }, status: 'rejected' },
    { id: 'done', type: 'end', title: { en: 'Done', zh: '完成' } },
  ],
}, { locale: 'zh' })

test('runs a task to a gate, answers it, and completes', () => {
  let run = createRun(DEF, { runId: 'session:call', at: 1000 })
  assert.equal(run.currentNode, 'extract')
  assert.equal(run.status, 'running')
  assert.equal(run.nodes.extract.status, 'running')

  run = completeNode(run, DEF, { output: { invoiceNo: 'INV-1' }, at: 1100 })
  assert.equal(run.currentNode, 'validate')
  assert.equal(run.nodes.extract.status, 'ok')

  run = completeNode(run, DEF, { output: { risk: 'high' }, at: 1200 })
  assert.equal(run.currentNode, 'approve')
  assert.equal(run.status, 'waiting-gate')
  assert.equal(run.nodes.approve.status, 'waiting')

  run = answerGate(run, DEF, { optionId: 'approve', at: 1300 })
  assert.equal(run.currentNode, 'pay')
  assert.equal(run.status, 'running')
  assert.equal(run.nodes.approve.status, 'ok')
  assert.equal(run.nodes.approve.decision.label, '通过')

  run = completeNode(run, DEF, { output: { paymentRef: 'PAY-1' }, at: 1400 })
  assert.equal(run.currentNode, 'done')
  assert.equal(run.status, 'completed')
  assert.equal(run.nodes.done.status, 'ok')

  const state = { ...emptyState(), run }
  const view = viewOfState(state)
  assert.equal(view.status, 'completed')
  assert.equal(view.progress.done, 6)
  assert.equal(view.progress.total, 6)
  assert.equal(view.nodes.find(node => node.id === 'approve').decision.optionId, 'approve')
  assert.equal(viewOfState(state), view)
})

test('gate rejection follows the option next', () => {
  let run = createRun(DEF, { runId: 'session:call2', at: 1000 })
  run = completeNode(run, DEF, { output: { invoiceNo: 'INV-1' }, at: 1100 })
  run = completeNode(run, DEF, { output: {}, at: 1200 })
  run = answerGate(run, DEF, { optionId: 'reject', at: 1300 })
  assert.equal(run.currentNode, 'rejected')
  assert.equal(run.status, 'rejected')
})

test('tasks cannot be completed from a gate node', () => {
  let run = createRun(DEF, { runId: 'session:call3', at: 1000 })
  run = completeNode(run, DEF, { output: { invoiceNo: 'INV-1' }, at: 1100 })
  run = completeNode(run, DEF, { output: {}, at: 1200 })
  assert.throws(() => completeNode(run, DEF, { output: {}, at: 1300 }), /not a task node/)
  assert.equal(currentNode(run, DEF).type, 'gate')
  assert.equal(isActive(run), true)
})

test('loop guard limits repeated visits', () => {
  const loop = compileDefinition({
    id: 'loop',
    version: 1,
    title: 'Loop',
    skill: 'loop',
    entry: 'again',
    settings: { loops: true, maxLoops: 2 },
    nodes: [
      { id: 'again', type: 'task', output: { schema: { type: 'object' } }, next: ['again'] },
    ],
  })
  let run = createRun(loop, { runId: 's:c', at: 0 })
  run = completeNode(run, loop, { output: {}, at: 1 })
  assert.throws(() => completeNode(run, loop, { output: {}, at: 2 }), /maxLoops/)
})

test('gate option matching is exact and case-insensitive fallback', () => {
  const gate = DEF.nodes.find(node => node.id === 'approve')
  assert.equal(matchGateOption(gate, '通过').id, 'approve')
  assert.equal(matchGateOption(gate, '  通过  ').id, 'approve')
  assert.equal(matchGateOption(gate, '驳回').id, 'reject')
  assert.equal(matchGateOption(gate, 'unknown'), undefined)
})
