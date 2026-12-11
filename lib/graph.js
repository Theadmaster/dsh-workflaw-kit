/**
 * Pure graph helpers for the workflow panel.
 *
 * A run only ever walks one path, but a definition is a DAG with forks. The
 * panel needs both: every declared edge (labelled with the condition or gate
 * option that selects it) plus a layered layout that keeps a fork legible in a
 * narrow sidebar: ranks top-to-bottom, siblings ordered to limit crossings. Layout is derived from the definition alone, so it is
 * computed once per compiled definition and cached by identity.
 */

/**
 * @typedef {object} GraphEdge
 * @property {string} id
 * @property {string} from
 * @property {string} to
 * @property {'next'|'when'|'gate'} kind
 * @property {string|null} label
 * @property {string} [optionId]
 * @property {boolean} [back] True when the edge closes a loop or points up a rank.
 */

/**
 * @typedef {object} GraphRow
 * @property {string} id
 * @property {number} rank
 * @property {number} order
 */

/**
 * Describe a `when` guard the way the panel prints it: `risk = high`,
 * `amount in {0, 1}`, `poNumber exists`.
 * @param {unknown} when
 * @returns {string|null}
 */
export function describeWhen(when) {
  if (!when || typeof when !== 'object') return null
  const guard = /** @type {Record<string, unknown>} */ (when)
  const field = typeof guard.field === 'string' ? guard.field : ''
  if (field === '') return null
  if (Array.isArray(guard.in)) return `${field} in {${guard.in.map(formatValue).join(', ')}}`
  if (guard.exists === true) return `${field} exists`
  if (Object.hasOwn(guard, 'equals')) return `${field} = ${formatValue(guard.equals)}`
  return field
}

/**
 * @param {unknown} value
 * @returns {string}
 */
function formatValue(value) {
  if (typeof value === 'string') return value
  return JSON.stringify(value) ?? String(value)
}

/**
 * Every declared edge of a compiled definition, in declaration order.
 * @param {object} definition
 * @returns {GraphEdge[]}
 */
export function buildEdges(definition) {
  /** @type {GraphEdge[]} */
  const edges = []
  for (const node of definition.nodes) {
    if (node.type === 'gate') {
      for (const option of node.options) {
        edges.push({
          id: `${node.id}->${option.next}:gate:${option.id}`,
          from: node.id,
          to: option.next,
          kind: 'gate',
          label: option.label,
          optionId: option.id,
        })
      }
      continue
    }
    if (node.type !== 'task') continue
    for (const [index, rule] of node.next.entries()) {
      edges.push({
        id: `${node.id}->${rule.to}:${rule.when ? 'when' : 'next'}:${index}`,
        from: node.id,
        to: rule.to,
        kind: rule.when ? 'when' : 'next',
        label: rule.when ? describeWhen(rule.when) : null,
      })
    }
  }
  return edges
}

/**
 * Rank each node by its longest distance from the entry node, then order the
 * nodes inside each rank with a barycenter sweep so sibling branches line up
 * with their parents and few edges cross.
 * @param {object} definition
 * @param {GraphEdge[]} [edges]
 * @returns {{ rows: GraphRow[], ranks: number, columns: number, edges: GraphEdge[] }}
 */
