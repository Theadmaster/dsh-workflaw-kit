# 工作流级可观测方案（基于 dsh-workflow-kit 现状）

> 统计单元：**一次 workflow run**（`run.id = <agentId>:<callId>`），不是一次会话、不是一条 trace。
> 事实源：`~/.dsh/workflow-events.jsonl`（插件已产出的规范事件）。Langfuse 作为其中一条消费链路 + LLM 侧指标来源。

---

## 0. 直接回答

**是的，容易得多 —— 因为插件已经把「工作流」变成了一等公民。**

你现在缺的不是更多 trace，而是切分单元。dsh-workflow-kit 已经产出了这些：

- 每个事件带 `run.id` / `workflow.id@version` / `workflow.definitionHash` / `node.id` / `node.phase` / `decision` / `durationMs`
- 生命周期事件齐全：`run.started` / `node.entered` / `node.completed` / `node.skipped` / `node.rerun` / `gate.asked` / `gate.answered` / `run.completed|rejected|failed|aborted` / `protocol.violation`
- `eventId` 由 run + 事件类型 + 节点 + 时间戳派生，**天然幂等键**，后端可去重
- `definitionHash` 让不同版本的工作流定义不会混算

本机实测（`~/.dsh/workflow-events.jsonl`，113 条）：7 个 `run.started`、5 completed / 1 failed / 1 rejected、36 次 `node.completed`、19 次 `node.skipped`、6 次 `gate.asked` 但只有 5 次 `gate.answered`、3 次 `protocol.violation`。这些已经足够算出完成率、gate 确认率、返工率、违规率。

**但还差四块，才能覆盖你要的口径：**

| 缺口 | 影响的口径 | 补法 |
|---|---|---|
| 事件里没有 token / TTFT / 模型 / tool 调用 | token 用量、TTFT p50/p90、tool 成功率 | 从 Langfuse trace 取，靠 `run.id` + `sessionId` + 时间窗 join |
| 事件里没有产物指纹（`buildRecord` 不带 output） | 产物重复率、问答一致性 | 插件侧在 `node.completed` 加 `outputHash` / `bytes` |
| 事件里没有 turn 标识 | 咨询轮无法与 run 区分 | 加 `turnId`，或用 Langfuse trace_id + 时间窗归属 |
| 没有终止兜底（无 `workflow_abort` 工具） | 完成率分母、run 未闭合率 | 补 `run.aborted`（idle 超时 / session 结束） |

---

## 1. 现状核查（实测）

### 1.1 已有事件 schema（`lib/telemetry.js` → `buildRecord`）

```json
{
  "schema": "dsh.workflow.event/1",
  "eventId": "<sha256 前 32 位，幂等键>",
  "type": "node.completed",
  "occurredAt": "2026-12-11T13:00:00.123Z",
  "seq": 42,
  "workflow": { "id": "invoice-approval", "version": 3, "definitionHash": "sha256...", "skill": "invoice-approval" },
  "run": { "id": "session:call_00_xxx", "sessionId": "session", "agentId": "session", "status": "running" },
  "node": { "id": "extract", "type": "task", "phase": "intake", "status": "ok", "durationMs": 841, "reruns": 0 },
  "decision": { "optionId": "approve", "label": "通过", "value": "approved" },
  "durationMs": 841, "error": null, "attributes": { "component": "dsh-workflow-kit" }
}
```

### 1.2 已知的口径陷阱（必须处理，否则指标会骗人）

1. **节点时长含等人时间。** `node.durationMs = endedAt - startedAt`。实测有一条 `extract` 节点 `durationMs = 4,566,766`（76 分钟）—— 这显然不是模型在跑。task 节点跨多轮对话时同样会被污染。
   → 必须拆 `execMs`（工具调用实际耗时）与 `waitMs`（等人/等下一轮）；gate 的 `askedAt → answered` 间隔单独算 wait。
2. **run 只能靠 `end` 节点或 failed 收尾。** 工具集里没有 `workflow_abort`（`lib/tools.js` 只有 start / complete / gate / status / rerun）。用户弃聊 → run 永远 `running`，既不进 completed 也不进 failed。
   → 需要 idle 超时 + `session/flush`、`agent/disposed` 时对 active run 补发 `run.aborted`。
