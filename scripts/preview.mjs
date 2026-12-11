/**
 * Dev preview: render the real panel component outside DSH and dump a static
 * HTML page. Used to check layout after client changes without the GUI.
 *
 *   node scripts/preview.mjs [outfile.html]
 */
import { readFileSync, writeFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import vm from 'node:vm'
import { parse } from 'yaml'
import { compileDefinition } from '../lib/compiler.js'
import { answerGate, applyComplete, completeNode, createRun, emptyState, summarizeRun, viewOfState } from '../lib/machine.js'

const here = fileURLToPath(new URL('.', import.meta.url))
const statePresets = []

/** Load client.js with a tiny React stub and hand back the panel component. */
function loadPanel() {
  let definition
  const sandbox = { window: { __ModuleLoader__: { load(value) { definition = value } } }, console }
  vm.runInNewContext(readFileSync(new URL('../client.js', import.meta.url), 'utf8'), sandbox)
  const React = {
    createElement(type, props, ...children) {
      return { type, props: props ?? {}, children }
    },
    useState(initial) { const next = statePresets.length > 0 ? statePresets.shift() : initial; return [next, () => {}] },
    useRef() { return { current: null } },
    useEffect() {},
    useMemo(factory) { return factory() },
  }
  const plugin = definition.factory(name => {
    if (name === 'react') return React
    throw new Error(`unexpected module ${name}`)
  })
  const components = new Map()
  const ctx = {
    effect(callback) { callback(); return () => {} },
    locale: {
      register() { return () => {} },
      bind() { return key => dict(key) },
    },
    sidebarRightTabs: { register() { return () => {} } },
    sidebarRight: { openTab() {} },
    slots: {
      inject(_name, callback) { return callback() },
      register(options, component) { components.set(options.key ?? options.id, component); return () => {} },
    },
  }
  plugin.apply(ctx)
  return components.get('@local/dsh-workflow-kit')
}

const ZH = {
  'tab.title': '工作流',
  'panel.empty.title': '还没有工作流运行',
  'panel.empty.body': '加载一个绑定了工作流的 skill。',
  'panel.run': '运行',
  'panel.progress': '进度',
  'panel.definition': '定义',
  'panel.graph': '流程',
  'status.idle': '空闲',
  'status.running': '运行中',
  'status.waiting-gate': '等待你确认',
  'status.completed': '已完成',
  'status.rejected': '已驳回',
  'status.failed': '失败',
  'node.pending': '待开始',
  'node.running': '进行中',
  'node.waiting': '等待中',
  'node.ok': '完成',
  'node.failed': '失败',
  'node.skipped': '跳过',
  'node.task': '任务',
  'node.gate': '确认',
  'node.end': '结束',
  'phase.main': '其他',
  'gate.title': '等待你的决定',
  'gate.hint': '请在对话中的确认卡里选择一个固定选项。',
  'legend.taken': '已执行',
  'legend.untaken': '未走',
  'graph.forks': '处分叉',
  'graph.hint': '点击节点查看详情',
  'search.placeholder': '搜索节点',
  'search.none': '无匹配',
  'stats.title': '执行统计 · 本会话',
  'stats.runs': '运行',
  'stats.completed': '完成率',
  'stats.avg': '平均时长',
  'stats.problem': '驳回/失败',
  'detail.phase': '阶段',
  'detail.status': '状态',
  'detail.entry': '进入条件',
  'detail.decision': '决策',
  'detail.visits': '访问次数',
  'detail.instructions': '节点说明',
  'detail.started': '开始',
  'detail.duration': '耗时',
  'detail.output': '输出',
  'detail.truncated': '已截断',
  'detail.close': '关闭',
  'node.via': '条件',
}

function dict(key) {
  return ZH[key] ?? key
}

function styleText(style) {
  return Object.entries(style).map(([key, value]) => `${key.replace(/[A-Z]/g, ch => `-${ch.toLowerCase()}`)}:${value}`).join(';')
}

function escapeHtml(value) {
  return String(value).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')
}

function serialize(node) {
  if (node === null || node === undefined || node === false) return ''
  if (typeof node === 'string') return escapeHtml(node)
  if (Array.isArray(node)) return node.map(serialize).join('')
  const { type, props = {}, children = [] } = node
  const attrs = []
  for (const [key, value] of Object.entries(props)) {
    if (key === 'key' || value === null || value === undefined || value === false) continue
    if (key === 'className') attrs.push(`class="${escapeHtml(value)}"`)
    else if (key === 'style') attrs.push(`style="${escapeHtml(styleText(value))}"`)
    else if (key === 'dangerouslySetInnerHTML') continue
    else attrs.push(`${key}="${escapeHtml(value)}"`)
  }
  const body = children.map(serialize).join('')
  return `<${type}${attrs.length ? ` ${attrs.join(' ')}` : ''}>${body}</${type}>`
}

const yamlText = readFileSync(new URL('../../.dsh/workflows/invoice-approval.workflow.yaml', import.meta.url), 'utf8')
const definition = compileDefinition(parse(yamlText), { file: 'invoice-approval', locale: 'zh' })

let clock = Date.parse('2026-12-11T10:00:00Z')
const at = () => (clock += 1200)

const HIGH = {
  invoiceNo: 'INV-2026-0207',
  vendor: '云杉精密制造有限公司',
  vendorTaxId: '91310000MA1FL2X34Q',
  currency: 'CNY',
  amount: 8000,
  taxAmount: 1040,
  total: 9040,
  issueDate: '2026-11-28',
  dueDate: '2026-12-28',
  terms: 'Net 30',
  poNumber: 'PO-2026-0042',
}
const LOW = {
  invoiceNo: 'INV-2026-0208',
  vendor: '北辰电子有限公司',
  vendorTaxId: '91310000MA1H2K7L8P',
  currency: 'CNY',
  amount: 3000,
  taxAmount: 390,
  total: 3390,
  issueDate: '2026-11-30',
  dueDate: '2026-12-30',
  terms: 'Net 30',
  poNumber: 'PO-2026-0043',
}

/**
 * Walk the invoice workflow. `decision` answers the gate when the risk path
 * reaches one; without it the run stops there.
 * @param {object} invoice
 * @param {'high'|'low'} risk
 * @param {'approve'|'reject'|null} decision
 * @param {string} runId
 * @returns {any}
 */
function walkInvoice(invoice, risk, decision, runId = 'session:preview') {
  let run = createRun(definition, { runId, at: at() })
  const step = output => { run = completeNode(run, definition, { output, at: at() }) }
  step({ ...invoice })
  step({ amountCny: invoice.amount, totalCny: invoice.total, fxRate: 1 })
  step({
    risk,
    findings: risk === 'high'
      ? [{ code: 'po-overrun', message: '价税合计 9,040.00 超出 PO-2026-0042（8,000.00）13%', severity: 'critical' }]
      : [],
  })
  if (risk === 'high') {
    step({ summary: '价税合计 9,040.00，超出 PO-2026-0042 上限 13%。', topSeverity: 'critical' })
  } else {
    step({ autoApproved: true, approver: 'policy:auto', policy: 'risk=low, totalCny=3390 <= 5000' })
  }
  if (decision) run = answerGate(run, definition, { optionId: decision, at: at() })
  if (run.currentNode === 'schedule') {
    step({ paymentRef: `PAY-${invoice.invoiceNo}-20261230`, paymentDate: '2026-12-30' })
  }
  return run
}

/** High-risk path, stopped at the manager gate, after two earlier runs. */
function gateView() {
  const history = [
    summarizeRun(walkInvoice(HIGH, 'high', 'approve', 'session:run-1')),
    summarizeRun(walkInvoice(LOW, 'low', null, 'session:run-2')),
    summarizeRun(walkInvoice(LOW, 'low', null, 'session:run-3')),
  ]
  return viewOfState({ ...emptyState(), run: walkInvoice(HIGH, 'high', null), history })
}

/** Extract settled, normalize currently running: the live node effect. */
function runningView() {
  let run = createRun(definition, { runId: 'session:running', at: at() })
  run = applyComplete(run, definition, {
    nextNodeId: 'normalize',
    output: { text: JSON.stringify(HIGH), truncated: false },
    at: at(),
  })
  return viewOfState({ ...emptyState(), run })
}

/** Low-risk path, auto-approved and paid. */
function doneView() {
  return viewOfState({ ...emptyState(), run: walkInvoice(LOW, 'low', null) })
}

/** A synthetic stress case: 4-way fan-out plus a retry loop. */
const STRESS = compileDefinition({
  id: 'stress',
  version: 1,
  title: { en: 'Wide + loop', zh: '宽分支 + 回环' },
  skill: 'stress',
  entry: 'start',
  settings: { loops: true, maxLoops: 6 },
  nodes: [
    { id: 'start', type: 'task', title: { en: 'Start', zh: '开始' }, next: ['fan'] },
    {
      id: 'fan',
      type: 'task',
      title: { en: 'Fan out', zh: '分派' },
      next: [
        { when: { field: 'lane', equals: 'a' }, to: 'a' },
        { when: { field: 'lane', equals: 'b' }, to: 'b' },
        { when: { field: 'lane', equals: 'c' }, to: 'c' },
        { when: { field: 'lane', equals: 'd' }, to: 'd' },
        { to: 'a' },
      ],
    },
    { id: 'a', type: 'task', title: { en: 'Lane A', zh: '通道 A' }, next: ['join'] },
    { id: 'b', type: 'task', title: { en: 'Lane B', zh: '通道 B' }, next: ['join'] },
    { id: 'c', type: 'task', title: { en: 'Lane C', zh: '通道 C' }, next: ['join'] },
    { id: 'd', type: 'task', title: { en: 'Lane D', zh: '通道 D' }, next: ['join'] },
    { id: 'join', type: 'task', title: { en: 'Join', zh: '汇合' }, next: ['review'] },
    {
      id: 'review',
      type: 'gate',
      title: { en: 'Review', zh: '复核' },
      question: { en: 'Approve the result?', zh: '结果是否通过？' },
      options: [
        { id: 'approve', label: { en: 'Approve', zh: '通过' }, next: 'ok' },
        { id: 'retry', label: { en: 'Retry', zh: '重试' }, next: 'retry' },
      ],
    },
    { id: 'retry', type: 'task', title: { en: 'Retry', zh: '重试处理' }, next: ['fan'] },
    { id: 'ok', type: 'end', title: { en: 'Done', zh: '完成' } },
  ],
}, { locale: 'zh' })

/**
 * One pass: A → retry → C → approve. Leaves a taken back edge and a revisit.
 * @returns {any}
 */
function stressView() {
  let run = createRun(STRESS, { runId: 'session:stress', at: at() })
  const step = output => { run = completeNode(run, STRESS, { output, at: at() }) }
  const gate = optionId => { run = answerGate(run, STRESS, { optionId, at: at() }) }
  step({})
  step({ lane: 'a' })
  step({})
  step({})
  gate('retry')
  step({})
  step({ lane: 'c' })
  step({})
  step({})
  gate('approve')
  return viewOfState({ ...emptyState(), run })
}

const panel = loadPanel()
statePresets.push(
  null, null, '', 0,
  null, null, '', 0,
  null, null, '通道', 0,
  null, 'extract', '', 0,
)
const gatePanel = panel({ useProjection: () => gateView() })
const donePanel = panel({ useProjection: () => doneView() })
const stressPanel = panel({ useProjection: () => stressView() })
const runningPanel = panel({ useProjection: () => runningView() })
const css = gatePanel.children[0].children[0]

const page = `<!doctype html>
<html lang="zh"><head><meta charset="utf-8"><title>workflow panel preview</title>
<style>
:root{--dsw-alias-bg-base:#fff;--dsw-alias-bg-layer-1:#f7f8fa;--dsw-alias-bg-layer-2:#eceff4;--dsw-alias-label-primary:#1b1f24;--dsw-alias-label-secondary:#6b7280;--dsw-alias-border-l1:#e5e7eb;--dsw-alias-border-l2:#c9d1da;--dsw-alias-brand-primary:#2563eb;--dsw-alias-state-success-primary:#16a34a;--dsw-alias-state-warn-primary:#d97706;--dsw-alias-state-error-primary:#dc2626;--dsw-alias-state-idle-primary:#9ca3af}
body{margin:0;background:#eef1f5;font-family:-apple-system,"PingFang SC","Helvetica Neue",sans-serif}
.wrap{display:flex;gap:16px;padding:16px;align-items:flex-start}
.frame{width:${process.env.PREVIEW_WIDTH ?? 372}px;height:1240px;overflow:auto;background:var(--dsw-alias-bg-base);border:1px solid #d5dbe3;border-radius:12px}
.caption{font:12px/1.4 -apple-system,"PingFang SC",sans-serif;color:#475569;margin:0 0 6px 4px}
</style>
<style>${css}</style></head>
<body><div class="wrap">
<div><p class="caption">高风险 → 停在主管审批 gate（分叉可见）</p><div class="frame">${serialize(gatePanel)}</div></div>
<div><p class="caption">低风险 → 自动通过并完成（另一条分支）</p><div class="frame">${serialize(donePanel)}</div></div>
<div><p class="caption">压力用例：4 路扇出 + 重试回边（第 2 次经过分派）</p><div class="frame" style="width:460px">${serialize(stressPanel)}</div></div>
<div><p class="caption">节点执行中：流光边框 + 点开 extract 看执行详情与输出</p><div class="frame">${serialize(runningPanel)}</div></div>
</div>
<style>/* freeze the running sheen at a representative frame for a still image */
.dsh-wf-gnode.is-running::before,.dsh-wf-gnode.is-waiting::before{animation-play-state:paused;animation-delay:-1.3s}</style></body></html>`

const out = process.argv[2] ?? new URL('../preview.html', import.meta.url).pathname
writeFileSync(out, page)
console.log(`wrote ${out}`)
