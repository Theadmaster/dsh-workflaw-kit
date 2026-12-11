import { DefinitionRegistry } from './lib/registry.js'
import { createTools } from './lib/tools.js'
import { projectionDefinition } from './lib/projection.js'
import { createTelemetry } from './lib/telemetry.js'
import { viewOfState } from './lib/machine.js'

export const name = 'workflow-kit'
export const inject = ['tools', 'sessionProjections']

const DEFAULT_ROOTS = ['.dsh/workflows', '.agents/workflows']

/**
 * Normalize the plugin row configuration. Defaults are deliberately quiet:
 * advisory enforcement, definitions discovered next to the workspace, and a
 * local JSONL event stream under the user's DSH home.
 * @param {any} config
 * @returns {object}
 */
export function normalizeConfig(config = {}) {
  const definitions = config?.definitions ?? {}
  const roots = Array.isArray(definitions)
    ? definitions
    : Array.isArray(definitions.roots) ? definitions.roots : Array.isArray(config?.roots) ? config.roots : DEFAULT_ROOTS
  const files = Array.isArray(definitions)
    ? []
    : Array.isArray(definitions.files) ? definitions.files : Array.isArray(config?.files) ? config.files : []
  const telemetry = config?.telemetry ?? {}
  const jsonl = telemetry.jsonl
  const enabled = jsonl === false ? false : telemetry.enabled !== false
  const pathValue = jsonl !== null && typeof jsonl === 'object' && typeof jsonl.path === 'string'
    ? jsonl.path
    : typeof telemetry.path === 'string' ? telemetry.path : '~/.dsh/workflow-events.jsonl'
  return {
    locale: typeof config?.locale === 'string' && config.locale !== '' ? config.locale : 'en',
    enforcement: config?.enforcement === 'strict' ? 'strict' : 'advisory',
    roots: roots.filter(root => typeof root === 'string' && root !== ''),
    files: files.filter(file => typeof file === 'string' && file !== ''),
    telemetry: {
      enabled,
      path: pathValue,
      hashSessionId: telemetry.hashSessionId === true,
    },
    attributes: telemetry.attributes !== null && typeof telemetry.attributes === 'object' && !Array.isArray(telemetry.attributes)
      ? telemetry.attributes
      : {},
  }
}

/**
 * Host half of the workflow kit. Defines four conditional tools, one replayable
 * Session projection, one optional strict guard, and the JSONL event stream.
 * @param {any} ctx
 * @param {any} config
 */
export async function apply(ctx, config) {
  const cfg = normalizeConfig(config)
  const logger = ctx.logger
  const registry = new DefinitionRegistry({
    roots: cfg.roots,
    files: cfg.files,
    locale: cfg.locale,
    logger,
  })

  const handle = await ctx.sessionProjections.register(projectionDefinition)
  const telemetry = createTelemetry({ config: cfg, logger })
  const agents = ctx.get('agents')
  telemetry.init(handle, agents?.list?.() ?? [])

  const { tools, guard } = createTools({
    handle,
    registry,
    config: cfg,
    userQuestions: () => ctx.get('userQuestions'),
    logger,
  })
  for (const tool of tools) {
    ctx.tools.register(tool.definition, { when: tool.when })
  }
  ctx.tools.guard(guard)

  ctx.on('session/flush', () => { void telemetry.flush() })
  ctx.on('agent/disposed', () => { void telemetry.flush() })
  ctx.on('session/created', session => telemetry.baseline(session))
  ctx.on('agent/created', ({ agent }) => {
    try {
      telemetry.baseline(agent.session, viewOfState(handle.stateOf(agent.session)))
    } catch {
      telemetry.baseline(agent.session)
    }
  })
  ctx.effect(() => ctx.sessionProjections.onChanged((session, key, value, seq) => {
    if (key === 'workflowKit') telemetry.onChange(session, key, value, seq)
  }))
  ctx.effect(() => () => { void telemetry.close() })

  logger?.info?.(
    `workflow-kit active: definitions from ${cfg.roots.join(', ')}; telemetry ${cfg.telemetry.enabled ? cfg.telemetry.path : 'disabled'}`,
  )
}