3. **fork 不换 runId。** README 已列明：fork 继承父 run，新 attempt 不拆新 runId。→ 完成率分母会被污染，需在 fork 时派生 `run.id` 后缀或加 `attempt` 字段。
4. **重启/重开会话会静默丢事件。** `onChange` 对未 baseline 的 session 直接 `lastViews.set(id, value); return`（不重放历史），且 `next.status === 'idle'` 时不产事件。这是刻意设计（避免重放），但意味着**必须有一条对账任务**：有 `run.started` 而无 terminal 事件的 run 视为 abandoned。
5. **`emitted` 去重是进程内存态**（上限 10000）。进程重启后可能重发，靠 `eventId` 在后端去重 —— 所以后端必须以 `eventId` 为唯一键做 upsert。
6. **协议违规已经有信号。** `protocol.violation` 实测 3 次，这正是「agent 没按工作流走 / 用户没给预期输入」的直接证据，比在 trace 里猜强得多。

### 1.3 Langfuse 现状

在 `/Volumes/fx/projects`（含 `dsh-desktop`、`plugins`）里**没有找到 langfuse 接入代码**，README 也写明「Langfuse/OTLP is intentionally not wired in this version. The JSONL stream is the stable seam a future exporter can consume.」

→ 所以方案按「JSONL 为事实源 + 独立 exporter 双写」设计，不依赖 DSH 内部实现；你实际的 Langfuse 接入点需要你确认后对齐字段。

---

## 2. 目标架构

```
dsh-workflow-kit ──JSONL（事实源，幂等 eventId）──┐
                                                 │
                          ┌──────────────────────┴─────────────────────┐
                          ▼                                            ▼
              exporter（tail + 幂等 upsert）                 Langfuse（LLM 侧事实源）
              ├─ 分析表 runs / nodes / gates / artifacts     ├─ trace / generation / tool span
              └─ 业务口径 + 实时告警                          └─ token / TTFT / tool 成功率
                          │                                            │
                          └────────── join on run.id + sessionId + 时间窗 ──────────┘
                                                 │
                                    Scores API 回写业务指标到 Langfuse
```

**三条设计原则：**

1. **不要只用 Langfuse。** 业务口径（产物重复率、一致性）需要跨 run 比对，Langfuse Metrics API 做不到；实时告警也不能依赖它（OTLP 直连要带 `x-langfuse-ingestion-version: 4` 才实时，否则延迟 10–15 分钟）。
2. **Langfuse 里一条 run = 一个 trace。** `langfuse.trace.name = <workflow.id>@<version>`，`langfuse.session.id = sessionId`，metadata 带 `workflow_id / run_id / node_id / definition_hash / turn_type`。
3. **属性必须传播到每个 span。** Langfuse 的筛选/聚合偏 observation 级，只写 root span 不够 —— 用 OTel Baggage + `BaggageSpanProcessor`，或 SDK 的 `propagate_attributes()`。metadata 只有顶层 key 可过滤，必须显式写 `langfuse.trace.metadata.<key>`。

---

## 3. 插件侧要补的字段（最小改动）

改 `lib/telemetry.js` 的 `buildRecord` / `diffEvents`：

| 字段 | 加在哪 | 用途 |
|---|---|---|
| `node.outputHash` / `node.outputBytes` | `node.completed` | 产物重复率（先 exact hash，再 simhash / embedding） |
| `node.execMs` / `node.waitMs` | `node.entered` / `node.completed` | RT 拆分；gate 用 `askedAt → answered` |
| `turnId` | 所有事件 | turn 归属，剥离咨询轮 |
| `run.attempt` | `run.started` | fork / rerun 的分母隔离 |
| `run.aborted`（reason: idle_timeout / session_end / user_abort） | 新事件 | 完成率分母、未闭合率 |
| `tool` 事件（name / status / errorType / ms） | 新事件 | tool 成功率（也可从 Langfuse tool span 取，二选一） |

同时把 `run.id` 暴露给 LLM 侧埋点（span attribute），否则 Langfuse 侧的 token / TTFT 无法归到 run。

---

## 4. turn 归属：怎么把咨询轮摘出去

run 是跨多轮的，所以「哪些轮属于这个 run」必须判定。**不用上分类器，先用确定性规则：**

- 轮次落在 `[run.started, terminal]` 窗口内 **且** 该轮包含 `workflow_*` 工具调用 → `in_run`
- 窗口内但没有任何 `workflow_*` 调用 → `off_run_consult`（咨询 / 插话）
- 窗口外 → `free_chat` 或 `new_run`

