import { isPlainObject, pickText, sha256, stableStringify, textOf } from './text.js'

const NODE_TYPES = new Set(['task', 'gate', 'end'])
const END_STATUSES = new Set(['completed', 'rejected', 'failed'])
const ENFORCEMENTS = new Set(['advisory', 'strict'])
const ID_PATTERN = /^[a-z0-9][a-z0-9._-]*$/

export class DefinitionError extends Error {
  /**
   * @param {string} file
   * @param {string[]} issues
   */
  constructor(file, issues) {
    super(`invalid workflow definition${file ? ` in ${file}` : ''}: ${issues.join('; ')}`)
    this.name = 'DefinitionError'
    this.file = file
    this.issues = issues
  }
}

/**
 * Compile one or more workflow definitions from parsed JSON/YAML.
 * @param {unknown} raw
 * @param {{ file?: string, locale?: string }} [options]
 * @returns {object[]}
 */
export function compileDefinitions(raw, options = {}) {
  const file = options.file ?? ''
  const locale = options.locale ?? 'en'
  if (Array.isArray(raw)) return raw.map((entry, index) => compileDefinition(entry, { ...options, file: file ? `${file}[${index}]` : '' }))
  if (isPlainObject(raw) && Array.isArray(raw.workflows)) {
    return raw.workflows.map((entry, index) => compileDefinition(entry, { ...options, file: file ? `${file}#${index}` : '' }))
  }
  return [compileDefinition(raw, { ...options, file, locale })]
}

/**
 * Compile a single workflow definition and normalize every runtime field.
 * @param {unknown} raw
 * @param {{ file?: string, locale?: string }} [options]
 * @returns {object}
 */
