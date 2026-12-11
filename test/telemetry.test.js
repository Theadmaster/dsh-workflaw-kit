import test from 'node:test'
import assert from 'node:assert/strict'
import { promises as fs } from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { compileDefinition } from '../lib/compiler.js'
import { answerGate, completeNode, createRun, emptyState, rerunFrom, viewOfState } from '../lib/machine.js'
import { createTelemetry, diffEvents } from '../lib/telemetry.js'

const DEF = compileDefinition({
  id: 'invoice-approval',
  version: 1,
  title: 'Invoice approval',
  skill: 'invoice-approval',
  entry: 'extract',
  nodes: [
    { id: 'extract', type: 'task', title: 'Extract', next: ['approve'] },
    {
      id: 'approve',
      type: 'gate',
      title: 'Approve',
      question: 'Approve?',
      options: [{ id: 'approve', label: 'Approve', next: 'pay' }],
    },
    { id: 'pay', type: 'task', title: 'Pay', next: ['done'] },
    { id: 'done', type: 'end', title: 'Done' },
  ],
})

const views = () => {
  const idle = viewOfState(emptyState())
  const started = createRun(DEF, { runId: 's:c1', at: 100 })
  const afterExtract = completeNode(started, DEF, { output: {}, at: 200 })
  const afterGate = answerGate(afterExtract, DEF, { optionId: 'approve', at: 400 })
  const finished = completeNode(afterGate, DEF, { output: {}, at: 500 })
  return {
    idle,
    started: viewOfState({ ...emptyState(), run: started }),
    afterExtract: viewOfState({ ...emptyState(), run: afterExtract }),
    afterGate: viewOfState({ ...emptyState(), run: afterGate }),
    finished: viewOfState({ ...emptyState(), run: finished }),
  }
}

test('diff emits run, node, gate, and completion events', () => {
  const v = views()
  assert.deepEqual(diffEvents(v.idle, v.started).map(event => event.type), ['run.started', 'node.entered'])
  assert.deepEqual(
    diffEvents(v.started, v.afterExtract).map(event => event.type),
    ['node.completed', 'gate.asked'],
  )
  assert.deepEqual(
    diffEvents(v.afterExtract, v.afterGate).map(event => event.type),
    ['gate.answered', 'node.entered'],
  )
  assert.deepEqual(
    diffEvents(v.afterGate, v.finished).map(event => event.type),
    ['node.completed', 'node.completed', 'run.completed'],
  )
})

test('telemetry writes one JSONL record per canonical event', async () => {
  const dir = await fs.mkdtemp(path.join(os.tmpdir(), 'dsh-workflow-telemetry-'))
  const file = path.join(dir, 'events.jsonl')
  const v = views()
  const session = { id: 'session-1' }
  const config = {
    telemetry: { enabled: true, path: file, hashSessionId: false },
    attributes: { component: 'test' },
  }
  const telemetry = createTelemetry({ config })
  telemetry.init({ stateOf: () => emptyState() }, [{ session }])
  telemetry.onChange(session, 'workflowKit', v.started, 10)
  telemetry.onChange(session, 'workflowKit', v.finished, 20)
  await telemetry.flush()
  await telemetry.close()
  const lines = (await fs.readFile(file, 'utf8')).trim().split('\n')
  const records = lines.map(line => JSON.parse(line))
  assert.ok(records.length >= 4)
  assert.equal(records.every(record => record.schema === 'dsh.workflow.event/1'), true)
  assert.equal(records.every(record => record.attributes.component === 'test'), true)
  assert.equal(new Set(records.map(record => record.eventId)).size, records.length)
  assert.equal(records[0].type, 'run.started')
  assert.ok(records.some(record => record.type === 'run.completed'))
  await fs.rm(dir, { recursive: true, force: true })
})

test('a resumed Session instance does not replay the run into JSONL', async () => {
  const dir = await fs.mkdtemp(path.join(os.tmpdir(), 'dsh-workflow-resume-'))
  const file = path.join(dir, 'events.jsonl')
  const v = views()
  const config = { telemetry: { enabled: true, path: file, hashSessionId: false }, attributes: {} }
  const telemetry = createTelemetry({ config })
  const first = { id: 'session-resume' }
  telemetry.init({ stateOf: () => emptyState() }, [{ session: first }])
  telemetry.onChange(first, 'workflowKit', v.started, 1)
  telemetry.onChange(first, 'workflowKit', v.finished, 2)
  await telemetry.flush()
  const before = (await fs.readFile(file, 'utf8')).trim().split('\n').length
  const resumed = { id: 'session-resume' }
  telemetry.baseline(resumed, v.finished)
  telemetry.onChange(resumed, 'workflowKit', v.finished, 3)
  telemetry.onChange({ id: 'session-unknown' }, 'workflowKit', v.finished, 4)
  await telemetry.flush()
  const after = (await fs.readFile(file, 'utf8')).trim().split('\n').length
  assert.equal(after, before)
  await telemetry.close()
  await fs.rm(dir, { recursive: true, force: true })
})

test('untaken branches emit node.skipped, not node.completed', () => {
  const branch = compileDefinition({
    id: 'branch',
    version: 1,
    title: 'Branch',
    skill: 'branch',
    entry: 'start',
    nodes: [
      { id: 'start', type: 'task', title: 'Start', next: ['done'] },
      { id: 'done', type: 'end', title: 'Done' },
      { id: 'alt', type: 'end', title: 'Alt' },
    ],
  })
  const started = createRun(branch, { runId: 's:branch', at: 1 })
  const finished = completeNode(started, branch, { output: {}, at: 2 })
  const events = diffEvents(viewOfState({ ...emptyState(), run: started }), viewOfState({ ...emptyState(), run: finished }))
  assert.deepEqual(events.map(event => event.type), ['node.completed', 'node.completed', 'node.skipped', 'run.completed'])
  assert.equal(events.find(event => event.type === 'node.skipped').node.id, 'alt')
})

test('a re-run is reported as node.rerun before the node is entered again', () => {
  let run = createRun(DEF, { runId: 'r', at: 1000 })
  run = completeNode(run, DEF, { output: {}, at: 1100 })
  run = answerGate(run, DEF, { optionId: 'approve', at: 1200 })
  run = completeNode(run, DEF, { output: {}, at: 1300 })
  const finished = viewOfState({ ...emptyState(), run })
  const rerun = viewOfState({ ...emptyState(), run: rerunFrom(run, DEF, 'pay', 2000) })

  const events = diffEvents(finished, rerun)
  assert.deepEqual(events.map(event => event.type), ['node.rerun', 'node.entered'])
  assert.equal(events[0].node.id, 'pay')
  assert.equal(events[0].node.reruns, 1)
})
