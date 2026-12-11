import test from 'node:test'
import assert from 'node:assert/strict'
import { apply, normalizeConfig } from '../index.js'
import { emptyState } from '../lib/machine.js'

test('normalizes plugin configuration', () => {
  const config = normalizeConfig({
    locale: 'zh',
    enforcement: 'strict',
    definitions: { roots: ['.dsh/workflows'], files: ['/tmp/a.yaml'] },
    telemetry: { enabled: false, path: '/tmp/events.jsonl', hashSessionId: true, attributes: { team: 'ops' } },
  })
  assert.equal(config.locale, 'zh')
  assert.equal(config.enforcement, 'strict')
  assert.deepEqual(config.roots, ['.dsh/workflows'])
  assert.deepEqual(config.files, ['/tmp/a.yaml'])
  assert.equal(config.telemetry.enabled, false)
  assert.equal(config.telemetry.hashSessionId, true)
  assert.deepEqual(config.attributes, { team: 'ops' })
})

test('applies with a minimal Host context', async () => {
  const registrations = []
  const guards = []
  let onChangedDisposed = false
  const ctx = {
    logger: { info() {}, warn() {} },
    get(name) {
      if (name === 'agents') return { list: () => [] }
      return undefined
    },
    sessionProjections: {
      async register(definition) {
        assert.equal(definition.key, 'workflowKit')
        assert.equal(definition.stateVersion, 1)
        return { stateOf: () => emptyState() }
      },
      onChanged() {
        return () => { onChangedDisposed = true }
      },
    },
    tools: {
      register(definition, options) {
        registrations.push({ definition, options })
      },
      guard(guard) {
        guards.push(guard)
      },
    },
    on() {
      return () => {}
    },
    effect(callback) {
      const disposer = callback()
      return typeof disposer === 'function' ? disposer : () => {}
    },
  }
  await apply(ctx, {
    definitions: { roots: ['.dsh/workflows'] },
    telemetry: { enabled: false },
  })
  assert.deepEqual(registrations.map(entry => entry.definition.name).sort(), [
    'workflow_complete',
    'workflow_gate',
    'workflow_rerun',
    'workflow_start',
    'workflow_status',
  ])
  assert.equal(registrations.every(entry => typeof entry.options.when === 'function'), true)
  assert.equal(guards.length, 1)
  assert.equal(onChangedDisposed, false)
})