export function compileDefinition(raw, options = {}) {
  const file = options.file ?? ''
  const locale = options.locale ?? 'en'
  /** @type {string[]} */
  const issues = []
  const issue = (message) => issues.push(message)

  if (!isPlainObject(raw)) throw new DefinitionError(file, ['definition must be an object'])
  const input = /** @type {Record<string, unknown>} */ (raw)

  if (input.schema !== undefined && input.schema !== 'dsh.workflow/1') {
    issue(`unsupported schema ${JSON.stringify(input.schema)}; expected "dsh.workflow/1"`)
  }

  const id = stringField(input.id, 'id', issue)
  const version = numberOrStringField(input.version, 'version', issue)
  const title = textOf(input.title, locale, id)
  const skill = stringField(input.skill ?? id, 'skill', issue)
  const entry = stringField(input.entry, 'entry', issue)
  if (id !== undefined && !ID_PATTERN.test(id)) issue(`id "${id}" must match ${ID_PATTERN}`)
  if (skill !== undefined && !ID_PATTERN.test(skill)) issue(`skill "${skill}" must match ${ID_PATTERN}`)

  const settingsRaw = isPlainObject(input.settings) ? input.settings : {}
  const enforcement = settingsRaw.enforcement === undefined ? 'advisory' : String(settingsRaw.enforcement)
  if (!ENFORCEMENTS.has(enforcement)) issue(`settings.enforcement must be one of ${[...ENFORCEMENTS].join(', ')}`)
  const loops = settingsRaw.loops === true
  const maxLoops = settingsRaw.maxLoops === undefined ? 3 : Number(settingsRaw.maxLoops)
  if (!Number.isInteger(maxLoops) || maxLoops < 1) issue('settings.maxLoops must be a positive integer')

  const nodesRaw = input.nodes
  if (!Array.isArray(nodesRaw) || nodesRaw.length === 0) {
    throw new DefinitionError(file, [...issues, 'nodes must be a non-empty array'])
  }

  /** @type {Map<string, object>} */
  const nodes = new Map()
  /** @type {string[]} */
  const phases = []
  for (const [index, nodeRaw] of nodesRaw.entries()) {
    if (!isPlainObject(nodeRaw)) {
      issue(`nodes[${index}] must be an object`)
      continue
    }
    const source = /** @type {Record<string, unknown>} */ (nodeRaw)
    const nodeId = stringField(source.id, `nodes[${index}].id`, issue)
    if (nodeId === undefined) continue
    if (!ID_PATTERN.test(nodeId)) issue(`node id "${nodeId}" must match ${ID_PATTERN}`)
    if (nodes.has(nodeId)) {
      issue(`duplicate node id "${nodeId}"`)
      continue
    }
    const type = source.type === undefined ? 'task' : String(source.type)
    if (!NODE_TYPES.has(type)) {
      issue(`node "${nodeId}" has unsupported type "${type}"`)
      continue
    }
    const phase = textOf(source.phase, locale, 'main')
    if (!phases.includes(phase)) phases.push(phase)

    const node = {
      id: nodeId,
      type,
      phase,
      title: textOf(source.title, locale, nodeId),
      instructions: typeof source.instructions === 'string' ? source.instructions.trim() : '',
      outputSchema: isPlainObject(source.output) && isPlainObject(source.output.schema)
        ? source.output.schema
        : isPlainObject(source.outputSchema) ? source.outputSchema : (type === 'task' ? { type: 'object' } : null),
      tools: normalizeTools(source.tools, nodeId, issue),
      next: [],
      options: [],
      question: '',
      endStatus: 'completed',
    }

    if (type === 'gate') {
      node.question = textOf(source.question, locale, node.title)
      node.options = normalizeOptions(source.options, nodeId, locale, issue)
      if (node.options.length === 0) issue(`gate "${nodeId}" needs at least one option`)
      const seenLabels = new Set()
      for (const option of node.options) {
        if (seenLabels.has(option.label)) issue(`gate "${nodeId}" has duplicate option label "${option.label}"`)
        seenLabels.add(option.label)
      }
    } else if (type === 'end') {
      const status = source.status === undefined ? 'completed' : String(source.status)
      if (!END_STATUSES.has(status)) issue(`end node "${nodeId}" status must be one of ${[...END_STATUSES].join(', ')}`)
      node.endStatus = status
      if (source.next !== undefined) issue(`end node "${nodeId}" must not declare next`)
    } else {
      node.next = normalizeNext(source.next, nodeId, issue)
      if (node.next.length === 0) issue(`node "${nodeId}" needs next`)
    }

    nodes.set(nodeId, node)
  }

  if (entry !== undefined && !nodes.has(entry)) issue(`entry node "${entry}" does not exist`)
  for (const node of nodes.values()) {
    for (const target of targetsOf(node)) {
      if (!nodes.has(target)) issue(`node "${node.id}" points to unknown node "${target}"`)
    }
  }
  if (issues.length === 0 && nodes.size > 0 && !loops && hasCycle(nodes)) {
    issue('the graph contains a cycle; set settings.loops: true to allow loops')
  }

  if (issues.length > 0) throw new DefinitionError(file, issues)

  const compiled = {
    schema: 'dsh.workflow/1',
    id,
    version,
    title,
    skill,
    entry,
    settings: { enforcement, loops, maxLoops },
    telemetry: isPlainObject(input.telemetry) ? input.telemetry : {},
    phases: phases.map(phase => ({ id: phase, title: phase })),
    nodes: [...nodes.values()],
  }
  const definitionHash = sha256(stableStringify(compiled))
  return { ...compiled, definitionHash, source: { file } }
}

/**
 * @param {unknown} value
 * @param {string} field
 * @param {(message: string) => void} issue
 * @returns {string | undefined}
 */
function stringField(value, field, issue) {
  if (typeof value !== 'string' || value.trim() === '') {
    issue(`${field} must be a non-empty string`)
    return undefined
  }
  return value.trim()
}

/**
 * @param {unknown} value
 * @param {string} field
 * @param {(message: string) => void} issue
 * @returns {string | number | undefined}
 */
function numberOrStringField(value, field, issue) {
  if (typeof value === 'number' && Number.isFinite(value)) return value
  if (typeof value === 'string' && value.trim() !== '') return value.trim()
  issue(`${field} must be a number or non-empty string`)
  return undefined
}

/**
 * @param {unknown} raw
 * @param {string} nodeId
 * @param {(message: string) => void} issue
 * @returns {{ allow: string[] }}
 */
function normalizeTools(raw, nodeId, issue) {
  if (raw === undefined) return { allow: [] }
  if (!isPlainObject(raw)) {
    issue(`node "${nodeId}".tools must be an object`)
    return { allow: [] }
  }
  const allow = raw.allow === undefined ? [] : raw.allow
  if (!Array.isArray(allow) || allow.some(name => typeof name !== 'string' || name.trim() === '')) {
    issue(`node "${nodeId}".tools.allow must be an array of tool names`)
    return { allow: [] }
  }
  return { allow: allow.map(name => name.trim()) }
}

