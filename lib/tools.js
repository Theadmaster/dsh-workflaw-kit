import {
  allowedNext,
  answerGate,
  completeNode,
  currentNode,
  createRun,
  descendantsOf,
  isActive,
  nodeById,
  nodeContract,
  rerunFrom,
  viewOfState,
} from './machine.js'
import { describeSchema, validateJson } from './validate.js'
import { isPlainObject } from './text.js'

export const TOOL_NAMES = ['workflow_start', 'workflow_complete', 'workflow_gate', 'workflow_status', 'workflow_rerun']

const EMPTY_OUTPUT_SCHEMA = { type: 'object', additionalProperties: true }

/**
 * Build the four conditional tools and the optional strict-mode guard.
 * @param {{
 *   handle: { stateOf(session: any): object },
 *   registry: any,
 *   config: object,
 *   userQuestions: () => any,
 *   logger?: any
 * }} deps
 * @returns {{ tools: { definition: object, when: (context: any) => boolean | Promise<boolean> }[], guard: (exec: any) => string | undefined }}
 */
export function createTools(deps) {
  const { handle, registry, config, userQuestions, logger } = deps

  /**
   * @param {any} agent
   * @returns {object|null}
   */
  const stateOf = (agent) => {
    if (!agent || !agent.session) return null
    try {
      return handle.stateOf(agent.session)
    } catch {
      return null
    }
  }

  /**
   * @param {any} agent
   * @returns {string}
   */
  const cwdOf = (agent) => agent?.session?.header?.cwd ?? process.cwd()

  /**
   * @param {any} agent
   * @param {AbortSignal} signal
   * @returns {Promise<{ definitions: object[], bySkill: Map<string, object[]>, errors: string[] }>}
   */
  const definitionsOf = async (agent, signal) => {
    const loaded = await registry.forCwd(cwdOf(agent), signal)
    return loaded
  }

  const tools = []

  tools.push({
    definition: {
      name: 'workflow_start',
      description:
        'Start the workflow bound to a loaded workflow skill. Call this before doing the first node. ' +
        'Pass workflowId only when several bound workflows are available. Returns the current node contract.',
      parameters: {
        type: 'object',
        properties: {
          workflowId: { type: 'string', description: 'Workflow id when more than one bound workflow is available.' },
          input: { type: 'object', additionalProperties: true, description: 'Optional structured workflow input.' },
        },
        additionalProperties: false,
      },
      output: {
        schema: EMPTY_OUTPUT_SCHEMA,
        render(_args, value) {
          return [{ type: 'text', text: renderStart(value) }]
        },
        presentationMeta(_args, value) {
          return {
            dshWorkflow: {
              v: 1,
              kind: 'start',
              runId: value.runId,
              workflowId: value.workflowId,
              version: value.version,
              nodeId: value.nodeId,
              nodeTitle: value.nodeTitle,
              title: value.title,
              definition: value.definition,
            },
          }
        },
      },
      async execute(args, exec) {
        assertObject(args, 'workflow_start arguments')
        assertOptionalString(args.workflowId, 'workflowId')
        assertOptionalObject(args.input, 'input')
        const agent = requireAgent(exec, 'workflow_start')
        const state = stateOf(agent) ?? { loadedSkills: [], run: null }
        if (isActive(state.run)) {
          throw new Error(`workflow run "${state.run.runId}" is already active; finish or abort it first`)
        }
        const loaded = await definitionsOf(agent, exec.signal)
        const skills = Array.isArray(state.loadedSkills) ? state.loadedSkills : []
        const candidates = uniqueDefinitions(
          skills.flatMap(skill => loaded.bySkill.get(skill) ?? []),
        )
        const requested = typeof args.workflowId === 'string' && args.workflowId !== ''
          ? candidates.filter(definition => definition.id === args.workflowId)
          : candidates
        if (requested.length === 0) {
          const available = candidates.map(definition => `${definition.id}@${definition.version}`).join(', ') || 'none'
          const hint = loaded.errors.length > 0 ? ` Definition errors: ${loaded.errors.join('; ')}` : ''
          throw new Error(
            `no workflow is bound to the loaded skills (${skills.join(', ') || 'none'}); available: ${available}.${hint}`,
          )
        }
        if (requested.length > 1) {
          throw new Error(
            `several workflows are available: ${requested.map(definition => `${definition.id}@${definition.version}`).join(', ')}; ` +
            'pass workflowId to choose one',
          )
        }
        const definition = requested[0]
        const entry = nodeById(definition, definition.entry)
        if (!entry) throw new Error(`workflow "${definition.id}" has no entry node "${definition.entry}"`)
        const runId = `${agent.id}:${String(exec.callId)}`
        const run = createRun(definition, { runId, at: Date.now(), input: args.input ?? null })
        const node = nodeById(definition, run.currentNode)
        return {
          runId,
          workflowId: definition.id,
          version: definition.version,
          status: run.status,
          nodeId: node.id,
          title: definition.title,
          nodeTitle: node.title,
          instructions: node.instructions,
          requiredOutput: describeSchema(node.outputSchema),
          allowedNext: allowedNext(definition, node),
          definition,
        }
      },
    },
    when: async ({ agent, signal }) => {
      if (!agent) return false
      const state = stateOf(agent)
      if (!state || isActive(state.run)) return false
      const skills = Array.isArray(state.loadedSkills) ? state.loadedSkills : []
      if (skills.length === 0) return false
      try {
        const loaded = await definitionsOf(agent, signal)
        return skills.some(skill => (loaded.bySkill.get(skill) ?? []).length > 0)
      } catch (error) {
        logger?.warn?.(`workflow-kit: cannot evaluate workflow_start visibility: ${error instanceof Error ? error.message : String(error)}`)
        return false
      }
    },
  })

  tools.push({
    definition: {
      name: 'workflow_complete',
      description:
        'Complete the current workflow task node with its declared output. ' +
        'The result validates the output and returns the next node contract. Do not call it for gate nodes.',
      parameters: {
        type: 'object',
        properties: {
          output: { type: 'object', additionalProperties: true, description: 'The node output declared by the current node contract.' },
          status: {
            type: 'string',
            enum: ['ok', 'failed', 'skipped'],
            description: 'Use failed only when the node cannot produce its output; failed ends the run.',
          },
          note: { type: 'string', description: 'Optional short note for the run history.' },
        },
        required: ['output'],
        additionalProperties: false,
      },
      output: {
        schema: EMPTY_OUTPUT_SCHEMA,
        render(_args, value) {
          return [{ type: 'text', text: renderCompletion(value) }]
        },
        presentationMeta(_args, value) {
          return {
            dshWorkflow: {
              v: 1,
              kind: 'complete',
              runId: value.runId,
              workflowId: value.workflowId,
              nodeId: value.nodeId,
              nodeTitle: value.nodeTitle,
              nextTitle: value.nextTitle,
              outcome: value.outcome,
              nextNodeId: value.nextNodeId,
              nextStep: value.nextStep,
              output: value.output ?? null,
              runStatus: value.runStatus,
            },
          }
        },
      },
      async execute(args, exec) {
        assertObject(args, 'workflow_complete arguments')
        assertRequiredObject(args.output, 'output')
        assertOptionalString(args.note, 'note')
        const outcome = args.status ?? 'ok'
        if (!['ok', 'failed', 'skipped'].includes(outcome)) throw new Error('status must be ok, failed, or skipped')
        const agent = requireAgent(exec, 'workflow_complete')
        const state = stateOf(agent)
        const run = state?.run
        if (!run || !isActive(run)) throw new Error('no active workflow run')
        const definition = run.definition
        const node = currentNode(run, definition)
        if (node.type !== 'task') throw new Error(`node "${node.id}" is not a task node`)
        if (outcome === 'ok' && node.outputSchema) {
          const issues = validateJson(args.output, node.outputSchema)
          if (issues.length > 0) {
            throw new Error(
              `workflow node "${node.id}" output is invalid: ${issues.map(issue => `${issue.path || '<root>'}: ${issue.message}`).join('; ')}`,
            )
          }
        }
        const updated = completeNode(run, definition, {
          outcome,
          output: args.output,
          at: Date.now(),
        })
        const nextId = outcome === 'failed' ? null : updated.currentNode
        const nextNode = nextId === null ? null : nodeById(definition, nextId)
        const transition = outcome === 'failed'
          ? 'failed'
          : isTerminal(updated.status)
            ? 'completed'
            : nextNode?.type === 'gate'
              ? 'waiting-gate'
              : 'advanced'
        return {
          runId: run.runId,
          workflowId: definition.id,
          version: definition.version,
          nodeId: node.id,
          nodeTitle: node.title,
          outcome,
          transition,
          runStatus: updated.status,
          nextNodeId: nextId,
          nextStep: nextStepOf(updated, outcome),
          output: outcome === 'failed' ? null : capOutput(args.output),
          nextTitle: nextNode?.title ?? null,
          nextType: nextNode?.type ?? null,
          instructions: nextNode?.instructions ?? '',
          question: nextNode?.type === 'gate' ? nextNode.question : null,
          options: nextNode?.type === 'gate' ? nextNode.options.map(option => ({ id: option.id, label: option.label })) : [],
          requiredOutput: nextNode?.type === 'task' ? describeSchema(nextNode.outputSchema) : '',
          allowedNext: nextNode ? allowedNext(definition, nextNode) : [],
          progress: progressOf(updated),
        }
      },
    },
    when: ({ agent }) => {
      if (!agent) return false
      const state = stateOf(agent)
      if (!state?.run || !isActive(state.run)) return false
      const node = nodeById(state.run.definition, state.run.currentNode)
      return node?.type === 'task'
    },
  })

  tools.push({
    definition: {
      name: 'workflow_gate',
      description:
        'Ask the user to choose one configured option for the current workflow gate. ' +
        'Options and question come from the workflow definition; do not invent alternatives. The result returns the next node contract.',
      parameters: {
        type: 'object',
        properties: {
          note: { type: 'string', description: 'Optional short note shown in the run history.' },
        },
        additionalProperties: false,
      },
      output: {
        schema: EMPTY_OUTPUT_SCHEMA,
        render(_args, value) {
          return [{ type: 'text', text: renderGate(value) }]
        },
        presentationMeta(_args, value) {
          return {
            dshWorkflow: {
              v: 1,
              kind: 'gate',
              runId: value.runId,
              workflowId: value.workflowId,
              gateId: value.gateId,
              nodeTitle: value.gateTitle,
              optionId: value.optionId,
              optionLabel: value.optionLabel,
              nextNodeId: value.nextNodeId,
              runStatus: value.runStatus,
            },
          }
        },
      },
      async execute(args, exec) {
        assertObject(args, 'workflow_gate arguments')
        assertOptionalString(args.note, 'note')
        const agent = requireAgent(exec, 'workflow_gate')
        const state = stateOf(agent)
        const run = state?.run
        if (!run || run.status !== 'waiting-gate') throw new Error('no workflow gate is waiting')
        const definition = run.definition
        const node = currentNode(run, definition)
        if (node.type !== 'gate') throw new Error(`node "${node.id}" is not a gate node`)
        const questions = userQuestions()
        if (!questions || typeof questions.ask !== 'function') {
          throw new Error('workflow gates require the user-questions service')
        }
        let answer
        try {
          answer = await questions.ask({
            questions: [{
              id: node.id,
              question: node.question,
              header: node.title,
              options: node.options.map(option => ({
                label: option.label,
                description: option.description || undefined,
              })),
              multiSelect: false,
            }],
            agent,
            signal: exec.signal,
          })
        } catch (error) {
          const message = error instanceof Error ? error.message : String(error)
          throw new Error(`workflow gate "${node.id}" could not ask the user: ${message}`)
        }
        const item = Array.isArray(answer?.answers)
          ? answer.answers.find(entry => entry?.id === node.id) ?? answer.answers[0]
          : undefined
        const selected = Array.isArray(item?.selected) ? item.selected : []
        if (selected.length !== 1) {
          throw new Error(`gate "${node.id}" needs exactly one selected option; got ${selected.length}`)
        }
        const option = matchGateOption(node, selected[0])
        if (!option) {
          throw new Error(
            `gate "${node.id}" answered with an unknown option "${selected[0]}"; expected one of: ${node.options.map(entry => entry.label).join(', ')}`,
          )
        }
        const updated = answerGate(run, definition, { optionId: option.id, at: Date.now() })
        const nextNode = updated.currentNode ? nodeById(definition, updated.currentNode) : null
        return {
          runId: run.runId,
          workflowId: definition.id,
          version: definition.version,
          gateId: node.id,
          gateTitle: node.title,
          optionId: option.id,
          optionLabel: option.label,
          value: option.value,
          transition: isTerminal(updated.status) ? 'completed' : nextNode?.type === 'gate' ? 'waiting-gate' : 'advanced',
          runStatus: updated.status,
          nextNodeId: updated.currentNode ?? null,
          nextTitle: nextNode?.title ?? null,
          nextType: nextNode?.type ?? null,
          instructions: nextNode?.instructions ?? '',
          question: nextNode?.type === 'gate' ? nextNode.question : null,
          options: nextNode?.type === 'gate' ? nextNode.options.map(entry => ({ id: entry.id, label: entry.label })) : [],
          requiredOutput: nextNode?.type === 'task' ? describeSchema(nextNode.outputSchema) : '',
          allowedNext: nextNode ? allowedNext(definition, nextNode) : [],
          progress: progressOf(updated),
        }
      },
    },
    when: ({ agent }) => {
      if (!agent) return false
      const state = stateOf(agent)
      if (!state?.run || state.run.status !== 'waiting-gate') return false
      const node = nodeById(state.run.definition, state.run.currentNode)
      return node?.type === 'gate'
    },
  })

  tools.push({
    definition: {
      name: 'workflow_status',
      description:
        'Read the current workflow run status, node contract, progress, and pending gate. ' +
        'Use it to reorient after compaction or a long multi-turn conversation; it changes nothing.',
      parameters: { type: 'object', properties: {}, additionalProperties: false },
      output: {
        schema: EMPTY_OUTPUT_SCHEMA,
        render(_args, value) {
          return [{ type: 'text', text: renderStatus(value) }]
        },
        presentationMeta(_args, value) {
          return {
            dshWorkflow: {
              v: 1,
              kind: 'status',
              runId: value.runId,
              workflowId: value.workflowId,
              nodeId: value.currentNode?.id ?? null,
              runStatus: value.status,
            },
          }
        },
      },
      async execute(_args, exec) {
        const agent = requireAgent(exec, 'workflow_status')
        const state = stateOf(agent)
        const run = state?.run
        if (!run) throw new Error('no workflow run in this session')
        const definition = run.definition
        const node = currentNode(run, definition)
        const view = viewOfState(state)
        return {
          runId: run.runId,
          workflowId: definition.id,
          version: definition.version,
          title: definition.title,
          status: run.status,
          currentNode: nodeContract(definition, node),
          progress: progressOf(run),
          nodes: view.nodes.map(entry => ({
            id: entry.id,
            title: entry.title,
            status: entry.status,
            durationMs: entry.durationMs,
            decision: entry.decision,
          })),
          pendingGate: view.pendingGate,
          allowedNext: allowedNext(definition, node),
        }
      },
    },
    when: ({ agent }) => {
      if (!agent) return false
      const state = stateOf(agent)
      return Boolean(state?.run && isActive(state.run))
    },
  })

  tools.push({
    definition: {
      name: 'workflow_rerun',
      description:
        'Re-run the workflow from a node. That node and every node reachable from it lose their state and are ' +
        'executed again; upstream results are kept. Omit fromNodeId to restart from the entry node (whole workflow). ' +
        'Returns the node contract to continue from; gates still need workflow_gate.',
      parameters: {
        type: 'object',
        properties: {
          fromNodeId: {
            type: 'string',
            description: 'Node id to restart from. Omit to restart the whole workflow from the entry node.',
          },
        },
        additionalProperties: false,
      },
      output: {
        schema: EMPTY_OUTPUT_SCHEMA,
        render(_args, value) {
          return [{ type: 'text', text: renderRerun(value) }]
        },
        presentationMeta(_args, value) {
          return {
            dshWorkflow: {
              v: 1,
              kind: 'rerun',
              runId: value.runId,
              workflowId: value.workflowId,
              version: value.version,
              fromNodeId: value.fromNodeId,
              nodeId: value.nodeId,
              runStatus: value.runStatus,
            },
          }
        },
      },
      async execute(args, exec) {
        assertObject(args, 'workflow_rerun arguments')
        assertOptionalString(args.fromNodeId, 'fromNodeId')
        const agent = requireAgent(exec, 'workflow_rerun')
        const state = stateOf(agent)
        const run = state?.run
        if (!run) throw new Error('no workflow run to re-run')
        const definition = run.definition
        const fromNodeId = typeof args.fromNodeId === 'string' && args.fromNodeId !== ''
          ? args.fromNodeId
          : definition.entry
        const node = nodeById(definition, fromNodeId)
        if (!node) throw new Error(`unknown workflow node "${fromNodeId}"`)
        if (node.type === 'end') throw new Error(`node "${fromNodeId}" ends the run and cannot be re-run`)
        const affected = descendantsOf(definition, fromNodeId)
        const updated = rerunFrom(run, definition, fromNodeId, Date.now())
        const current = nodeById(definition, updated.currentNode)
        return {
          runId: run.runId,
          workflowId: definition.id,
          version: definition.version,
          status: updated.status,
          fromNodeId,
          resetCount: affected.size,
          nodeId: current.id,
          nodeTitle: current.title,
          instructions: current.instructions,
          question: current.type === 'gate' ? current.question : null,
          options: current.type === 'gate' ? current.options.map(option => ({ id: option.id, label: option.label })) : [],
          requiredOutput: current.type === 'task' ? describeSchema(current.outputSchema) : '',
          allowedNext: allowedNext(definition, current),
          progress: progressOf(updated),
          runStatus: updated.status,
        }
      },
    },
    when: ({ agent }) => {
      if (!agent) return false
      const state = stateOf(agent)
      return Boolean(state?.run)
    },
  })

  /**
   * Strict-mode guard: one current node may narrow the tools it allows.
   * @param {any} exec
   * @returns {string | undefined}
   */
  const guard = (exec) => {
    if (!exec?.agent) return undefined
    const state = stateOf(exec.agent)
    const run = state?.run
    if (!run || !isActive(run)) return undefined
    const strict = config.enforcement === 'strict' || run.definition.settings?.enforcement === 'strict'
    if (!strict) return undefined
    const node = nodeById(run.definition, run.currentNode)
    if (!node) return undefined
    if (typeof exec.name === 'string' && exec.name.startsWith('workflow_')) return undefined
    const allow = Array.isArray(node.tools?.allow) ? node.tools.allow : []
    if (allow.length === 0) return undefined
    if (allow.includes(exec.name)) return undefined
    return `Workflow node "${node.id}" only allows: ${allow.join(', ')}. Finish the node with workflow_complete first.`
  }

  return { tools, guard }
}