只有 `in_run` 的轮次计入工作流的 token / TTFT / RT；`off_run_consult` 单独统计「噪声占比」（这本身就是一个值得盯的指标：噪声高说明工作流契约没写清）。

规则不够时再叠一个小模型分类器兜底，结果写进 `turn_type`。

---

## 5. 指标口径

### 5.1 通用口径（单元 = run）

| 指标 | 定义 | 数据源 |
|---|---|---|
| Token 用量 | run 窗口内 `in_run` 轮次的 generation usage 求和（input / output / cache 分列） | Langfuse |
| TTFT p50 / p90 | generation 的 `completion_start_time - start_time`；run 级取首个 generation | Langfuse（**必须显式上报 `langfuse.observation.completion_start_time`，否则 Langfuse 没有 TTFT**） |
| Tool 调用成功率 | `ok / total`，错误分三类：权限拒绝 / 超时 / 业务失败 | Langfuse tool span 或插件 tool 事件 |
| 任务完成率 | `completed / (completed + rejected + failed + aborted)`；aborted 占比单列 | 分析表 |
| RT | `execMs`（净执行）与 `execMs + waitMs`（端到端）两套并列 | 分析表 |
| Run 未闭合率 | 有 `run.started` 无 terminal 事件且超阈值的 run 占比 | 对账任务 |

### 5.2 业务口径

| 指标 | 定义 | 现状可算？ |
|---|---|---|
| Gate 确认率 | `gate.answered / gate.asked`，按 node_id 与 option 分布拆 | ✅ 现在就能算（实测 5/6） |
| 节点返工率 | `node.rerun / node.entered`，`visits > 1` 计入 | ✅ |
| 协议违规率 | `protocol.violation / run` | ✅（实测 3 次） |
| 产物重复率 | 同 workflow + 同 node 的产物中，`outputHash` 相同（或 simhash / embedding 相似度 > 阈值）的占比 | ❌ 需补 `outputHash` |
| 问答一致性 | 同输入多次生成的一致性：结构化字段逐字段比对 + embedding 相似度 + LLM judge 兜底 | ❌ 需离线评测集 |

### 5.3 口径纪律

分母、窗口、维度（`workflow.id@version` + `definitionHash` / node_id / 模型）必须写死；run 数 < 30 只展示不告警；改定义后旧 `definitionHash` 不与新版混算。

---

## 6. 告警

| 级别 | 指标 | 触发 |
|---|---|---|
| P0（观测自身） | 事件丢失 / 重复率、run 未闭合率、exporter 延迟、Langfuse 到达延迟 | 绝对阈值 |
| P0（可用性） | run 失败率、tool 失败率（按 errorType）、协议违规率突增 | 绝对阈值 + 最小样本量 |
| P1（体验） | RT p90、TTFT p90、token 成本突增 | 环比 + 同比 |
| P2（业务） | gate 确认率、返工率、产物重复率、一致性 | 环比趋势 + 人工确认 |

实时告警走分析表；Langfuse 用于事后归因（Metrics API v2 有 `row_limit` 默认 100 / 上限 1000，高基数维度如 traceId / sessionId 只能在 top-N 查询里用）。

---

## 7. 落地顺序

1. **插件补字段**（半天）：`outputHash` / `execMs` / `waitMs` / `turnId` / `run.attempt` / `run.aborted` 兜底。
2. **exporter**（1–2 天）：tail JSONL → 按 `eventId` upsert 入分析表；同时发 OTLP 到 Langfuse（`/api/public/otel/v1/traces`，HTTP/protobuf，带 `x-langfuse-ingestion-version: 4`）。
3. **Langfuse 对齐**（1 天）：trace 命名、metadata 传播、`completion_start_time`，确认 run ↔ trace 的 join 键。
4. **看板 + 告警**：先通用口径，再业务口径。
5. **评测集**：产物重复率与一致性需要固定输入集离线跑。

---

## 8. 风险

- 节点时长目前含等人时间，不拆分会直接毁掉 RT 口径。
- 无 abort 兜底 → 完成率分母不可信，必须先做对账。
- fork 不换 runId → 跨 fork 的完成率会重复计数。
- Langfuse 无原生 TTFT 字段，靠 `completion_start_time` 推导；不显式上报就永远没有 p50/p90。
- OTLP 不支持 gRPC；非 v4 header 链路有 10–15 分钟延迟。
- 事件正文涉及业务内容，上报前做字段投影，只留结构字段与哈希。
