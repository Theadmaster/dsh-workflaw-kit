import test from 'node:test'
import assert from 'node:assert/strict'
import { compileDefinition, compileDefinitions, DefinitionError } from '../lib/compiler.js'

const BASE = {
  schema: 'dsh.workflow/1',
  id: 'invoice-approval',
  version: 3,
  title: { en: 'Invoice approval', zh: '发票审批' },
  skill: 'invoice-approval',
  entry: 'extract',
  settings: { maxLoops: 3 },
  nodes: [
    {
      id: 'extract',
      type: 'task',
      phase: 'intake',
      title: { en: 'Extract fields', zh: '提取字段' },
      instructions: 'Read the invoice and produce normalized fields.',
      output: {
        schema: {
          type: 'object',
          required: ['invoiceNo'],
          properties: { invoiceNo: { type: 'string' } },
        },
      },
      next: ['validate'],
    },
    {
      id: 'validate',
      type: 'task',
      phase: 'intake',
      title: { en: 'Validate', zh: '校验' },
      next: [{ when: { field: 'risk', equals: 'high' }, to: 'approve' }, { to: 'approve' }],
    },
    {
      id: 'approve',
      type: 'gate',
      phase: 'approval',
      title: { en: 'Manager approval', zh: '主管审批' },
      question: { en: 'Approve this invoice?', zh: '是否通过这张发票？' },
      options: [
        { id: 'approve', label: { en: 'Approve', zh: '通过' }, value: 'approved', next: 'pay' },
        { id: 'reject', label: { en: 'Reject', zh: '驳回' }, value: 'rejected', next: 'rejected' },
      ],
    },
    {
      id: 'pay',
      type: 'task',
      phase: 'execution',
      title: { en: 'Schedule payment', zh: '安排付款' },
      next: ['done'],
    },
    { id: 'rejected', type: 'end', title: { en: 'Rejected', zh: '已驳回' }, status: 'rejected' },
    { id: 'done', type: 'end', title: { en: 'Done', zh: '完成' }, status: 'completed' },
  ],
}

test('compiles a localized workflow and preserves runtime fields', () => {
  const definition = compileDefinition(BASE, { locale: 'zh' })
  assert.equal(definition.id, 'invoice-approval')
  assert.equal(definition.title, '发票审批')
  assert.equal(definition.skill, 'invoice-approval')
  assert.equal(definition.entry, 'extract')
  assert.equal(definition.nodes.length, 6)
  assert.equal(definition.nodes[0].title, '提取字段')
  assert.equal(definition.nodes[2].options[0].label, '通过')
  assert.equal(definition.nodes[2].options[0].next, 'pay')
  assert.equal(definition.nodes[4].endStatus, 'rejected')
  assert.match(definition.definitionHash, /^[a-f0-9]{64}$/)
  assert.deepEqual(definition.phases.map(phase => phase.id), ['intake', 'approval', 'execution', 'main'])
})

test('compiles arrays and reports duplicate ids', () => {
  const definitions = compileDefinitions([BASE, { ...BASE, title: 'Second' }], { locale: 'en' })
  assert.equal(definitions.length, 2)
})

test('rejects unknown next targets', () => {
  const broken = structuredClone(BASE)
  broken.nodes[0].next = ['missing']
  assert.throws(() => compileDefinition(broken), DefinitionError)
})

test('rejects cycles unless settings.loops is set', () => {
  const loop = structuredClone(BASE)
  loop.nodes[0].next = ['extract']
  assert.throws(() => compileDefinition(loop), /cycle/)
  const allowed = structuredClone(loop)
  allowed.settings = { loops: true, maxLoops: 2 }
  const definition = compileDefinition(allowed)
  assert.equal(definition.settings.loops, true)
})

test('requires a gate to declare options and unique labels', () => {
  const broken = structuredClone(BASE)
  broken.nodes[2].options = []
  assert.throws(() => compileDefinition(broken), /at least one option/)

  const duplicate = structuredClone(BASE)
  duplicate.nodes[2].options[1].label = { en: 'Approve' }
  assert.throws(() => compileDefinition(duplicate, { locale: 'en' }), /duplicate option label/)
})

test('rejects an end node with next', () => {
  const broken = structuredClone(BASE)
  broken.nodes[5].next = ['extract']
  assert.throws(() => compileDefinition(broken), /must not declare next/)
})