/**
 * @param {object} node
 * @param {string} label
 * @returns {object|undefined}
 */
export function matchGateOption(node, label) {
  const wanted = String(label).trim()
  return node.options.find(option => option.label === wanted)
    ?? node.options.find(option => option.label.toLowerCase() === wanted.toLowerCase())
}

const MAX_OUTPUT_CHARS = 800

/**
 * Keep what a node produced available to the panel without letting a large
 * payload travel through the event log.
 * @param {unknown} value
 * @returns {{ text: string, truncated: boolean }|null}
 */
function capOutput(value) {
  if (value === undefined) return null
  let text
  try {
    text = JSON.stringify(value)
  } catch {
    text = String(value)
  }
  if (typeof text !== 'string') return null
  const truncated = text.length > MAX_OUTPUT_CHARS
  return { text: truncated ? text.slice(0, MAX_OUTPUT_CHARS) : text, truncated }
}

/**
 * The trace entry for the edge just walked. The tool result otherwise records
 * only the next node id, which is not enough for the panel to tell two branches
 * that converge on the same node apart.
 * @param {object} run
 * @param {string} outcome
 * @returns {object|null}
 */
function nextStepOf(run, outcome) {
  if (outcome === 'failed') return null
  const trace = Array.isArray(run.trace) ? run.trace : []
  const last = trace[trace.length - 1]
  if (!last || typeof last.from !== 'string') return null
  return { from: last.from, to: last.to, kind: last.kind, label: last.label ?? null }
}

