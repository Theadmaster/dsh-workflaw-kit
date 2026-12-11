import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import vm from 'node:vm'

/**
 * Load the browser module in a VM with a tiny React stub. The test only needs
 * element construction: render helpers must not throw before a browser exists.
 */
function loadPlugin(statePresets = []) {
  let definition
  const sandbox = {
    window: { __ModuleLoader__: { load(value) { definition = value } } },
    console,
  }
  vm.runInNewContext(readFileSync(new URL('../client.js', import.meta.url), 'utf8'), sandbox)
  assert.ok(definition, 'client module loaded')
  const React = {
    createElement(type, props, ...children) {
      return { type, props: props ?? {}, children }
    },
    useState(initial) { const next = statePresets.length > 0 ? statePresets.shift() : initial; return [next, () => {}] },
    useRef() { return { current: null } },
    useEffect() {},
    useMemo(factory) { return factory() },
  }
  return definition.factory(name => {
    if (name === 'react') return React
    throw new Error(`unexpected module ${name}`)
  })
}

function makeContext() {
  const components = new Map()
  const ctx = {
    effect(callback) {
      const disposer = callback()
      return typeof disposer === 'function' ? disposer : () => {}
    },
    locale: {
      register() { return () => {} },
      bind() {
        return key => ({
          'node.ok': 'Done',
          'node.running': 'Running',
          'node.waiting': 'Waiting',
          'node.pending': 'Pending',
          'status.waiting-gate': 'Waiting for you',
          'status.running': 'Running',
          'status.completed': 'Completed',
          'tab.title': 'Workflow',
          'tool.open': 'Open panel',
          'tool.details': 'Details',
          'gate.dockHint': 'Answer in the conversation card',
          'panel.empty.title': 'No workflow run yet',
          'panel.empty.body': 'Load a skill',
          'gate.title': 'Waiting for your decision',
          'gate.hint': 'Choose in the conversation',
          'panel.progress': 'Progress',
          'panel.run': 'Run',
          'panel.definition': 'Definition',
          'phase.main': 'Other',
          'node.task': 'Task',
          'node.gate': 'Gate',
        })[key] ?? key
      },
    },
    sidebarRightTabs: {
      register(definition) {
        components.set(`tab:${definition.kind}`, definition)
        return () => {}
      },
    },
    sidebarRight: { openTab() {} },
    slots: {
      inject(_name, callback) { return callback() },
      register(options, component) {
        components.set(options.key ?? options.id, component)
        return () => {}
      },
    },
  }
  return { ctx, components }
}

function render(element) {
  if (typeof element?.type === 'function') return render(element.type(element.props))
  return element
}

function collect(node, out = []) {
  if (Array.isArray(node)) {
    for (const child of node) collect(child, out)
    return out
  }
  if (!node || typeof node !== 'object') return out
  out.push(node)
  if (node.children) collect(node.children, out)
  return out
}

function textOf(node) {
  if (typeof node === 'string') return node
  if (Array.isArray(node)) return node.map(textOf).join('')
  if (!node || typeof node !== 'object') return ''
  return textOf(node.children)
}

const VIEW = {
  v: 1,
  status: 'waiting-gate',
  workflow: { id: 'w', version: 1, title: 'Workflow', skill: 's', definitionHash: 'abcdef012345' },
  runId: 'session:call',
  startedAt: 1,
  endedAt: null,
  updatedAt: 2,
  currentNode: { id: 'gate', title: 'Gate', type: 'gate' },
  nodes: [
    { id: 'task', title: 'Task', type: 'task', phase: 'main', status: 'ok', startedAt: 1, endedAt: 2, durationMs: 1, decision: null },
    { id: 'gate', title: 'Gate', type: 'gate', phase: 'main', status: 'waiting', startedAt: 2, endedAt: null, durationMs: null, decision: null, question: 'Continue?', options: [{ id: 'yes', label: 'Yes' }] },
  ],
  phases: [{ id: 'main', title: 'main' }],
  graph: {
    ranks: 2,
    columns: 1,
    rows: [{ id: 'task', rank: 0, order: 0 }, { id: 'gate', rank: 1, order: 0 }],
    edges: [{ id: 'task->gate:next:0', from: 'task', to: 'gate', kind: 'next', label: null, taken: true }],
  },
  pendingGate: { id: 'gate', title: 'Gate', question: 'Continue?', options: [{ id: 'yes', label: 'Yes' }] },
  progress: { done: 1, total: 2 },
  stats: {
    runs: 3,
    completed: 2,
    rejected: 1,
    failed: 0,
    avgDurationMs: 4200,
    decisions: [{ label: 'Yes', count: 2 }],
    nodes: [{ id: 'task', title: 'Task', runs: 3, avgMs: 1200 }],
    recent: [{ runId: 'r1', workflowId: 'w', status: 'completed', durationMs: 4000, endedAt: 1 }],
  },
  violations: 0,
  error: 'example error',
}

