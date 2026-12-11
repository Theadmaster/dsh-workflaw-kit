import test from 'node:test'
import assert from 'node:assert/strict'
import { compileDefinition } from '../lib/compiler.js'
import { completeNode, createRun, emptyState } from '../lib/machine.js'
import { createTools } from '../lib/tools.js'

const DEF = compileDefinition({
  id: 'invoice-approval',
  version: 2,
  title: 'Invoice approval',
  skill: 'invoice-approval',
  entry: 'extract',
  nodes: [
    {
      id: 'extract',
      type: 'task',
      title: 'Extract',
      output: { schema: { type: 'object', required: ['invoiceNo'], properties: { invoiceNo: { type: 'string' } } } },
      next: ['approve'],
    },
    {
      id: 'approve',
      type: 'gate',
      title: 'Approve',
      question: 'Approve?',
      options: [
        { id: 'approve', label: 'Approve', next: 'pay' },
        { id: 'reject', label: 'Reject', next: 'done' },
      ],
    },
    { id: 'pay', type: 'task', title: 'Pay', next: ['done'] },
    { id: 'done', type: 'end', title: 'Done' },
  ],
})

const agent = { id: 'session-1', session: { header: { cwd: '/tmp/workspace' } } }
const exec = { agent, callId: 'call-1', signal: new AbortController().signal }

const makeTools = (state, ask) => createTools({
  handle: { stateOf: () => state },
  registry: {
    forCwd: async () => ({
      definitions: [DEF],
      bySkill: new Map([['invoice-approval', [DEF]]]),
      errors: [],
    }),
  },
  config: { enforcement: 'advisory' },
  userQuestions: () => (ask ? { ask } : undefined),
})

const tool = (tools, name) => tools.tools.find(entry => entry.definition.name === name).definition

test('workflow_start requires a loaded bound skill and returns the entry contract', async () => {
  const idle = { ...emptyState(), loadedSkills: ['invoice-approval'] }
  const tools = makeTools(idle)
  const start = tool(tools, 'workflow_start')
  assert.equal(await tools.tools.find(entry => entry.definition.name === 'workflow_start').when(exec), true)
  const value = await start.execute({}, exec)
  assert.equal(value.workflowId, 'invoice-approval')
  assert.equal(value.nodeId, 'extract')
  assert.equal(value.runId, 'session-1:call-1')
  assert.match(value.requiredOutput, /invoiceNo/)
})

test('workflow_start refuses when no workflow is bound', async () => {
  const idle = { ...emptyState(), loadedSkills: ['other-skill'] }
  const tools = makeTools(idle)
  await assert.rejects(
    () => tool(tools, 'workflow_start').execute({}, exec),
    /no workflow is bound/,
  )
})

test('workflow_complete validates the node output schema', async () => {
  const run = createRun(DEF, { runId: 's:1', at: 1 })
  const state = { ...emptyState(), run }
  const tools = makeTools(state)
  await assert.rejects(
    () => tool(tools, 'workflow_complete').execute({ output: {} }, exec),
    /output is invalid/,
  )
  const value = await tool(tools, 'workflow_complete').execute({ output: { invoiceNo: 'INV-1' } }, exec)
  assert.equal(value.nextNodeId, 'approve')
  assert.equal(value.transition, 'waiting-gate')
  assert.equal(value.options.length, 2)
})

test('workflow_gate sends only the configured options and advances', async () => {
  let run = createRun(DEF, { runId: 's:2', at: 1 })
  run = completeNode(run, DEF, { output: { invoiceNo: 'INV-1' }, at: 2 })
  const state = { ...emptyState(), run }
  let seen
  const ask = async (request) => {
    seen = request
    return { answers: [{ id: 'approve', selected: ['Approve'] }] }
  }
  const tools = makeTools(state, ask)
  const value = await tool(tools, 'workflow_gate').execute({}, exec)
  assert.equal(value.optionId, 'approve')
  assert.equal(value.nextNodeId, 'pay')
  assert.equal(seen.questions.length, 1)
  assert.deepEqual(seen.questions[0].options.map(option => option.label), ['Approve', 'Reject'])
  assert.equal(seen.questions[0].multiSelect, false)
})

test('workflow_gate refuses an answer outside the configured options', async () => {
  let run = createRun(DEF, { runId: 's:3', at: 1 })
  run = completeNode(run, DEF, { output: { invoiceNo: 'INV-1' }, at: 2 })
  const state = { ...emptyState(), run }
  const tools = makeTools(state, async () => ({ answers: [{ id: 'approve', selected: ['Maybe'] }] }))
  await assert.rejects(
    () => tool(tools, 'workflow_gate').execute({}, exec),
    /unknown option/,
  )
})

test('strict guard narrows tools at the current node', async () => {
  const idle = { ...emptyState(), loadedSkills: ['invoice-approval'] }
  const tools = createTools({
    handle: { stateOf: () => idle },
    registry: { forCwd: async () => ({ definitions: [DEF], bySkill: new Map([['invoice-approval', [DEF]]]), errors: [] }) },
    config: { enforcement: 'strict' },
    userQuestions: () => undefined,
  })
  const run = createRun({
    ...DEF,
    nodes: DEF.nodes.map(node => node.id === 'extract' ? { ...node, tools: { allow: ['read'] } } : node),
  }, { runId: 's:4', at: 1 })
  const state = { ...emptyState(), run }
  const strict = createTools({
    handle: { stateOf: () => state },
    registry: { forCwd: async () => ({ definitions: [DEF], bySkill: new Map(), errors: [] }) },
    config: { enforcement: 'strict' },
    userQuestions: () => undefined,
  })
  assert.equal(strict.guard({ agent, name: 'read' }), undefined)
  assert.match(strict.guard({ agent, name: 'bash' }), /only allows: read/)
  assert.equal(tools.guard({ agent, name: 'bash' }), undefined)
})

test('workflow_rerun resets the target and downstream and renders its contract', async () => {
  let run = createRun(DEF, { runId: 'r', at: 1000 })
  run = completeNode(run, DEF, { output: { invoiceNo: 'INV-1' }, at: 1100 })
  const state = { ...emptyState(), run, loadedSkills: ['invoice-approval'] }
  const tools = makeTools(state)
  const rerun = tool(tools, 'workflow_rerun')

  const value = await rerun.execute({ fromNodeId: 'approve' }, exec)
  assert.equal(value.fromNodeId, 'approve')
  assert.equal(value.resetCount, 3, 'approve, pay and done reset')
  assert.equal(value.question, 'Approve?')
  assert.equal(value.runStatus, 'waiting-gate')
  const text = rerun.output.render({}, value)[0].text
  assert.match(text, /Re-running from \*\*Approve\*\*/)

  const whole = await rerun.execute({}, exec)
  assert.equal(whole.fromNodeId, 'extract')
  assert.equal(whole.resetCount, 4)
  assert.equal(whole.runStatus, 'running')
})