/**
 * @param {object} value
 * @returns {string}
 */
function renderRerun(value) {
  const lines = [
    `Re-running from **${value.nodeTitle}** (\`${value.fromNodeId}\`): ${value.resetCount} node${value.resetCount === 1 ? '' : 's'} reset, upstream results kept.`,
  ]
  if (value.question) {
    lines.push('', `Question: ${value.question}`, ...value.options.map(option => `- ${option.label}`), '', 'Call `workflow_gate` to ask the user.')
    return lines.join('\n')
  }
  lines.push('', value.instructions || '(no instructions)', '')
  const next = Array.isArray(value.allowedNext) && value.allowedNext.length > 0
    ? value.allowedNext.map(entry => `${entry.title} (${entry.id})`).join(', ')
    : 'end of flow'
  lines.push(`Next: ${next}`)
  return lines.join('\n')
}

/**
 * @param {object} run
 * @returns {{ done: number, total: number }}
 */
function progressOf(run) {
  const states = Object.values(run.nodes ?? {})
  const done = states.filter(state => state.status === 'ok' || state.status === 'failed' || state.status === 'skipped').length
  return { done, total: states.length }
}

/**
 * @param {string} status
 * @returns {boolean}
 */
function isTerminal(status) {
  return status === 'completed' || status === 'rejected' || status === 'failed' || status === 'aborted'
}