test('all client surfaces render without a translator scope error', () => {
  const plugin = loadPlugin()
  const { ctx, components } = makeContext()
  plugin.apply(ctx)

  const panel = components.get('@local/dsh-workflow-kit')
  const dock = components.get('workflow-status')
  const toolCard = components.get('workflow_gate')
  assert.ok(panel)
  assert.ok(dock)
  assert.ok(toolCard)
  assert.ok(components.get('tab:workflow'))

  const empty = panel({ useProjection: () => undefined })
  assert.equal(empty.type, 'div')
  assert.equal(empty.children[0].type, 'style')

  const rendered = panel({ useProjection: () => VIEW })
  assert.equal(rendered.type, 'div')
  const children = rendered.children
  assert.equal(children[0].type, 'style')
  const gateIndex = children.findIndex(child => child?.props?.className === 'dsh-wf-gate')
  const phaseIndex = children.findIndex(child => child?.props?.className === 'dsh-wf-phase')
  assert.ok(gateIndex >= 0, 'gate card present')
  assert.ok(phaseIndex > gateIndex, 'gate card before node groups')
  const all = collect(rendered)
  assert.ok(all.some(child => child.props?.className === 'dsh-wf-error'), 'error banner present')
  const rowMeta = all.find(child => child.props?.className === 'dsh-wf-gnode-meta')
  assert.match(textOf(rowMeta), /Done/)
  const edges = all.filter(child => child.type === 'path' && String(child.props?.className).includes('dsh-wf-edge'))
  assert.equal(edges.length, 1, 'one declared edge rendered')
  assert.match(String(edges[0].props.className), /is-taken/)

  const docked = render(dock({ useProjection: () => VIEW, openPanel() {} }))
  assert.equal(docked.type, 'div')
  assert.equal(docked.children[0].type, 'style')
  assert.match(docked.props['aria-label'], /Waiting for you/)
  const dockAll = collect(docked)
  assert.ok(dockAll.some(child => child.props?.className === 'dsh-wf-dock-hint'), 'gate hint in dock')
  assert.ok(dockAll.some(child => typeof child.props?.className === 'string' && child.props.className.includes('dsh-wf-dock-details')), 'details access in dock')

  const card = render(toolCard({
    phase: 'result',
    block: {
      meta: { dshWorkflow: { kind: 'gate', nodeTitle: 'Gate', optionLabel: 'Yes', runStatus: 'waiting-gate' } },
      content: [{ type: 'text', text: 'ok' }],
      isError: false,
    },
    openPanel() {},
  }))
  assert.equal(card.type, 'div')
  assert.equal(card.children[0].type, 'style')
})

test('selecting a node renders its detail card', () => {
  const plugin = loadPlugin([null, 'task'])
  const { ctx, components } = makeContext()
  plugin.apply(ctx)
  const panel = components.get('@local/dsh-workflow-kit')
  const rendered = panel({ useProjection: () => VIEW })
  const all = collect(rendered)
  const detail = all.find(child => String(child.props?.className ?? '').includes('dsh-wf-detail'))
  assert.ok(detail, 'detail card present')
  assert.match(textOf(detail), /Task/)
  assert.ok(all.some(child => child.props?.className === 'dsh-wf-detail-close'), 'close control present')
  const stats = all.find(child => child.props?.className === 'dsh-wf-stats')
  assert.ok(stats, 'session stats board present')
  assert.match(textOf(stats), /3/)
})

test('searching nodes marks matches and dims the rest', () => {
  const plugin = loadPlugin([null, null, 'task', 0])
  const { ctx, components } = makeContext()
  plugin.apply(ctx)
  const panel = components.get('@local/dsh-workflow-kit')
  const all = collect(panel({ useProjection: () => VIEW }))
  assert.ok(all.some(child => child.props?.className === 'dsh-wf-search-input'), 'search box present')
  const classes = all.map(child => String(child.props?.className ?? ''))
  assert.ok(classes.some(name => name.includes('is-match')), 'active match outlined')
  assert.ok(classes.some(name => name.includes('is-away')), 'non-matching node dimmed')
})