/**
 * @param {unknown} raw
 * @param {string} nodeId
 * @param {(message: string) => void} issue
 * @returns {{ to: string, when?: object }[]}
 */
function normalizeNext(raw, nodeId, issue) {
  if (raw === undefined) return []
  const entries = Array.isArray(raw) ? raw : [raw]
  /** @type {{ to: string, when?: object }[]} */
  const next = []
  for (const [index, entry] of entries.entries()) {
    if (typeof entry === 'string') {
      next.push({ to: entry })
      continue
    }
    if (!isPlainObject(entry)) {
      issue(`node "${nodeId}".next[${index}] must be a node id or an object`)
      continue
    }
    const to = typeof entry.to === 'string' ? entry.to : undefined
    if (!to) {
      issue(`node "${nodeId}".next[${index}].to must be a node id`)
      continue
    }
    if (entry.when !== undefined && !isPlainObject(entry.when)) {
      issue(`node "${nodeId}".next[${index}].when must be an object`)
      continue
    }
    next.push(entry.when === undefined ? { to } : { to, when: normalizeWhen(entry.when, nodeId, index, issue) })
  }
  const conditional = next.filter(rule => rule.when !== undefined)
  const fallback = next.filter(rule => rule.when === undefined)
  if (conditional.length > 0 && fallback.length > 1) {
    issue(`node "${nodeId}" may have only one unconditional next rule`)
  }
  return [...conditional, ...fallback]
}

/**
 * @param {Record<string, unknown>} raw
 * @param {string} nodeId
 * @param {number} index
 * @param {(message: string) => void} issue
 * @returns {object}
 */
function normalizeWhen(raw, nodeId, index, issue) {
  const field = typeof raw.field === 'string' ? raw.field.trim() : ''
  if (field === '') issue(`node "${nodeId}".next[${index}].when.field must be a dotted path`)
  const when = { field }
  if (raw.equals !== undefined) when.equals = raw.equals
  else if (Array.isArray(raw.in)) when.in = raw.in
  else if (raw.exists === true) when.exists = true
  else issue(`node "${nodeId}".next[${index}].when needs equals, in, or exists`)
  return when
}

/**
 * @param {unknown} raw
 * @param {string} nodeId
 * @param {string} locale
 * @param {(message: string) => void} issue
 * @returns {object[]}
 */
function normalizeOptions(raw, nodeId, locale, issue) {
  if (raw === undefined) return []
  if (!Array.isArray(raw)) {
    issue(`gate "${nodeId}".options must be an array`)
    return []
  }
  const options = []
  const seen = new Set()
  for (const [index, entry] of raw.entries()) {
    if (!isPlainObject(entry)) {
      issue(`gate "${nodeId}".options[${index}] must be an object`)
      continue
    }
    const id = typeof entry.id === 'string' ? entry.id.trim() : ''
    if (!id) {
      issue(`gate "${nodeId}".options[${index}].id must be a non-empty string`)
      continue
    }
    if (seen.has(id)) {
      issue(`gate "${nodeId}" has duplicate option id "${id}"`)
      continue
    }
    seen.add(id)
    const label = pickText(entry.label, locale)
    if (!label) {
      issue(`gate "${nodeId}".options[${index}].label must be a non-empty string`)
      continue
    }
    if (typeof entry.next !== 'string' || entry.next.trim() === '') {
      issue(`gate "${nodeId}".options[${index}].next must be a node id`)
      continue
    }
    options.push({
      id,
      label,
      description: pickText(entry.description, locale) ?? '',
      value: entry.value === undefined ? id : entry.value,
      next: entry.next.trim(),
    })
  }
  return options
}

/**
 * @param {object} node
 * @returns {string[]}
 */
function targetsOf(node) {
  if (node.type === 'gate') return node.options.map(option => option.next)
  if (node.type === 'end') return []
  return node.next.map(rule => rule.to)
}

/**
 * @param {Map<string, object>} nodes
 * @returns {boolean}
 */
function hasCycle(nodes) {
  const visiting = new Set()
  const visited = new Set()
  /**
   * @param {string} id
   * @returns {boolean}
   */
  const visit = (id) => {
    if (visiting.has(id)) return true
    if (visited.has(id)) return false
    visiting.add(id)
    for (const target of targetsOf(nodes.get(id))) {
      if (visit(target)) return true
    }
    visiting.delete(id)
    visited.add(id)
    return false
  }
  for (const id of nodes.keys()) {
    if (visit(id)) return true
  }
  return false
}