/**
 * @param {object} definition
 * @param {object} node
 * @returns {string}
 */
function renderContract(definition, node) {
  const lines = [`**${node.title}** (\`${node.id}\`, ${node.type})`]
  if (node.instructions) lines.push('', node.instructions)
  if (node.type === 'task') {
    const summary = describeSchema(node.outputSchema)
    lines.push('', summary === 'any JSON object' ? 'Output: any JSON object.' : `Output fields: ${summary}.`)
  }
  if (node.type === 'gate') {
    lines.push('', node.question)
    for (const option of node.options) {
      lines.push(`- ${option.label}${option.description ? ` — ${option.description}` : ''}`)
    }
  }
  const next = allowedNext(definition, node)
  if (next.length > 0) lines.push('', `Next: ${next.map(entry => `${entry.title} (${entry.id}, ${entry.type})`).join(', ')}.`)
  return lines.join('\n')
}

/**
 * @param {object} value
 * @returns {string}
 */
function renderStart(value) {
  const definition = value.definition
  const node = nodeById(definition, value.nodeId)
  const header = `Workflow **${value.title}** (${value.workflowId} v${value.version}) started.\nRun: \`${value.runId}\`\n\n`
  return header + renderContract(definition, node)
}

/**
 * @param {object} value
 * @returns {string}
 */
