import test from 'node:test'
import assert from 'node:assert/strict'
import { compileDefinition } from '../lib/compiler.js'
import { buildEdges, describeWhen, layoutGraph } from '../lib/graph.js'
import { applyComplete, completeNode, createRun, emptyState, rerunFrom, statsOf, summarizeRun, viewOfState } from '../lib/machine.js'

const BRANCHY = compileDefinition({
  id: 'branchy',
  version: 1,
  title: { en: 'Branchy', zh: '分支' },
  skill: 'branchy',
  entry: 'intake',
  nodes: [
    { id: 'intake', type: 'task', title: { en: 'Intake', zh: '接收' }, next: ['route'] },
    {
      id: 'route',
      type: 'task',
      title: { en: 'Route', zh: '分流' },
      next: [{ when: { field: 'risk', equals: 'high' }, to: 'review' }, { to: 'auto' }],
    },
    { id: 'review', type: 'task', title: { en: 'Review', zh: '复核' }, next: ['pay'] },
    { id: 'auto', type: 'task', title: { en: 'Auto', zh: '自动' }, next: ['pay'] },
    {
      id: 'pay',
      type: 'task',
      title: { en: 'Pay', zh: '付款' },
      next: [{ when: { field: 'channel', in: ['wire', 'sepa'] }, to: 'done' }, { to: 'done' }],
    },
    { id: 'done', type: 'end', title: { en: 'Done', zh: '完成' } },
  ],
}, { locale: 'en' })

test('describes when guards the way the panel prints them', () => {
  assert.equal(describeWhen({ field: 'risk', equals: 'high' }), 'risk = high')
  assert.equal(describeWhen({ field: 'amount', equals: 5000 }), 'amount = 5000')
  assert.equal(describeWhen({ field: 'channel', in: ['wire', 'sepa'] }), 'channel in {wire, sepa}')
  assert.equal(describeWhen({ field: 'poNumber', exists: true }), 'poNumber exists')
  assert.equal(describeWhen(undefined), null)
})

test('declares every edge with its selecting condition', () => {
  const edges = buildEdges(BRANCHY)
  assert.equal(edges.length, 7)
  const guarded = edges.find(edge => edge.from === 'route' && edge.to === 'review')
  assert.equal(guarded.kind, 'when')
  assert.equal(guarded.label, 'risk = high')
  const fallback = edges.find(edge => edge.from === 'route' && edge.to === 'auto')
  assert.equal(fallback.kind, 'next')
  assert.equal(fallback.label, null)
})

test('layer a fork into ranks and order siblings by their parent', () => {
  const layout = layoutGraph(BRANCHY)
  const row = id => layout.rows.find(entry => entry.id === id)
  assert.ok(row('route').rank < row('review').rank, 'edges point down a rank')
  assert.ok(row('review').rank < row('pay').rank)
  assert.equal(row('review').rank, row('auto').rank, 'sibling branches share a rank')
  assert.notEqual(row('review').order, row('auto').order, 'siblings take separate columns')
  assert.equal(layout.ranks, 5)
  assert.equal(layout.columns, 2)
  const order = layout.rows.map(entry => entry.id)
  assert.deepEqual(order, ['intake', 'route', 'review', 'auto', 'pay', 'done'])
})

test('view marks the walked branch taken and the other one not taken', () => {
  let run = createRun(BRANCHY, { runId: 'r', at: 1 })
  run = completeNode(run, BRANCHY, { output: {}, at: 2 })
  run = completeNode(run, BRANCHY, { output: { risk: 'high' }, at: 3 })
  run = completeNode(run, BRANCHY, { output: {}, at: 4 })
  run = completeNode(run, BRANCHY, { output: { channel: 'wire' }, at: 5 })

  assert.equal(run.currentNode, 'done')
  assert.deepEqual(run.trace.map(step => step.to), ['intake', 'route', 'review', 'pay', 'done'])
  assert.equal(run.trace.find(step => step.to === 'review').label, 'risk = high')

  const view = viewOfState({ ...emptyState(), run })
  const taken = view.graph.edges.filter(edge => edge.taken).map(edge => edge.id)
  assert.ok(taken.includes('route->review:when:0'))
  assert.ok(!taken.includes('route->auto:next:1'), 'the skipped branch is not marked taken')
  assert.ok(taken.includes('review->pay:next:0'))
  assert.ok(!taken.includes('auto->pay:next:0'))
  assert.ok(taken.includes('pay->done:when:0'), 'the matching when rule is taken')
  assert.ok(!taken.includes('pay->done:next:1'), 'the fallback rule is not')
  assert.equal(view.graph.columns, 2)
  assert.equal(view.graph.ranks, 5)
})

const LOOPY = compileDefinition({
  id: 'loopy',
  version: 1,
  title: { en: 'Loopy', zh: '回环' },
  skill: 'loopy',
  entry: 'start',
  settings: { loops: true, maxLoops: 5 },
  nodes: [
    { id: 'start', type: 'task', title: { en: 'Start', zh: '开始' }, next: ['step'] },
    { id: 'step', type: 'task', title: { en: 'Step', zh: '步骤' }, next: ['check'] },
    {
      id: 'check',
      type: 'gate',
      title: { en: 'Check', zh: '复核' },
      question: { en: 'Again?', zh: '再来一次？' },
      options: [
        { id: 'ok', label: { en: 'Done', zh: '完成' }, next: 'done' },
        { id: 'retry', label: { en: 'Retry', zh: '重试' }, next: 'step' },
      ],
    },
    { id: 'done', type: 'end', title: { en: 'Done', zh: '完成' } },
  ],
}, { locale: 'en' })

