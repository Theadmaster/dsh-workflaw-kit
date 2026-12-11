# @local/dsh-workflow-kit

Skill-bound business workflows for DeepSeek Harness: live node status in the right sidebar, a compact status bar above the composer, fixed-option gates through the Harness user-question card, replayable Session state, and structured JSONL telemetry.

## Use

1. Add a workflow definition under `.dsh/workflows/` (or `.agents/workflows/`) in the Session workspace.
2. Bind it to a skill with the definition's `skill` field, then load that skill in a conversation.
3. The agent calls `workflow_start` and follows the returned node contract.
4. Open the right sidebar's **Workflow** tab, or use the status bar above the composer.

## Definition format

```yaml
schema: dsh.workflow/1
id: invoice-approval
version: 3
title: { en: Invoice approval, zh: 发票审批 }
skill: invoice-approval
entry: extract
settings:
  enforcement: advisory      # advisory | strict
  maxLoops: 3
nodes:
  - id: extract
    type: task
    phase: intake
    title: { en: Extract fields, zh: 提取字段 }
    instructions: |
      Read the invoice and return its normalized fields.
    output:
      schema:
        type: object
        required: [invoiceNo, amount]
        properties:
          invoiceNo: { type: string }
          amount: { type: number }
    next: [validate]

  - id: validate
    type: task
    phase: intake
    title: { en: Validate, zh: 校验 }
    next: [approve]

  - id: approve
    type: gate
    phase: approval
    title: { en: Manager approval, zh: 主管审批 }
    question: { en: Approve this invoice?, zh: 是否通过这张发票？ }
    options:
      - id: approve
        label: { en: Approve, zh: 通过 }
        value: approved
        next: pay
      - id: reject
        label: { en: Reject, zh: 驳回 }
        value: rejected
        next: rejected

  - id: pay
    type: task
    phase: execution
    title: { en: Schedule payment, zh: 安排付款 }
    next: [done]

  - id: rejected
    type: end
    status: rejected
  - id: done
    type: end
    status: completed
```

`task` nodes declare `instructions`, an optional `output.schema`, an optional `tools.allow` list (strict mode), and `next` rules. `gate` nodes declare a question and fixed options whose `next` points at the next node. `end` nodes declare `completed`, `rejected`, or `failed`.

Conditional branches use a `when` object:

```yaml
next:
  - when: { field: risk, equals: high }
    to: approve
  - to: pay
```

## Tools

| Tool | Visible when | Purpose |
|---|---|---|
| `workflow_start` | a bound skill is loaded and no run is active | start at the entry node and return its contract |
| `workflow_complete` | the current node is a task | validate the declared output, close the node, advance |
| `workflow_gate` | the current node is a waiting gate | ask the fixed question and advance by the selected option |
| `workflow_status` | a run is active | read the current contract and progress; changes nothing |

The tools are hidden outside their state, so the model cannot complete a gate or start a second concurrent run. A wrong call fails with the expected node or option list.

## The graph panel

The panel renders a compiled definition generically: it knows node ids, types,
titles, phases, gate options, `when` guards and nothing else. No workflow name,
node name or business rule is baked into it.

- **Layering.** Nodes are ranked by longest distance from the entry node, so
  every forward arrow points downward. Nodes in a rank are ordered by a
  barycenter sweep over their parents and children to limit crossings.
- **Loops.** `settings.loops` is supported: a DFS marks the edges that close a
  cycle, they are excluded from ranking, and they are drawn as side loop-backs
  with an arrow into the target instead of an arrow pointing upward.
- **Wide fan-out.** The design width grows with the widest rank (`columns * 102
  + margin`), so a five-way branch keeps usable node widths and the graph
  scrolls horizontally instead of squeezing titles.
- **Edges.** Curved arrows; an edge that skips a rank reserves a lane and a wide
  single node in that rank shifts aside. Each edge carries what selects it — a
  `when` guard (`risk = high`) or a gate option (`通过`) — shown above the
  target. Walked edges are solid and highlighted, dead branches stay dashed.
- **Interaction.** Hovering a node dims everything but its immediate edges.
  Clicking a node fills one fixed detail panel below the graph (status, phase,
  start time, duration, incoming conditions, decision, visit count, capped
  output and instructions) — it never follows the node or covers the graph.
  Click the node again, the close button, or the graph background to clear it;
  a focused node toggles with `Enter`/Space. The current node is scrolled into
  view when the run advances.
- **Color.** Type chips (gate amber, end green, task neutral) and status dots
  carry the color; walked edges use a fixed blue accent declared as
  `--dsh-wf-accent` on the panel, so a theme whose `brand` is near-black still
  gets a readable flow. Dead branches stay gray and dashed. The footer prints
  the panel build (`v0.2.0`) so a stale client bundle is obvious.
- **Live node.** A running node gets a pulsing accent ring plus a light sheen
  sweeping across the card; a waiting gate uses the same treatment in amber.
  Walked edges carry a light travelling along the path, so a finished run still
  shows motion. All three are pure CSS and stop under `prefers-reduced-motion`.
- **Search.** The box above the graph matches node title, id, phase and type.
  Non-matching nodes dim, the active match is outlined and scrolled into view,
  `Enter` / `Shift+Enter` steps through matches and opens the detail card,
  `Esc` clears the query.
- **Trace.** The run records which edge was walked (including the gate option),
  so two branches that rejoin the same node stay distinguishable.