function renderCompletion(value) {
  if (value.transition === 'failed') {
    return `Node **${value.nodeTitle}** failed. Workflow ended with status **${value.runStatus}**.\nRun: \`${value.runId}\``
  }
  if (value.progress.done === value.progress.total) {
    return `Node **${value.nodeTitle}** complete. Workflow ended with status **${value.runStatus}**.\nRun: \`${value.runId}\``
  }
  if (value.nextType === 'gate') {
    return [
      `Node **${value.nodeTitle}** complete.`,
      '',
      `Next is the confirmation gate **${value.nextTitle}** (\`${value.nextNodeId}\`).`,
      value.question,
      ...value.options.map(option => `- ${option.label}`),
      '',
      'Call `workflow_gate` to ask the user; do not answer the gate yourself.',
    ].join('\n')
  }
  return `Node **${value.nodeTitle}** complete.\n\n${renderContractFromValue(value)}`
}

/**
 * @param {object} value
 * @returns {string}
 */
function renderGate(value) {
  const head = `User selected **${value.optionLabel}** for gate **${value.gateTitle}**.\n`
  if (value.progress.done === value.progress.total) {
    return `${head}\nWorkflow ended with status **${value.runStatus}**.`
  }
  return `${head}\n${renderContractFromValue(value)}`
}

