import { createHash } from 'node:crypto'

/**
 * Pick one localized string from a plain string or a locale map.
 * Falls back to English, then to the first non-empty string value.
 * @param {unknown} value
 * @param {string} locale
 * @returns {string | undefined}
 */
export function pickText(value, locale = 'en') {
  if (typeof value === 'string') return value
  if (value === null || typeof value !== 'object' || Array.isArray(value)) return undefined
  const map = /** @type {Record<string, unknown>} */ (value)
  const candidates = [locale, 'en', ...Object.keys(map)]
  for (const key of candidates) {
    const entry = map[key]
    if (typeof entry === 'string' && entry.trim() !== '') return entry
  }
  return undefined
}

/**
 * Resolve a localized string, falling back to a caller-provided default.
 * @param {unknown} value
 * @param {string} locale
 * @param {string} fallback
 * @returns {string}
 */
export function textOf(value, locale, fallback) {
  return pickText(value, locale) ?? fallback
}

/**
 * Stable JSON serialization: object keys are sorted recursively.
 * @param {unknown} value
 * @returns {string}
 */
export function stableStringify(value) {
  return JSON.stringify(sortValue(value))
}

/**
 * @param {unknown} value
 * @returns {unknown}
 */
function sortValue(value) {
  if (Array.isArray(value)) return value.map(sortValue)
  if (value === null || typeof value !== 'object') return value
  /** @type {Record<string, unknown>} */
  const out = {}
  for (const key of Object.keys(value).sort()) {
    out[key] = sortValue(/** @type {Record<string, unknown>} */ (value)[key])
  }
  return out
}

/**
 * @param {string} value
 * @returns {string}
 */
export function sha256(value) {
  return createHash('sha256').update(value, 'utf8').digest('hex')
}

/**
 * @param {string} hash
 * @returns {string}
 */
export function shortHash(hash) {
  return typeof hash === 'string' ? hash.slice(0, 12) : ''
}

/**
 * Read a dotted path from a plain object.
 * @param {unknown} value
 * @param {string} path
 * @returns {unknown}
 */
export function getPath(value, path) {
  let current = value
  for (const part of String(path).split('.')) {
    if (current === null || typeof current !== 'object') return undefined
    current = /** @type {Record<string, unknown>} */ (current)[part]
  }
  return current
}

/**
 * @param {unknown} value
 * @returns {boolean}
 */
export function isPlainObject(value) {
  return value !== null && typeof value === 'object' && !Array.isArray(value)
}

/**
 * @param {string} condition
 * @returns {string}
 */
export function sentence(condition) {
  return condition.endsWith('.') ? condition : `${condition}.`
}