Layout lives in `lib/graph.js` (pure, testable); only positioning and rendering
live in `client.js`. `scripts/preview.mjs` renders the real component with an
invoice run plus a synthetic four-way fan-out with a retry loop, which is the
regression check for these properties.

## Live updates and run statistics

The panel is live but not polled. The Host folds every committed Session event
into the `workflowKit` projection; the Client subscribes with `useProjection`
and renders the returned view. A tool result commits, the projection changes,
the panel re-renders. It is event-driven rather than token-streaming, so a
long-running node shows as `running` until its result lands.

Settled runs are summarised (status, duration, gate decisions, per-node
durations) into a bounded per-Session history, and the panel's **Run stats**
block aggregates it: runs, completion rate, average duration, blocked count,
slowest nodes and the latest runs. Everything is computed in the projection, so
a resumed or replayed Session produces the same numbers.

The history is per Session. Cross-session and cross-workspace statistics are
what the JSONL telemetry (`~/.dsh/workflow-events.jsonl`) holds; surfacing them
in the panel needs a Host-to-Client data path, which this plugin does not have
yet.

## Re-running a workflow

`workflow_rerun` is a tool the agent calls when the user asks to re-run. It takes
an optional `fromNodeId`:

- **Whole workflow** — omit the node (or pass the entry node). Every node resets,
  the run clock restarts, and the entry node is entered again.
- **From one node** — that node and every node reachable from it are reset;
  everything upstream keeps its output and decision. The target node is entered
  again, so a gate target waits for a fresh decision.

The reset is recorded as `dshWorkflow.kind: "rerun"` in the tool result, so the
projection folds it exactly like any other step: the panel updates in the same
render as the agent's call, resets the downstream nodes to pending, truncates
the walked path at the re-run point, and marks the node with `↻N`.

## Fixed-option gates

`workflow_gate` asks through the Harness `userQuestions` service and passes only the definition's question and options. The answer is recorded as a durable gate decision and the next node is entered. Gates are root-Session only: the Harness rejects user questions from subagent callers. The panel is read-only for gates; answer in the confirmation card in the conversation, so there is one authority path.

## Previewing the panel

`node scripts/preview.mjs` renders the real panel component with two demo runs
of the invoice workflow and writes `preview.html`. Open it in a browser, or
screenshot it with headless Chrome, to review layout changes without restarting
the GUI (set `PREVIEW_WIDTH` to try a narrow sidebar).

## Telemetry

The plugin appends JSONL records to `~/.dsh/workflow-events.jsonl` by default. One line is one canonical event:

```json
{
  "schema": "dsh.workflow.event/1",
  "eventId": "8f...",
  "type": "node.completed",
  "occurredAt": "2026-12-11T13:00:00.123Z",
  "seq": 42,
  "workflow": { "id": "invoice-approval", "version": 3, "definitionHash": "sha256...", "skill": "invoice-approval" },
  "run": { "id": "session:call", "sessionId": "session", "agentId": "session", "status": "running" },
  "node": { "id": "extract", "type": "task", "phase": "intake", "title": "Extract fields", "status": "ok", "durationMs": 4210 },
  "decision": null,
  "durationMs": 4210,
  "error": null,
  "attributes": { "component": "dsh-workflow-kit" }
}
```

Event types: `run.started`, `node.entered`, `node.completed`, `node.skipped`, `node.rerun`, `gate.asked`, `gate.answered`, `run.completed`, `run.rejected`, `run.failed`, `run.aborted`, and `protocol.violation`. `eventId` is derived from the run, Session event seq, event type, node, and decision, so a backend can deduplicate a replay. The sink is bounded and asynchronous; it never blocks a tool call.

Langfuse/OTLP is intentionally not wired in this version. The JSONL stream is the stable seam a future exporter can consume.

## Configuration

```yaml
config:
  locale: zh
  enforcement: advisory        # advisory | strict
  definitions:
    roots: [.dsh/workflows, .agents/workflows]
    files: []
  telemetry:
    enabled: true
    path: '~/.dsh/workflow-events.jsonl'
    hashSessionId: false
    attributes:
      component: dsh-workflow-kit
```

`strict` adds a tool guard: when a task node declares `tools.allow`, other tools are denied until the node is completed. `advisory` only exposes the node contract and validates outputs.

## Supported schema subset

Node output validation supports `type`, `required`, `properties`, `additionalProperties`, `items`, `enum`, `const`, `minimum`, `maximum`, `minLength`, `maxLength`, `pattern`, `minItems`, `maxItems`, `oneOf`, `anyOf`, and `allOf`. Unsupported JSON Schema keywords are ignored. Malformed workflow files are reported in the Harness log and skipped; other definitions still load.

## Known limitations

- Enforcement is cooperative. Conditional tools, output validation, and the strict guard make skipping hard, but there is no deterministic engine that forces the model to call a tool at a particular step.
- Gates are root-Session only; a subagent cannot ask the user.
- `parallel`/`join` nodes are not implemented. v0 is sequential.
- User-explicit `/skill` invocation does not produce a `skill` tool call, so the automatic binding check only sees model-loaded skills.
- A fork inherits the parent's run through the Session log. Starting a new attempt after a fork is not separated into a new `runId` yet.
- Telemetry is local JSONL. Cross-session dashboards and OTLP export are deferred.
- Definitions are cached per workspace cwd until the plugin reloads; edit and reload the plugin to pick up changes.