/**
 * @param {object} value
 * @returns {string}
 */
function renderContractFromValue(value) {
  const lines = [`Next: **${value.nextTitle}** (\`${value.nextNodeId}\`, ${value.nextType})`]
  if (value.instructions) lines.push('', value.instructions)
  if (value.requiredOutput && value.requiredOutput !== 'any JSON object') lines.push('', `Output fields: ${value.requiredOutput}.`)
  if (value.question) {
    lines.push('', value.question)
    for (const option of value.options) lines.push(`- ${option.label}`)
  }
  if (value.allowedNext?.length > 0) {
    lines.push('', `After that: ${value.allowedNext.map(entry => `${entry.title} (${entry.id})`).join(', ')}.`)
  }
  return lines.join('\n')
}

/**
 * @param {object} value
 * @returns {string}
 */
function renderStatus(value) {
  const lines = [
    `Workflow **${value.title}** (\`${value.workflowId}\` v${value.version}) — status: **${value.status}**`,
    `Run: \`${value.runId}\` · progress: ${value.progress.done}/${value.progress.total}`,
    '',
    ...value.nodes.map(node => {
      const marker = node.status === 'ok' ? '[x]' : node.status === 'running' ? '[>]' : node.status === 'waiting' ? '[?]' : node.status === 'failed' ? '[!]' : '[ ]'
      const decision = node.decision ? ` — ${node.decision.label}` : ''
      return `- ${marker} ${node.title} (${node.status})${decision}`
    }),
    '',
  ]
  const current = value.currentNode
  lines.push(`Current node: **${current.title}** (\`${current.id}\`, ${current.type})`)
  if (current.instructions) lines.push('', current.instructions)
  if (current.type === 'task') {
    lines.push('', current.requiredOutput === 'any JSON object'
      ? 'Output: any JSON object.'
      : `Output fields: ${current.requiredOutput}.`)
  }
  if (current.type === 'gate') {
    lines.push('', current.question)
    for (const option of current.options ?? []) lines.push(`- ${option.label}`)
    lines.push('', 'Call `workflow_gate` to ask the user.')
  }
  if (current.allowedNext?.length > 0) {
    lines.push('', `Next: ${current.allowedNext.map(entry => `${entry.title} (${entry.id})`).join(', ')}.`)
  }
  return lines.join('\n')
}

