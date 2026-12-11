/**
 * Small, dependency-free JSON Schema subset used to validate workflow node
 * outputs. Unsupported keywords are ignored deliberately; the subset is
 * documented in docs/DETAIL.md.
 */

/**
 * @typedef {{ path: string, message: string }} ValidationIssue
 */

/**
 * Validate one value against the supported schema subset.
 * @param {unknown} value
 * @param {unknown} schema
 * @param {string} [path]
 * @returns {ValidationIssue[]}
 */
export function validateJson(value, schema, path = '') {
  /** @type {ValidationIssue[]} */
  const issues = []
  validateInto(value, schema, path, issues)
  return issues
}

/**
 * @param {unknown} value
 * @param {unknown} schema
 * @param {string} path
 * @param {ValidationIssue[]} issues
 */
function validateInto(value, schema, path, issues) {
  if (schema === undefined || schema === null || schema === true) return
  if (typeof schema !== 'object' || Array.isArray(schema)) {
    issues.push({ path, message: 'schema must be an object' })
    return
  }
  const s = /** @type {Record<string, unknown>} */ (schema)

  if (Array.isArray(s.oneOf)) {
    const matches = s.oneOf.filter(candidate => validateJson(value, candidate, path).length === 0)
    if (matches.length !== 1) issues.push({ path, message: 'must match exactly one oneOf branch' })
    return
  }
  if (Array.isArray(s.anyOf)) {
    const matches = s.anyOf.filter(candidate => validateJson(value, candidate, path).length === 0)
    if (matches.length === 0) issues.push({ path, message: 'must match at least one anyOf branch' })
    return
  }
  if (Array.isArray(s.allOf)) {
    for (const candidate of s.allOf) validateInto(value, candidate, path, issues)
    return
  }

  if (Array.isArray(s.enum) && !s.enum.some(entry => Object.is(entry, value))) {
    issues.push({ path, message: `must be one of ${s.enum.map(entry => JSON.stringify(entry)).join(', ')}` })
    return
  }
  if (Object.hasOwn(s, 'const') && !Object.is(s.const, value)) {
    issues.push({ path, message: `must equal ${JSON.stringify(s.const)}` })
    return
  }

  const types = Array.isArray(s.type) ? s.type : s.type === undefined ? [] : [s.type]
  if (types.length > 0 && !types.some(type => matchesType(value, type))) {
    issues.push({ path, message: `must be ${types.join(' or ')}` })
    return
  }

  if (typeof value === 'string') {
    if (typeof s.minLength === 'number' && value.length < s.minLength) {
      issues.push({ path, message: `must have at least ${s.minLength} characters` })
    }
    if (typeof s.maxLength === 'number' && value.length > s.maxLength) {
      issues.push({ path, message: `must have at most ${s.maxLength} characters` })
    }
    if (typeof s.pattern === 'string') {
      try {
        if (!new RegExp(s.pattern).test(value)) issues.push({ path, message: `must match /${s.pattern}/` })
      } catch {
        // An invalid pattern in a definition is a definition problem, not a value problem.
      }
    }
  }

  if (typeof value === 'number') {
    if (typeof s.minimum === 'number' && value < s.minimum) {
      issues.push({ path, message: `must be >= ${s.minimum}` })
    }
    if (typeof s.maximum === 'number' && value > s.maximum) {
      issues.push({ path, message: `must be <= ${s.maximum}` })
    }
    if (s.exclusiveMinimum === true && typeof s.minimum === 'number' && value <= s.minimum) {
      issues.push({ path, message: `must be > ${s.minimum}` })
    }
    if (s.exclusiveMaximum === true && typeof s.maximum === 'number' && value >= s.maximum) {
      issues.push({ path, message: `must be < ${s.maximum}` })
    }
  }

  if (Array.isArray(value)) {
    if (typeof s.minItems === 'number' && value.length < s.minItems) {
      issues.push({ path, message: `must contain at least ${s.minItems} items` })
    }
    if (typeof s.maxItems === 'number' && value.length > s.maxItems) {
      issues.push({ path, message: `must contain at most ${s.maxItems} items` })
    }
    if (s.items !== undefined) {
      value.forEach((entry, index) => validateInto(entry, s.items, joinPath(path, String(index)), issues))
    }
    return
  }

  if (value !== null && typeof value === 'object') {
    const record = /** @type {Record<string, unknown>} */ (value)
    const required = Array.isArray(s.required) ? s.required : []
    for (const key of required) {
      if (!Object.hasOwn(record, key)) issues.push({ path: joinPath(path, String(key)), message: 'is required' })
    }
    const properties = s.properties !== null && typeof s.properties === 'object' && !Array.isArray(s.properties)
      ? /** @type {Record<string, unknown>} */ (s.properties)
      : {}
    for (const [key, child] of Object.entries(properties)) {
      if (Object.hasOwn(record, key)) validateInto(record[key], child, joinPath(path, key), issues)
    }
    if (s.additionalProperties === false) {
      for (const key of Object.keys(record)) {
        if (!Object.hasOwn(properties, key)) issues.push({ path: joinPath(path, key), message: 'is not allowed' })
      }
    } else if (s.additionalProperties !== undefined && typeof s.additionalProperties === 'object') {
      for (const key of Object.keys(record)) {
        if (!Object.hasOwn(properties, key)) {
          validateInto(record[key], s.additionalProperties, joinPath(path, key), issues)
        }
      }
    }
  }
}

/**
 * @param {unknown} value
 * @param {unknown} type
 * @returns {boolean}
 */
function matchesType(value, type) {
  switch (type) {
    case 'object': return value !== null && typeof value === 'object' && !Array.isArray(value)
    case 'array': return Array.isArray(value)
    case 'string': return typeof value === 'string'
    case 'number': return typeof value === 'number' && Number.isFinite(value)
    case 'integer': return Number.isInteger(value)
    case 'boolean': return typeof value === 'boolean'
    case 'null': return value === null
    default: return true
  }
}

/**
 * @param {string} path
 * @param {string} key
 * @returns {string}
 */
function joinPath(path, key) {
  if (path === '') return key
  return /^[A-Za-z_$][\w$]*$/.test(key) ? `${path}.${key}` : `${path}[${JSON.stringify(key)}]`
}

/**
 * Human-readable field list for a schema, used in model-facing instructions.
 * @param {unknown} schema
 * @returns {string[]}
 */
export function requiredFields(schema) {
  if (schema === null || typeof schema !== 'object') return []
  const required = /** @type {Record<string, unknown>} */ (schema).required
  return Array.isArray(required) ? required.map(String) : []
}

/**
 * One-line schema summary for model-facing instructions.
 * @param {unknown} schema
 * @returns {string}
 */
export function describeSchema(schema) {
  if (schema === null || typeof schema !== 'object') return 'any JSON object'
  const s = /** @type {Record<string, unknown>} */ (schema)
  const properties = s.properties !== null && typeof s.properties === 'object' && !Array.isArray(s.properties)
    ? /** @type {Record<string, unknown>} */ (s.properties)
    : {}
  const names = Object.keys(properties)
  if (names.length === 0) return 'any JSON object'
  const required = new Set(requiredFields(schema))
  return names.map(name => {
    const child = /** @type {Record<string, unknown>} */ (properties[name] ?? {})
    const type = typeof child.type === 'string' ? child.type : 'json'
    return `${name}${required.has(name) ? '' : '?'}: ${type}`
  }).join(', ')
}