test('a loop is marked as a back edge instead of breaking the layering', () => {
  const layout = layoutGraph(LOOPY)
  const rank = id => layout.rows.find(row => row.id === id).rank
  assert.ok(rank('start') < rank('step'))
  assert.ok(rank('step') < rank('check'))
  assert.ok(rank('check') < rank('done'))
  const retry = layout.edges.find(edge => edge.from === 'check' && edge.to === 'step')
  assert.equal(retry.back, true)
  const forward = layout.edges.find(edge => edge.from === 'step' && edge.to === 'check')
  assert.equal(forward.back, false)
})

test('clone isolation keeps earlier trace snapshots intact', () => {
  let run = createRun(BRANCHY, { runId: 'r', at: 1 })
  const first = run
  run = completeNode(run, BRANCHY, { output: {}, at: 2 })
  assert.equal(first.trace.length, 1, 'previous run keeps its own trace')
  assert.equal(run.trace.length, 2)
})

test('projection replay keeps the branch label from the tool meta', () => {
  let run = createRun(BRANCHY, { runId: 'r', at: 1 })
  run = applyComplete(run, BRANCHY, { nextNodeId: 'route', at: 2 })
  run = applyComplete(run, BRANCHY, {
    nextNodeId: 'review',
    step: { from: 'route', to: 'review', kind: 'when', label: 'risk = high' },
    at: 3,
  })

  const view = viewOfState({ ...emptyState(), run })
  const walked = view.graph.edges.filter(edge => edge.taken).map(edge => edge.id)
  assert.ok(walked.includes('route->review:when:0'))
  assert.ok(!walked.includes('route->auto:next:1'))
})

test('stats aggregate the settled runs of a session', () => {
  let run = createRun(BRANCHY, { runId: 'r1', at: 1000 })
  run = completeNode(run, BRANCHY, { output: {}, at: 1500 })
  run = completeNode(run, BRANCHY, { output: { risk: 'high' }, at: 2000 })
  run = completeNode(run, BRANCHY, { output: {}, at: 2600 })
  run = completeNode(run, BRANCHY, { output: { channel: 'wire' }, at: 3000 })
  const first = summarizeRun(run)

  let second = createRun(BRANCHY, { runId: 'r2', at: 4000 })
  second = completeNode(second, BRANCHY, { output: {}, at: 4100 })
  second = completeNode(second, BRANCHY, { output: { risk: 'low' }, at: 4200 })
  second = completeNode(second, BRANCHY, { output: {}, at: 4300 })
  second = completeNode(second, BRANCHY, { output: { channel: 'wire' }, at: 4400 })

  const stats = statsOf([first, summarizeRun(second)])
  assert.equal(stats.runs, 2)
  assert.equal(stats.completed, 2)
  assert.equal(stats.failed, 0)
  assert.equal(stats.avgDurationMs, 1200)
  assert.ok(stats.nodes.some(node => node.id === 'intake' && node.runs === 2))
  assert.equal(stats.recent.length, 2)
})

test('a completed node keeps a capped output for the detail card', () => {
  let run = createRun(BRANCHY, { runId: 'r', at: 1 })
  run = applyComplete(run, BRANCHY, {
    nextNodeId: 'route',
    output: { text: '{"invoiceNo":"INV-1"}', truncated: false },
    at: 2,
  })
  const view = viewOfState({ ...emptyState(), run })
  const intake = view.nodes.find(node => node.id === 'intake')
  assert.match(intake.output.text, /INV-1/)
  assert.equal(intake.output.truncated, false)
})

test('re-running from a node resets it and everything downstream only', () => {
  let run = createRun(BRANCHY, { runId: 'r', at: 1000 })
  run = completeNode(run, BRANCHY, { output: {}, at: 1100 })
  run = completeNode(run, BRANCHY, { output: { risk: 'high' }, at: 1200 })
  run = completeNode(run, BRANCHY, { output: {}, at: 1300 })
  run = completeNode(run, BRANCHY, { output: { channel: 'wire' }, at: 1400 })
  assert.equal(run.status, 'completed')

  const rerun = rerunFrom(run, BRANCHY, 'route', 2000)
  assert.equal(rerun.currentNode, 'route')
  assert.equal(rerun.status, 'running')
  assert.equal(rerun.nodes.intake.status, 'ok', 'upstream stays done')
  assert.equal(rerun.nodes.route.status, 'running')
  assert.equal(rerun.nodes.route.reruns, 1)
  for (const id of ['review', 'auto', 'pay', 'done']) {
    assert.equal(rerun.nodes[id].status, 'pending', `${id} was reset`)
  }
  assert.deepEqual(rerun.trace.map(step => step.to), ['intake', 'route'])
  assert.equal(rerun.startedAt, 1000, 'a partial re-run keeps the run start')
})
