import { promises as fs } from 'node:fs'
import path from 'node:path'
import { compileDefinitions, DefinitionError } from './compiler.js'

const MAX_FILES = 200
const MAX_DEPTH = 6
const SKIP_DIRS = new Set(['node_modules', '.git', '.svn', '.hg'])

let yamlPromise

/**
 * Lazily resolve a YAML implementation. The running Harness ships `yaml`, so
 * the plugin stays dependency-free while still accepting YAML definitions.
 * @returns {Promise<{ parse(text: string): unknown }>}
 */
async function getYaml() {
  if (yamlPromise === undefined) {
    yamlPromise = (async () => {
      try {
        const mod = await import('yaml')
        return mod.default ?? mod
      } catch {
        // Fall through to the Harness installation.
      }
      const anchor = process.env.DSH_INSTALL_DIR
      if (typeof anchor === 'string' && anchor !== '') {
        try {
          const { createRequire } = await import('node:module')
          const requireFromDsh = createRequire(path.join(anchor, 'package.json'))
          return requireFromDsh('yaml')
        } catch {
          // Fall through to the explicit error below.
        }
      }
      throw new Error('YAML workflow definitions require the "yaml" package; use .json definitions instead')
    })()
  }
  return yamlPromise
}

/**
 * Per-workspace definition loader with a cache keyed by the resolved cwd.
 */
export class DefinitionRegistry {
  /**
   * @param {{ roots: string[], files: string[], locale: string, logger?: any }} options
   */
  constructor(options) {
    this.roots = options.roots
    this.files = options.files
    this.locale = options.locale
    this.logger = options.logger
    /** @type {Map<string, Promise<object>>} */
    this.cache = new Map()
  }

  /**
   * Load every definition visible to one workspace. Missing roots are not an
   * error; malformed files are reported and skipped.
   * @param {string|undefined} cwd
   * @param {AbortSignal} [signal]
   * @returns {Promise<{ definitions: object[], bySkill: Map<string, object[]>, errors: string[], roots: string[] }>}
   */
  forCwd(cwd, signal) {
    const key = path.resolve(cwd && cwd !== '' ? cwd : process.cwd())
    const cached = this.cache.get(key)
    if (cached !== undefined) return cached
    const promise = this.load(key, signal).catch(error => {
      this.cache.delete(key)
      const message = error instanceof Error ? error.message : String(error)
      this.logger?.warn?.(`workflow-kit: cannot load definitions for ${key}: ${message}`)
      return { definitions: [], bySkill: new Map(), errors: [message], roots: [] }
    })
    this.cache.set(key, promise)
    return promise
  }

  /**
   * @param {string} cwd
   * @param {AbortSignal} [signal]
   * @returns {Promise<{ definitions: object[], bySkill: Map<string, object[]>, errors: string[], roots: string[] }>}
   */
  async load(cwd, signal) {
    const roots = unique(this.roots.map(root => resolvePath(cwd, root)))
    const files = await this.collect(cwd, roots, signal)
    /** @type {object[]} */
    const definitions = []
    /** @type {string[]} */
    const errors = []
    /** @type {Map<string, object>} */
    const ids = new Map()
    for (const file of files) {
      if (signal?.aborted) throw new Error('workflow definition discovery aborted')
      try {
        const parsed = file.endsWith('.json')
          ? JSON.parse(await fs.readFile(file, 'utf8'))
          : (await getYaml()).parse(await fs.readFile(file, 'utf8'))
        const compiled = compileDefinitions(parsed, { file, locale: this.locale })
        for (const definition of compiled) {
          const existing = ids.get(definition.id)
          if (existing !== undefined) {
            errors.push(`duplicate workflow id "${definition.id}" in ${file} and ${existing}`)
            this.logger?.warn?.(`workflow-kit: duplicate workflow id "${definition.id}" in ${file}; skipped`)
            continue
          }
          ids.set(definition.id, file)
          definitions.push(definition)
        }
      } catch (error) {
        const message = error instanceof DefinitionError
          ? error.message
          : `cannot load ${file}: ${error instanceof Error ? error.message : String(error)}`
        errors.push(message)
        this.logger?.warn?.(`workflow-kit: ${message}`)
      }
    }
    /** @type {Map<string, object[]>} */
    const bySkill = new Map()
    for (const definition of definitions) {
      const list = bySkill.get(definition.skill) ?? []
      list.push(definition)
      bySkill.set(definition.skill, list)
    }
    return { definitions, bySkill, errors, roots }
  }

  /**
   * @param {string} cwd
   * @param {string[]} roots
   * @param {AbortSignal} [signal]
   * @returns {Promise<string[]>}
   */
  async collect(cwd, roots, signal) {
    /** @type {string[]} */
    const files = []
    const seen = new Set()
    const add = (file) => {
      const resolved = path.resolve(file)
      if (seen.has(resolved)) return
      seen.add(resolved)
      files.push(resolved)
    }
    for (const root of [...roots, ...this.files.map(file => resolvePath(cwd, file))]) {
      if (files.length >= MAX_FILES) break
      if (signal?.aborted) break
      let stat
      try {
        stat = await fs.stat(root)
      } catch {
        continue
      }
      if (stat.isFile()) {
        if (isDefinitionFile(root)) add(root)
        continue
      }
      if (!stat.isDirectory()) continue
      await this.walk(root, 0, add, signal)
    }
    return files
  }

  /**
   * @param {string} dir
   * @param {number} depth
   * @param {(file: string) => void} add
   * @param {AbortSignal} [signal]
   */
  async walk(dir, depth, add, signal) {
    if (depth > MAX_DEPTH) return
    let entries
    try {
      entries = await fs.readdir(dir, { withFileTypes: true })
    } catch {
      return
    }
    for (const entry of entries.sort((a, b) => a.name.localeCompare(b.name))) {
      if (signal?.aborted) return
      const full = path.join(dir, entry.name)
      if (entry.isDirectory()) {
        if (SKIP_DIRS.has(entry.name) || entry.name.startsWith('.')) continue
        await this.walk(full, depth + 1, add, signal)
      } else if (entry.isFile() && isDefinitionFile(entry.name)) {
        add(full)
      }
    }
  }
}

/**
 * @param {string} file
 * @returns {boolean}
 */
function isDefinitionFile(file) {
  return /\.(json|ya?ml)$/i.test(file)
}

/**
 * @param {string} cwd
 * @param {string} candidate
 * @returns {string}
 */
function resolvePath(cwd, candidate) {
  return path.isAbsolute(candidate) ? candidate : path.resolve(cwd, candidate)
}

/**
 * @template T
 * @param {T[]} values
 * @returns {T[]}
 */
function unique(values) {
  return [...new Set(values)]
}