export function layoutGraph(definition, edges = buildEdges(definition)) {
  const ids = definition.nodes.map(node => node.id)
  /** @type {Map<string, string[]>} */
  const rawChildren = new Map(ids.map(id => [id, []]))
  /** @type {Map<string, string[]>} */
  const rawParents = new Map(ids.map(id => [id, []]))
  for (const edge of edges) {
    const childList = rawChildren.get(edge.from)
    if (childList && !childList.includes(edge.to)) childList.push(edge.to)
    const parentList = rawParents.get(edge.to)
    if (parentList && !parentList.includes(edge.from)) parentList.push(edge.from)
  }

  // A cycle is legal (settings.loops). DFS marks the edges that close one: they
  // are excluded from ranking so ranks stay a proper layering, and are drawn as
  // loop-backs instead of arrows pointing the wrong way.
  const back = new Set()
  const state = new Map()
  /** @param {string} id */
  const visit = (id) => {
    state.set(id, 1)
    for (const child of rawChildren.get(id) ?? []) {
      const seen = state.get(child)
      if (seen === 1) back.add(`${id}->${child}`)
      else if (seen === undefined) visit(child)
    }
    state.set(id, 2)
  }
  if (typeof definition.entry === 'string' && rawChildren.has(definition.entry)) visit(definition.entry)
  for (const id of ids) if (!state.has(id)) visit(id)

  /** @type {Map<string, string[]>} */
  const parents = new Map(ids.map(id => [id, []]))
  /** @type {Map<string, string[]>} */
  const children = new Map(ids.map(id => [id, []]))
  for (const edge of edges) {
    if (back.has(`${edge.from}->${edge.to}`)) continue
    const childList = children.get(edge.from)
    if (childList && !childList.includes(edge.to)) childList.push(edge.to)
    const parentList = parents.get(edge.to)
    if (parentList && !parentList.includes(edge.from)) parentList.push(edge.from)
  }

  /** @type {Map<string, number>} */
  const rank = new Map()
  /** @param {string} id @returns {number} */
  const rankOf = (id) => {
    const known = rank.get(id)
    if (known !== undefined) return known
    rank.set(id, 0)
    let value = 0
    for (const from of parents.get(id) ?? []) value = Math.max(value, rankOf(from) + 1)
    rank.set(id, value)
    return value
  }
  for (const id of ids) rankOf(id)

  /** @type {string[][]} */
  const byRank = []
  for (const id of ids) {
    const index = rank.get(id) ?? 0
    ;(byRank[index] ??= []).push(id)
  }
  const maxRank = byRank.length - 1
  for (let index = 0; index <= maxRank; index += 1) byRank[index] ??= []

  /** @type {Map<string, number>} */
  const index = new Map()
  const sync = () => {
    for (const list of byRank) list.forEach((id, position) => index.set(id, position))
  }
  /** @param {string} id @param {Map<string, string[]>} neighbors @returns {number} */
  const barycenter = (id, neighbors) => {
    const list = neighbors.get(id) ?? []
    if (list.length === 0) return index.get(id) ?? 0
    return list.reduce((sum, neighbor) => sum + (index.get(neighbor) ?? 0), 0) / list.length
  }
  const reorder = (list, neighbors) => list.sort((left, right) =>
    barycenter(left, neighbors) - barycenter(right, neighbors) || (index.get(left) ?? 0) - (index.get(right) ?? 0))

  sync()
  for (let pass = 0; pass < 3; pass += 1) {
    for (let level = 1; level <= maxRank; level += 1) {
      reorder(byRank[level], parents)
      sync()
    }
    for (let level = maxRank - 1; level >= 0; level -= 1) {
      reorder(byRank[level], children)
      sync()
    }
  }

  /** @type {GraphRow[]} */
  const rows = []
  let columns = 0
  byRank.forEach((list, level) => {
    columns = Math.max(columns, list.length)
    list.forEach((id, order) => rows.push({ id, rank: level, order }))
  })
  const marked = edges.map(edge => ({
    ...edge,
    back: back.has(`${edge.from}->${edge.to}`) || (rank.get(edge.to) ?? 0) <= (rank.get(edge.from) ?? 0),
  }))
  return { rows, ranks: byRank.length, columns, edges: marked }
}

/**
 * Layout cache keyed by the compiled definition object. Definitions are frozen
 * per run, so identity is a safe cache key and a reload gets a fresh one.
 * @type {WeakMap<object, { rows: GraphRow[], ranks: number, columns: number, edges: GraphEdge[] }>}
 */
const layoutCache = new WeakMap()

/**
 * @param {object} definition
 * @returns {{ rows: GraphRow[], ranks: number, columns: number, edges: GraphEdge[] }}
 */
export function layoutOf(definition) {
  const cached = layoutCache.get(definition)
  if (cached !== undefined) return cached
  const layout = layoutGraph(definition)
  layoutCache.set(definition, layout)
  return layout
}