/**
 * @param {any} exec
 * @param {string} tool
 * @returns {any}
 */
function requireAgent(exec, tool) {
  if (!exec?.agent) throw new Error(`${tool} requires a live agent`)
  return exec.agent
}

/**
 * @param {unknown} args
 * @param {string} label
 */
function assertObject(args, label) {
  if (args === null || typeof args !== 'object' || Array.isArray(args)) {
    throw new Error(`${label} must be an object`)
  }
}

/**
 * @param {unknown} value
 * @param {string} field
 */
function assertOptionalString(value, field) {
  if (value !== undefined && typeof value !== 'string') throw new Error(`${field} must be a string`)
}

/**
 * @param {unknown} value
 * @param {string} field
 */
function assertOptionalObject(value, field) {
  if (value !== undefined && !isPlainObject(value)) throw new Error(`${field} must be an object`)
}

/**
 * @param {unknown} value
 * @param {string} field
 */
function assertRequiredObject(value, field) {
  if (!isPlainObject(value)) throw new Error(`${field} must be an object`)
}

/**
 * @param {object[]} definitions
 * @returns {object[]}
 */
function uniqueDefinitions(definitions) {
  const seen = new Set()
  const out = []
  for (const definition of definitions) {
    const key = `${definition.id}@${definition.version}`
    if (seen.has(key)) continue
    seen.add(key)
    out.push(definition)
  }
  return out
}
