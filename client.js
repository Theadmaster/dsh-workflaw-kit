window.__ModuleLoader__.load({
  id: '@local/dsh-workflow-kit',
  factory(require) {
    const React = require('react')
    const h = React.createElement
    let t = key => key

    const PKG = '@local/dsh-workflow-kit'
    const KIND = 'workflow'
    const NS = 'workflowKit'

    const EN = {
      'tab.title': 'Workflow',
      'guide.title': 'Workflow',
      'guide.description': 'Live workflow nodes, status, gates and run telemetry for this session.',
      'panel.empty.title': 'No workflow run yet',
      'panel.empty.body': 'Load a workflow-bound skill. The agent starts the run with workflow_start and this panel follows every node.',
      'panel.run': 'Run',
      'panel.progress': 'Progress',
      'panel.definition': 'Definition',
      'panel.graph': 'Flow',
      'status.idle': 'Idle',
      'status.running': 'Running',
      'status.waiting-gate': 'Waiting for you',
      'status.completed': 'Completed',
      'status.rejected': 'Rejected',
      'status.failed': 'Failed',
      'status.aborted': 'Aborted',
      'node.pending': 'Pending',
      'node.running': 'Running',
      'node.waiting': 'Waiting',
      'node.ok': 'Done',
      'node.failed': 'Failed',
      'node.skipped': 'Skipped',
      'node.task': 'Task',
      'node.gate': 'Gate',
      'node.end': 'End',
      'phase.main': 'Other',
      'gate.title': 'Waiting for your decision',
      'gate.hint': 'Choose one of the fixed options in the confirmation card in the conversation.',
      'gate.dockHint': 'Answer in the conversation card',
      'tool.start': 'Workflow started',
      'tool.complete': 'Node completed',
      'tool.gate': 'Gate answered',
      'tool.status': 'Workflow status',
      'tool.open': 'Open panel',
      'tool.details': 'Details',
      'legend.taken': 'Executed',
      'legend.untaken': 'Not taken',
      'graph.forks': 'forks',
      'graph.hint': 'Click a node for details',
      'search.placeholder': 'Search nodes',
      'search.none': 'no match',
      'stats.title': 'Run stats · this session',
      'stats.runs': 'runs',
      'stats.completed': 'completed',
      'stats.avg': 'avg time',
      'stats.problem': 'blocked',
      'node.via': 'via',
      'detail.phase': 'Phase',
      'detail.status': 'Status',
      'detail.entry': 'Entered via',
      'detail.decision': 'Decision',
      'detail.visits': 'Visits',
      'detail.instructions': 'Instructions',
      'detail.started': 'Started',
      'detail.duration': 'Duration',
      'detail.output': 'Output',
      'detail.truncated': 'truncated',
      'detail.close': 'Close',
    }

    const ZH = {
      'tab.title': '工作流',
      'guide.title': '工作流',
      'guide.description': '查看当前会话的工作流节点、状态、确认 gate 与运行上报。',
      'panel.empty.title': '还没有工作流运行',
      'panel.empty.body': '加载一个绑定了工作流的 skill，agent 调用 workflow_start 后，这里会实时显示每个节点。',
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
      'status.aborted': '已中止',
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
      'gate.dockHint': '请在对话确认卡中选择',
      'tool.start': '工作流已启动',
      'tool.complete': '节点完成',
      'tool.gate': '已确认',
      'tool.status': '工作流状态',
      'tool.open': '打开面板',
      'tool.details': '详情',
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
      'node.via': '条件',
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
    }

    const CSS = `
.dsh-wf-panel{--dsh-wf-accent:#4f7cf7;--dsh-wf-accent-soft:rgba(79,124,247,.20);height:100%;box-sizing:border-box;overflow:auto;padding:12px 14px 24px;background:var(--dsw-alias-bg-base);color:var(--dsw-alias-label-primary);font-family:inherit;font-size:13px;line-height:1.5}
.dsh-wf-head{display:flex;align-items:flex-start;justify-content:space-between;gap:10px;padding-bottom:10px;border-bottom:1px solid var(--dsw-alias-border-l1)}
.dsh-wf-head-main{min-width:0}
.dsh-wf-title{font-size:15px;font-weight:600;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.dsh-wf-sub{color:var(--dsw-alias-label-secondary);font-size:11px;margin-top:2px}
.dsh-wf-badge{flex:none;border:1px solid var(--dsw-alias-border-l1);border-radius:999px;padding:2px 8px;font-size:11px;color:var(--dsw-alias-label-secondary);white-space:nowrap}
.dsh-wf-badge-running{color:var(--dsh-wf-accent);border-color:var(--dsh-wf-accent)}
.dsh-wf-badge-waiting-gate{color:var(--dsw-alias-state-warn-primary);border-color:var(--dsw-alias-state-warn-primary)}
.dsh-wf-badge-completed{color:var(--dsw-alias-state-success-primary);border-color:var(--dsw-alias-state-success-primary)}
.dsh-wf-badge-rejected,.dsh-wf-badge-failed{color:var(--dsw-alias-state-error-primary);border-color:var(--dsw-alias-state-error-primary)}
.dsh-wf-progress{margin:10px 0 4px}
.dsh-wf-progress-line{display:flex;justify-content:space-between;color:var(--dsw-alias-label-secondary);font-size:11px}
.dsh-wf-bar{height:4px;border-radius:999px;background:var(--dsw-alias-bg-layer-2);margin-top:5px;overflow:hidden}
.dsh-wf-bar-fill{height:100%;background:var(--dsh-wf-accent);border-radius:999px;transition:width .2s ease}
.dsh-wf-phase{margin-top:14px}
.dsh-wf-phase-title{font-size:11px;letter-spacing:.04em;text-transform:uppercase;color:var(--dsw-alias-label-secondary);margin-bottom:4px}
.dsh-wf-flow-head{display:flex;align-items:center;justify-content:space-between;gap:8px;margin-bottom:4px}
.dsh-wf-flow-head .dsh-wf-phase-title{margin-bottom:0}
.dsh-wf-search{display:flex;align-items:center;gap:5px;min-width:0}
.dsh-wf-search-input{width:112px;box-sizing:border-box;border:1px solid var(--dsw-alias-border-l1);border-radius:6px;background:var(--dsw-alias-bg-base);color:var(--dsw-alias-label-primary);font-family:inherit;font-size:10px;padding:2px 6px;outline:none}
.dsh-wf-search-input:focus{border-color:var(--dsh-wf-accent)}
.dsh-wf-search-count{font-size:9px;color:var(--dsw-alias-label-secondary);font-variant-numeric:tabular-nums;white-space:nowrap}
.dsh-wf-gnode.is-away{opacity:.22}
.dsh-wf-gnode.is-match{outline:1px solid var(--dsw-alias-state-warn-primary);outline-offset:1px}
.dsh-wf-row{display:grid;grid-template-columns:10px minmax(0,1fr) auto;gap:8px;align-items:center;min-height:32px;padding:2px 0;border-bottom:1px solid var(--dsw-alias-border-l1)}
.dsh-wf-row:last-child{border-bottom:none}
.dsh-wf-dot{width:8px;height:8px;border-radius:50%;background:var(--dsw-alias-state-idle-primary);display:block}
.dsh-wf-dot-running{background:var(--dsh-wf-accent)}
.dsh-wf-dot-waiting{background:var(--dsw-alias-state-warn-primary)}
.dsh-wf-dot-ok{background:var(--dsw-alias-state-success-primary)}
.dsh-wf-dot-failed{background:var(--dsw-alias-state-error-primary)}
.dsh-wf-dot-skipped{background:var(--dsw-alias-state-idle-primary)}
.dsh-wf-row-main{min-width:0;display:flex;align-items:center;gap:6px;flex-wrap:wrap}
.dsh-wf-row-title{white-space:nowrap;overflow:hidden;text-overflow:ellipsis;max-width:100%}
.dsh-wf-row-type{font-size:10px;color:var(--dsw-alias-label-secondary);border:1px solid var(--dsw-alias-border-l1);border-radius:4px;padding:0 4px}
.dsh-wf-row-meta{color:var(--dsw-alias-label-secondary);font-size:11px;white-space:nowrap}
.dsh-wf-graph-scroll{margin-top:8px;overflow-x:auto;overflow-y:hidden}
.dsh-wf-graph{position:relative;box-sizing:border-box}
.dsh-wf-graph-svg{position:absolute;inset:0;width:100%;height:100%;overflow:visible;pointer-events:none}
.dsh-wf-edge{fill:none;stroke:var(--dsw-alias-border-l2);stroke-width:1.5;stroke-dasharray:3 3;transition:opacity .18s ease,stroke .18s ease}
.dsh-wf-edge.is-muted{opacity:.16}
.dsh-wf-edge.is-taken{stroke:var(--dsh-wf-accent);stroke-width:2;stroke-dasharray:none}
.dsh-wf-arrow{fill:var(--dsw-alias-border-l2);transition:opacity .18s ease,fill .18s ease}
.dsh-wf-arrow.is-muted{opacity:.16}
.dsh-wf-arrow.is-taken{fill:var(--dsh-wf-accent)}
.dsh-wf-edge-label{position:absolute;transform:translate(-50%,-50%);max-width:112px;overflow:hidden;text-overflow:ellipsis;font-size:9px;line-height:15px;padding:0 5px;border-radius:999px;border:1px solid var(--dsw-alias-border-l1);background:var(--dsw-alias-bg-base);color:var(--dsw-alias-label-secondary);white-space:nowrap;pointer-events:none;z-index:2}
.dsh-wf-edge-label.is-taken{border-color:var(--dsh-wf-accent);color:var(--dsh-wf-accent)}
.dsh-wf-gnode{position:absolute;box-sizing:border-box;border:1px solid var(--dsw-alias-border-l2);border-radius:10px;background:var(--dsw-alias-bg-base);padding:4px 6px;display:flex;flex-direction:column;justify-content:center;gap:2px;overflow:hidden;z-index:1;cursor:pointer;box-shadow:0 1px 2px rgba(0,0,0,.05),0 4px 12px -8px rgba(0,0,0,.18);transition:transform .16s ease,border-color .16s ease,box-shadow .16s ease}
@supports (color: color-mix(in srgb, red 10%, white)){.dsh-wf-gnode{border-color:color-mix(in srgb, var(--dsw-alias-label-primary) 18%, transparent)}}
.dsh-wf-gnode:hover{transform:translateY(-1px);box-shadow:0 2px 4px rgba(0,0,0,.06),0 8px 18px -10px rgba(0,0,0,.22)}
.dsh-wf-gnode.is-gate{border-radius:12px}
.dsh-wf-gnode.is-end{border-radius:999px}
.dsh-wf-gnode.is-current{border-color:var(--dsh-wf-accent);box-shadow:0 0 0 1px var(--dsh-wf-accent),0 4px 14px -8px var(--dsh-wf-accent)}
.dsh-wf-gnode.is-pending{border-style:dashed;box-shadow:none}
.dsh-wf-gnode.is-pending .dsh-wf-gnode-top,.dsh-wf-gnode.is-pending .dsh-wf-gnode-meta{opacity:.72}
.dsh-wf-gnode.is-skipped{border-style:dashed;box-shadow:none}
.dsh-wf-gnode.is-skipped .dsh-wf-gnode-top,.dsh-wf-gnode.is-skipped .dsh-wf-gnode-meta{opacity:.45}
.dsh-wf-gnode-top{display:flex;align-items:center;gap:5px;min-width:0}
.dsh-wf-gnode-kind{flex:none;font-size:9.5px;line-height:15px;padding:0 4px;border-radius:4px;border:1px solid var(--dsw-alias-border-l1);color:var(--dsw-alias-label-secondary);background:var(--dsw-alias-bg-layer-1)}
.dsh-wf-gnode-kind.is-gate{color:var(--dsw-alias-state-warn-primary);border-color:var(--dsw-alias-state-warn-primary)}
.dsh-wf-gnode-kind.is-end{color:var(--dsw-alias-state-success-primary);border-color:var(--dsw-alias-state-success-primary)}
.dsh-wf-gnode-title{flex:1;min-width:0;font-size:11.5px;font-weight:600;line-height:1.25;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden;word-break:break-word}
.dsh-wf-gnode-decision{flex:none;max-width:78px;font-size:9px;line-height:15px;border-radius:999px;padding:0 6px;background:var(--dsw-alias-bg-layer-2);color:var(--dsw-alias-label-primary);overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.dsh-wf-gnode-meta{display:flex;align-items:center;gap:4px;font-size:9.5px;color:var(--dsw-alias-label-secondary);white-space:nowrap;overflow:hidden}
.dsh-wf-gnode-meta-text{overflow:hidden;text-overflow:ellipsis}
.dsh-wf-gnode-dot{flex:none;width:6px;height:6px;border-radius:50%;background:var(--dsw-alias-state-idle-primary)}
.dsh-wf-gnode-dot-running{background:var(--dsh-wf-accent)}
.dsh-wf-gnode-dot-waiting{background:var(--dsw-alias-state-warn-primary)}
.dsh-wf-gnode-dot-ok{background:var(--dsw-alias-state-success-primary)}
.dsh-wf-gnode-dot-failed{background:var(--dsw-alias-state-error-primary)}
.dsh-wf-gnode.is-muted{opacity:.26}
.dsh-wf-gnode.is-running::before,.dsh-wf-gnode.is-waiting::before{content:'';position:absolute;inset:0;border-radius:inherit;pointer-events:none;transform:translateX(-130%);animation:dsh-wf-sheen 2.8s ease-in-out infinite}
.dsh-wf-gnode.is-running .dsh-wf-gnode-dot,.dsh-wf-gnode.is-waiting .dsh-wf-gnode-dot{animation:dsh-wf-blink 1.1s ease-in-out infinite}
.dsh-wf-gnode.is-running .dsh-wf-gnode-dot{box-shadow:0 0 0 3px var(--dsw-alias-bg-base),0 0 0 4px var(--dsh-wf-accent)}
.dsh-wf-gnode.is-waiting .dsh-wf-gnode-dot{box-shadow:0 0 0 3px var(--dsw-alias-bg-base),0 0 0 4px var(--dsw-alias-state-warn-primary)}
@keyframes dsh-wf-blink{0%,100%{opacity:1}50%{opacity:.3}}
.dsh-wf-flow{fill:none;stroke:#ffffff;stroke-width:2;stroke-linecap:round;stroke-dasharray:6 42;opacity:.32;animation:dsh-wf-flow 3s linear infinite;pointer-events:none}
@keyframes dsh-wf-flow{to{stroke-dashoffset:-36}}
.dsh-wf-gnode.is-running{border-color:var(--dsh-wf-accent);animation:dsh-wf-live 1.8s ease-in-out infinite}
.dsh-wf-gnode.is-running::before{background:linear-gradient(105deg,transparent 32%,var(--dsh-wf-accent) 50%,transparent 68%);opacity:.34}
.dsh-wf-gnode.is-waiting{border-color:var(--dsw-alias-state-warn-primary);animation:dsh-wf-live-warn 2.2s ease-in-out infinite}
.dsh-wf-gnode.is-waiting::before{background:linear-gradient(105deg,transparent 32%,var(--dsw-alias-state-warn-primary) 50%,transparent 68%);opacity:.26;animation-duration:3.4s}
@keyframes dsh-wf-sheen{0%{transform:translateX(-130%)}100%{transform:translateX(130%)}}
@media (prefers-reduced-motion: reduce){.dsh-wf-gnode.is-running::before,.dsh-wf-gnode.is-waiting::before{animation:none;opacity:.12;transform:none}.dsh-wf-flow{animation:none;opacity:0}.dsh-wf-gnode.is-running .dsh-wf-gnode-dot,.dsh-wf-gnode.is-waiting .dsh-wf-gnode-dot{animation:none}}
.dsh-wf-detail{margin-top:10px;border:1px solid var(--dsw-alias-border-l1);border-radius:8px;background:var(--dsw-alias-bg-layer-1);padding:8px 10px;display:flex;flex-direction:column;gap:4px}
.dsh-wf-detail-head{display:flex;align-items:center;justify-content:space-between;gap:8px}
.dsh-wf-detail-title{font-weight:600;font-size:12px;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.dsh-wf-detail-close{flex:none;border:none;background:transparent;color:var(--dsw-alias-label-secondary);font-size:15px;line-height:1;padding:0 2px;cursor:pointer}
.dsh-wf-detail-row{display:flex;gap:8px;font-size:11px;min-width:0}
.dsh-wf-detail-key{flex:none;min-width:56px;color:var(--dsw-alias-label-secondary)}
.dsh-wf-detail-value{color:var(--dsw-alias-label-primary);min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.dsh-wf-detail-output{font-family:ui-monospace,SFMono-Regular,Menlo,monospace;font-size:10px;line-height:1.5;background:var(--dsw-alias-bg-base);border:1px solid var(--dsw-alias-border-l1);border-radius:6px;padding:6px;max-height:120px;overflow:auto;white-space:pre-wrap;word-break:break-word;color:var(--dsw-alias-label-primary)}
.dsh-wf-detail-instructions{margin-top:2px;font-size:10px;line-height:1.5;color:var(--dsw-alias-label-secondary);white-space:pre-wrap;display:-webkit-box;-webkit-line-clamp:4;-webkit-box-orient:vertical;overflow:hidden}
.dsh-wf-hint{margin-top:8px;font-size:10px;color:var(--dsw-alias-label-secondary)}
.dsh-wf-stats{margin-top:14px;padding-top:8px;border-top:1px solid var(--dsw-alias-border-l1)}
.dsh-wf-stats-title{font-size:11px;color:var(--dsw-alias-label-secondary);margin-bottom:4px}
.dsh-wf-kpis{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:6px;margin:6px 0 8px}
.dsh-wf-kpi{display:flex;flex-direction:column;gap:1px;border:1px solid var(--dsw-alias-border-l1);border-radius:6px;background:var(--dsw-alias-bg-layer-1);padding:5px 6px;min-width:0}
.dsh-wf-kpi-value{font-size:13px;font-weight:600;font-variant-numeric:tabular-nums;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.dsh-wf-kpi-label{font-size:9px;color:var(--dsw-alias-label-secondary);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.dsh-wf-bars{display:flex;flex-direction:column;gap:4px;margin-bottom:8px}
.dsh-wf-bar-row{display:grid;grid-template-columns:minmax(0,1fr) 64px 40px;gap:6px;align-items:center;font-size:10px;color:var(--dsw-alias-label-secondary)}
.dsh-wf-bar-name{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.dsh-wf-bar-track{height:5px;border-radius:999px;background:var(--dsw-alias-bg-layer-2);overflow:hidden}
.dsh-wf-bar-value{display:block;height:100%;border-radius:999px;background:var(--dsh-wf-accent);opacity:.75}
.dsh-wf-bar-dur{text-align:right;font-variant-numeric:tabular-nums}
.dsh-wf-runs{display:flex;flex-direction:column;gap:3px}
.dsh-wf-run-row{display:flex;align-items:center;gap:6px;font-size:10px;color:var(--dsw-alias-label-secondary)}
.dsh-wf-run-status{flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.dsh-wf-run-dur{flex:none;font-variant-numeric:tabular-nums}
.dsh-wf-gnode.is-gate{border-radius:11px}
.dsh-wf-gnode.is-end{border-radius:999px}
.dsh-wf-gnode.is-current{border-color:var(--dsh-wf-accent);box-shadow:0 0 0 1px var(--dsh-wf-accent)}
.dsh-wf-gnode.is-waiting{border-color:var(--dsw-alias-state-warn-primary);box-shadow:0 0 0 1px var(--dsw-alias-state-warn-primary)}
.dsh-wf-gnode.is-pending{background:var(--dsw-alias-bg-base);border-style:dashed}
.dsh-wf-gnode.is-skipped{background:var(--dsw-alias-bg-base);border-style:dashed;opacity:.66}
.dsh-wf-gnode.is-pending .dsh-wf-gnode-title,.dsh-wf-gnode.is-skipped .dsh-wf-gnode-title{font-weight:500;color:var(--dsw-alias-label-secondary)}
.dsh-wf-gnode-title{font-size:12px;font-weight:600;line-height:1.3;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden;word-break:break-word}
.dsh-wf-gnode-meta{display:flex;align-items:center;gap:4px;font-size:9.5px;color:var(--dsw-alias-label-secondary);white-space:nowrap;overflow:hidden}
.dsh-wf-gnode-meta-text{overflow:hidden;text-overflow:ellipsis}
.dsh-wf-gnode-dot{flex:none;width:6px;height:6px;border-radius:50%;background:var(--dsw-alias-state-idle-primary)}
.dsh-wf-gnode-dot-running{background:var(--dsh-wf-accent)}
.dsh-wf-gnode-dot-waiting{background:var(--dsw-alias-state-warn-primary)}
.dsh-wf-gnode-dot-ok{background:var(--dsw-alias-state-success-primary)}
.dsh-wf-gnode-dot-failed{background:var(--dsw-alias-state-error-primary)}
.dsh-wf-legend{display:flex;flex-wrap:wrap;align-items:center;gap:12px;margin-top:10px;color:var(--dsw-alias-label-secondary);font-size:10px}
.dsh-wf-legend-item{display:flex;align-items:center;gap:5px}
.dsh-wf-legend-swatch{width:16px;height:0;border-top:2px solid var(--dsh-wf-accent)}
.dsh-wf-legend-swatch-untaken{border-top:1.5px dashed var(--dsw-alias-border-l2)}
.dsh-wf-chip{font-size:11px;border-radius:999px;padding:1px 7px;background:var(--dsw-alias-bg-layer-2);color:var(--dsw-alias-label-primary)}
.dsh-wf-gate{margin:10px 0 14px;border:1px solid var(--dsw-alias-state-warn-primary);border-radius:8px;padding:10px;background:var(--dsw-alias-bg-layer-1)}
.dsh-wf-gate-title{font-size:11px;color:var(--dsw-alias-state-warn-primary);font-weight:600}
.dsh-wf-gate-q{margin-top:4px}
.dsh-wf-gate-opts{margin-top:6px;color:var(--dsw-alias-label-primary);font-size:12px;line-height:1.6}
.dsh-wf-gate-hint{margin-top:8px;color:var(--dsw-alias-label-secondary);font-size:11px}
.dsh-wf-foot{margin-top:18px;padding-top:8px;border-top:1px solid var(--dsw-alias-border-l1);display:flex;justify-content:space-between;gap:8px;color:var(--dsw-alias-label-secondary);font-size:10px;font-variant-numeric:tabular-nums}
.dsh-wf-empty{--dsh-wf-accent:#4f7cf7;height:100%;box-sizing:border-box;display:flex;flex-direction:column;justify-content:center;align-items:flex-start;gap:6px;padding:24px;background:var(--dsw-alias-bg-base);color:var(--dsw-alias-label-primary);font-size:13px}
.dsh-wf-empty-title{font-weight:600}
.dsh-wf-empty-body{color:var(--dsw-alias-label-secondary);max-width:420px;line-height:1.6}
.dsh-wf-dock{--dsh-wf-accent:#4f7cf7;display:flex;align-items:center;gap:8px;min-height:30px;box-sizing:border-box;overflow:hidden;padding:4px 10px;border:1px solid var(--dsw-alias-border-l1);border-radius:8px;background:var(--dsw-alias-bg-layer-1);color:var(--dsw-alias-label-primary);font-size:12px;margin-bottom:6px}
.dsh-wf-dock-dot{width:7px;height:7px;border-radius:50%;flex:none;background:var(--dsh-wf-accent)}
.dsh-wf-dock-dot-waiting-gate{background:var(--dsw-alias-state-warn-primary)}
.dsh-wf-dock-dot-completed{background:var(--dsw-alias-state-success-primary)}
.dsh-wf-dock-dot-rejected,.dsh-wf-dock-dot-failed{background:var(--dsw-alias-state-error-primary)}
.dsh-wf-dock-dot-aborted{background:var(--dsw-alias-state-idle-primary)}
.dsh-wf-dock-title{font-weight:600;white-space:nowrap;min-width:0;overflow:hidden;text-overflow:ellipsis;flex-shrink:1}
.dsh-wf-dock-node{color:var(--dsw-alias-label-secondary);white-space:nowrap;min-width:0;overflow:hidden;text-overflow:ellipsis;flex-shrink:2}
.dsh-wf-dock-spacer{flex:1;min-width:4px}
.dsh-wf-dock-status{color:var(--dsw-alias-label-secondary);font-size:11px;white-space:nowrap;flex:none}
.dsh-wf-dock-count{color:var(--dsw-alias-label-secondary);font-size:11px;white-space:nowrap;flex:none}
.dsh-wf-dock-hint{color:var(--dsw-alias-state-warn-primary);font-size:11px;white-space:nowrap;flex:none}
.dsh-wf-dock-actions{display:flex;align-items:center;gap:6px;flex:none}
.dsh-wf-dock-button{flex:none;border:1px solid var(--dsw-alias-border-l1);border-radius:6px;background:var(--dsw-alias-bg-base);color:var(--dsw-alias-label-primary);font-size:11px;padding:2px 8px;cursor:pointer}
.dsh-wf-dock-button:hover{border-color:var(--dsw-alias-border-l2)}
.dsh-wf-tool.is-start{border-left:3px solid var(--dsh-wf-accent)}
.dsh-wf-tool.is-complete{border-left:3px solid var(--dsw-alias-state-success-primary)}
.dsh-wf-tool.is-gate{border-left:3px solid var(--dsw-alias-state-warn-primary)}
.dsh-wf-tool{--dsh-wf-accent:#4f7cf7;box-sizing:border-box;border:1px solid var(--dsw-alias-border-l1);border-radius:8px;padding:8px 10px;background:var(--dsw-alias-bg-layer-1);color:var(--dsw-alias-label-primary);font-size:12px;display:flex;flex-direction:column;gap:4px}
.dsh-wf-tool-head{display:flex;align-items:center;gap:6px;flex-wrap:wrap}
.dsh-wf-tool-title{font-weight:600}
.dsh-wf-tool-sub{color:var(--dsw-alias-label-secondary);font-size:11px}
.dsh-wf-tool-body{color:var(--dsw-alias-label-secondary);white-space:pre-wrap;word-break:break-word;font-size:11px;line-height:1.5;max-height:120px;overflow:hidden}
.dsh-wf-tool-error{color:var(--dsw-alias-state-error-primary)}
.dsh-wf-tool-button{align-self:flex-start;border:1px solid var(--dsw-alias-border-l1);border-radius:6px;background:var(--dsw-alias-bg-base);color:var(--dsw-alias-label-primary);font-size:11px;padding:2px 8px;cursor:pointer}
.dsh-wf-tool-button:hover{border-color:var(--dsw-alias-border-l2)}
.dsh-wf-error{margin-top:8px;border:1px solid var(--dsw-alias-state-error-primary);border-radius:6px;padding:6px 8px;color:var(--dsw-alias-state-error-primary);font-size:11px;line-height:1.5}
@media (max-width:720px){.dsh-wf-dock-count{display:none}.dsh-wf-dock-title{max-width:45%}}
`

    /**
     * @param {unknown} ms
     * @returns {string}
     */
    function formatDuration(ms) {
      if (typeof ms !== 'number' || !Number.isFinite(ms)) return ''
      if (ms < 1000) return `${Math.max(0, Math.round(ms))}ms`
      if (ms < 60000) return `${(ms / 1000).toFixed(1)}s`
      return `${Math.round(ms / 60000)}m`
    }

    /**
     * @param {number} ms
     * @returns {string}
     */
    function formatClock(ms) {
      if (typeof ms !== 'number' || !Number.isFinite(ms)) return ''
      const date = new Date(ms)
      const pad = value => String(value).padStart(2, '0')
      return `${pad(date.getHours())}:${pad(date.getMinutes())}:${pad(date.getSeconds())}`
    }

    /**
     * @param {string} status
     * @returns {string}
     */
    function nodeLabel(status) {
      return t(`node.${status}`) || status
    }

    /**
     * @param {string} status
     * @returns {string}
     */
    function statusLabel(status) {
      return t(`status.${status}`) || status
    }

    /**
     * @param {string} phase
     * @returns {string}
     */
    function phaseLabel(phase) {
      if (phase === 'main') return t('phase.main') || phase
      return phase
    }

    /**
     * @param {any} view
     * @returns {string}
     */
    function runShort(view) {
      const value = String(view?.runId ?? '')
      if (value === '') return ''
      const parts = value.split(':')
      return parts.length > 1 ? parts[parts.length - 1].slice(0, 10) : value.slice(0, 10)
    }

    const PANEL_VERSION = '0.2.3'
    const GRAPH = { width: 320, margin: 8, row: 88, nodeH: 50, gap: 10, maxWidth: 230, column: 102 }

    /**
     * A wide fan-out needs more than the pane width; the graph grows and the
     * wrapper scrolls instead of crushing nodes.
     * @param {any} graph
     * @returns {number}
     */
    function designWidthOf(graph) {
      const columns = Number.isFinite(graph.columns) && graph.columns > 0 ? graph.columns : 1
      return Math.max(GRAPH.width, columns * GRAPH.column + GRAPH.margin * 2)
    }

    /**
     * Group layout rows by rank, keeping the barycenter order.
     * @param {any} graph
     * @returns {any[][]}
     */
    function rankRows(graph) {
      const ranks = []
      for (const row of graph.rows) {
        if (!ranks[row.rank]) ranks[row.rank] = []
        ranks[row.rank].push(row)
      }
      return ranks.map(list => (list ?? []).sort((left, right) => left.order - right.order))
    }

    /**
     * @param {any} graph
     * @param {number} width Design width in pixels.
     * @returns {{ box: Map<string, any>, height: number }}
     */
    function geometryOf(graph, width) {
      const ranks = rankRows(graph)
      const byId = new Map(graph.rows.map(row => [row.id, row]))
      const box = new Map()
      ranks.forEach((list, rank) => {
        const slot = (width - GRAPH.margin * 2) / Math.max(1, list.length)
        const nodeWidth = Math.min(slot - GRAPH.gap, GRAPH.maxWidth)
        list.forEach((row, index) => {
          const left = GRAPH.margin + index * slot + (slot - nodeWidth) / 2
          const top = rank * GRAPH.row
          box.set(row.id, { left, top, width: nodeWidth, height: GRAPH.nodeH, cx: left + nodeWidth / 2 })
        })
      })

      // An edge that skips a rank passes behind that rank. Wide single nodes
      // would swallow it, so shift such a node into the free span instead of
      // centering it blindly.
      const through = ranks.map(() => [])
      for (const edge of graph.edges ?? []) {
        const from = byId.get(edge.from)
        const to = byId.get(edge.to)
        if (!from || !to || edge.back) continue
        const span = to.rank - from.rank
        if (span <= 1) continue
        const tail = box.get(edge.from)
        const head = box.get(edge.to)
        for (let level = from.rank + 1; level < to.rank; level += 1) {
          const t = (level - from.rank) / span
          through[level].push(tail.cx + (head.cx - tail.cx) * t)
        }
      }
      const CLEAR = 14
      ranks.forEach((list, rank) => {
        if (list.length !== 1 || through[rank].length === 0) return
        const blocked = through[rank].slice().sort((left, right) => left - right)
        let start = GRAPH.margin
        let best = { start: GRAPH.margin, end: GRAPH.margin }
        for (const x of blocked) {
          const end = x - CLEAR
          if (end - start > best.end - best.start) best = { start, end }
          start = Math.max(start, x + CLEAR)
        }
        const right = width - GRAPH.margin
        if (right - start > best.end - best.start) best = { start, end: right }
        const room = best.end - best.start
        if (room < 60) return
        const nodeWidth = Math.min(GRAPH.maxWidth, room)
        const left = best.start + (room - nodeWidth) / 2
        const current = box.get(list[0].id)
        box.set(list[0].id, { ...current, left, width: nodeWidth, cx: left + nodeWidth / 2 })
      })

      const height = ranks.length === 0 ? 0 : (ranks.length - 1) * GRAPH.row + GRAPH.nodeH + 4
      return { box, height }
    }

    /**
     * @param {any} from
     * @param {any} to
     * @returns {string}
     */
    function edgePath(from, to) {
      const x1 = from.cx
      const y1 = from.top + from.height
      const x2 = to.cx
      const y2 = to.top - 1
      if (Math.abs(x1 - x2) < 0.5) return `M ${x1} ${y1} L ${x2} ${y2}`
      const mid = (y1 + y2) / 2
      return `M ${x1} ${y1} C ${x1} ${mid} ${x2} ${mid} ${x2} ${y2}`
    }

    /**
     * Loop-backs leave the source on the right, swing around the outside and
     * come back into the target, so a cycle never points downward.
     * @param {any} from
     * @param {any} to
     * @param {number} width
     * @returns {string}
     */
    function backEdgePath(from, to, width) {
      const x1 = from.left + from.width
      const y1 = from.top + from.height / 2
      const x2 = to.left + to.width
      const y2 = to.top + to.height / 2
      const bulge = width - 6
      return `M ${x1 + 1} ${y1} C ${bulge} ${y1} ${bulge} ${y2} ${x2 + 9} ${y2}`
    }

    /**
     * @param {any} to
     * @returns {string}
     */
    function arrowPath(to) {
      const tipY = to.top - 1
      return `M ${to.cx - 3.5} ${tipY - 7} L ${to.cx + 3.5} ${tipY - 7} L ${to.cx} ${tipY} Z`
    }

    /**
     * @param {any} to
     * @returns {string}
     */
    function backArrowPath(to) {
      const x = to.left + to.width
      const y = to.top + to.height / 2
      return `M ${x + 9} ${y - 3.5} L ${x + 9} ${y + 3.5} L ${x} ${y} Z`
    }

    /**
     * Session-level board: how many runs settled, how they ended, where the
     * time goes, and the most recent results.
     * @param {any} stats
     * @returns {any}
     */
    function renderStats(stats) {
      if (!stats || !(stats.runs > 0)) return null
      const done = stats.runs > 0 ? Math.round((stats.completed / stats.runs) * 100) : 0
      const slowest = stats.nodes.reduce((value, node) => Math.max(value, node.avgMs), 1)
      const kpi = (value, label, key) => h('div', { className: 'dsh-wf-kpi', key },
        h('span', { className: 'dsh-wf-kpi-value' }, value),
        h('span', { className: 'dsh-wf-kpi-label' }, label),
      )
      return h('div', { className: 'dsh-wf-stats' },
        h('div', { className: 'dsh-wf-stats-title' }, t('stats.title')),
        h('div', { className: 'dsh-wf-kpis' },
          kpi(String(stats.runs), t('stats.runs'), 'runs'),
          kpi(`${done}%`, t('stats.completed'), 'done'),
          kpi(stats.avgDurationMs != null ? formatDuration(stats.avgDurationMs) : '—', t('stats.avg'), 'avg'),
          kpi(String(stats.rejected + stats.failed), t('stats.problem'), 'bad'),
        ),
        stats.nodes.length > 0
          ? h('div', { className: 'dsh-wf-bars' },
              ...stats.nodes.slice(0, 5).map(node => h('div', { className: 'dsh-wf-bar-row', key: `bar:${node.id}` },
                h('span', { className: 'dsh-wf-bar-name', title: node.title }, node.title),
                h('span', { className: 'dsh-wf-bar-track' },
                  h('span', { className: 'dsh-wf-bar-value', style: { width: `${Math.max(4, Math.round((node.avgMs / slowest) * 100))}%` } }),
                ),
                h('span', { className: 'dsh-wf-bar-dur' }, formatDuration(node.avgMs)),
              )),
            )
          : null,
        stats.recent.length > 0
          ? h('div', { className: 'dsh-wf-runs' },
              ...stats.recent.map((entry, index) => h('div', { className: 'dsh-wf-run-row', key: `run:${entry.runId}:${index}` },
                h('span', { className: `dsh-wf-gnode-dot dsh-wf-gnode-dot-${entry.status === 'completed' ? 'ok' : entry.status === 'failed' ? 'failed' : 'running'}` }),
                h('span', { className: 'dsh-wf-run-status' }, `${statusLabel(entry.status)} · ${entry.workflowId ?? ''}`),
                h('span', { className: 'dsh-wf-run-dur' }, entry.durationMs != null ? formatDuration(entry.durationMs) : ''),
              )),
            )
          : null,
      )
    }

    /**
     * @param {any} node
     * @param {any[]} edges
     * @param {any} ui
     * @returns {any}
     */
    function renderDetail(node, edges, ui, extra = {}) {
      const entries = (edges ?? [])
        .filter(edge => edge.to === node.id && typeof edge.label === 'string' && edge.label !== '')
        .map(edge => edge.label)
      const rows = [[t('detail.status'), `${nodeLabel(node.type)} · ${nodeLabel(node.status)}`]]
      if (node.phase) rows.push([t('detail.phase'), phaseLabel(node.phase)])
      if (node.startedAt != null) rows.push([t('detail.started'), formatClock(node.startedAt)])
      if (node.durationMs != null) rows.push([t('detail.duration'), formatDuration(node.durationMs)])
      if (entries.length > 0) rows.push([t('detail.entry'), entries.join(' / ')])
      if (node.decision) rows.push([t('detail.decision'), node.decision.label])
      if (node.visits > 1) rows.push([t('detail.visits'), String(node.visits)])
      return h('div', {
        className: `dsh-wf-detail${extra.className ? ` ${extra.className}` : ''}`,
        style: extra.style,
        ref: extra.ref,
        onClick: event => { event.stopPropagation() },
      },
        h('div', { className: 'dsh-wf-detail-head' },
          h('span', { className: 'dsh-wf-detail-title' }, node.title),
          h('button', {
            className: 'dsh-wf-detail-close',
            type: 'button',
            'aria-label': t('detail.close'),
            onClick: () => { if (ui.onSelect) ui.onSelect(null) },
          }, '×'),
        ),
        ...rows.map(([key, value]) => h('div', { className: 'dsh-wf-detail-row', key },
          h('span', { className: 'dsh-wf-detail-key' }, key),
          h('span', { className: 'dsh-wf-detail-value', title: String(value) }, String(value)),
        )),
        node.output && typeof node.output.text === 'string'
          ? h('div', { className: 'dsh-wf-detail-section' },
              h('div', { className: 'dsh-wf-detail-key' },
                node.output.truncated ? `${t('detail.output')} · ${t('detail.truncated')}` : t('detail.output')),
              h('div', { className: 'dsh-wf-detail-output' }, node.output.text),
            )
          : null,
        node.instructions ? h('div', { className: 'dsh-wf-detail-instructions' }, node.instructions) : null,
      )
    }

    /**
     * @param {any} view
     * @param {any} [ui]
     * @returns {any}
     */
    function renderPanel(view, ui) {
      const state = ui || {}
      if (!view || view.status === 'idle' || !Array.isArray(view.nodes) || view.nodes.length === 0) {
        return h('div', { className: 'dsh-wf-empty' },
          h('style', null, CSS),
          h('div', { className: 'dsh-wf-empty-title' }, t('panel.empty.title')),
          h('div', { className: 'dsh-wf-empty-body' }, t('panel.empty.body')),
        )
      }
      const workflow = view.workflow || {}
      const total = view.progress?.total ?? view.nodes.length
      const done = view.progress?.done ?? 0
      const pct = total > 0 ? Math.min(100, Math.round((done / total) * 100)) : 0
      const graph = view.graph && Array.isArray(view.graph.rows) && view.graph.rows.length > 0
        ? view.graph
        : {
            rows: view.nodes.map((node, index) => ({ id: node.id, rank: index, order: 0 })),
            ranks: view.nodes.length,
            columns: 1,
            edges: [],
          }
      const byId = new Map(view.nodes.map(node => [node.id, node]))
      const rowIndex = new Map(graph.rows.map((row, index) => [row.id, index]))
      const hasBack = (graph.edges ?? []).some(edge => edge.back === true)
      const pad = hasBack ? 16 : 0
      const width = designWidthOf(graph) + pad
      const { box, height } = geometryOf(graph, width - pad)
      const active = view.status === 'running' || view.status === 'waiting-gate'
      const currentNode = active ? view.currentNode?.id ?? null : null
      const hover = typeof state.hover === 'string' ? state.hover : null
      const selectedId = typeof state.selected === 'string' ? state.selected : null
      const outDegree = new Map()
      for (const edge of graph.edges ?? []) outDegree.set(edge.from, (outDegree.get(edge.from) ?? 0) + 1)
      const forks = [...outDegree.values()].filter(count => count > 1).length
      let neighbours = null
      if (hover !== null) {
        neighbours = new Set([hover])
        for (const edge of graph.edges ?? []) {
          if (edge.from === hover) neighbours.add(edge.to)
          if (edge.to === hover) neighbours.add(edge.from)
        }
      }

      const paths = []
      const arrows = []
      const labels = []
      for (const edge of graph.edges ?? []) {
        const from = box.get(edge.from)
        const to = box.get(edge.to)
        if (!from || !to) continue
        const taken = edge.taken === true
        const muted = neighbours !== null && edge.from !== hover && edge.to !== hover
        const edgeClass = `dsh-wf-edge${taken ? ' is-taken' : ''}${muted ? ' is-muted' : ''}`
        const arrowClass = `dsh-wf-arrow${taken ? ' is-taken' : ''}${muted ? ' is-muted' : ''}`
        const pathData = edge.back ? backEdgePath(from, to, width) : edgePath(from, to)
        paths.push(h('path', {
          key: `edge:${edge.id}`,
          d: pathData,
          className: edgeClass,
          vectorEffect: 'non-scaling-stroke',
        }))
        if (taken && !muted) {
          paths.push(h('path', {
            key: `flow:${edge.id}`,
            d: pathData,
            className: 'dsh-wf-flow',
            vectorEffect: 'non-scaling-stroke',
          }))
        }
        arrows.push(h('path', {
          key: `arrow:${edge.id}`,
          d: edge.back ? backArrowPath(to) : arrowPath(to),
          className: arrowClass,
        }))
        if (typeof edge.label === 'string' && edge.label !== '') {
          labels.push(h('span', {
            key: `label:${edge.id}`,
            className: `dsh-wf-edge-label${taken ? ' is-taken' : ''}${muted ? ' is-muted' : ''}`,
            title: edge.label,
            style: {
              left: `${(to.cx / width) * 100}%`,
              top: `${to.top - 24}px`,
            },
          }, edge.label))
        }
      }

      const boxes = graph.rows.map(row => {
        const node = byId.get(row.id)
        const spot = box.get(row.id)
        if (!node || !spot) return null
        const current = node.id === currentNode
        const muted = neighbours !== null && !neighbours.has(node.id)
        const away = state.matchIds instanceof Set && !state.matchIds.has(node.id)
        const className = [
          'dsh-wf-gnode',
          `is-${node.status}`,
          `is-${node.type}`,
          current ? 'is-current' : '',
          muted ? 'is-muted' : '',
          away ? 'is-away' : '',
          node.id === state.activeId ? 'is-match' : '',
          node.id === selectedId ? 'is-selected' : '',
        ].filter(Boolean).join(' ')
        const meta = `${nodeLabel(node.status)}${node.durationMs != null ? ` · ${formatDuration(node.durationMs)}` : ''}`
        return h('div', {
          key: `node:${node.id}`,
          className,
          ref: node.id === state.scrollTargetId && state.currentRef ? state.currentRef : undefined,
          style: {
            left: `${(spot.left / width) * 100}%`,
            width: `${(spot.width / width) * 100}%`,
            top: `${spot.top}px`,
            height: `${spot.height}px`,
          },
          title: `${node.title} · ${phaseLabel(node.phase)}`,
          onMouseEnter: () => { if (state.onHover) state.onHover(node.id) },
          onMouseLeave: () => { if (state.onHover) state.onHover(null) },
          role: 'button',
          tabIndex: 0,
          'aria-pressed': node.id === selectedId,
          onClick: event => {
            event.stopPropagation()
            if (state.onSelect) state.onSelect(node.id === selectedId ? null : node.id)
          },
          onKeyDown: event => {
            if (event.key !== 'Enter' && event.key !== ' ') return
            event.preventDefault()
            if (state.onSelect) state.onSelect(node.id === selectedId ? null : node.id)
          },
        },
          h('div', { className: 'dsh-wf-gnode-top' },
            h('span', { className: `dsh-wf-gnode-kind is-${node.type}` }, nodeLabel(node.type)),
            h('span', {
              className: 'dsh-wf-gnode-title',
              style: { WebkitLineClamp: spot.width < 108 ? 1 : 2 },
            }, node.title),
            node.decision ? h('span', { className: 'dsh-wf-gnode-decision' }, node.decision.label) : null,
          ),
          h('div', { className: 'dsh-wf-gnode-meta' },
            h('span', { className: `dsh-wf-gnode-dot dsh-wf-gnode-dot-${node.status}` }),
            h('span', { className: 'dsh-wf-gnode-meta-text' }, meta),
          ),
        )
      }).filter(Boolean)

      const selected = selectedId ? byId.get(selectedId) : null

      return h('div', { className: 'dsh-wf-panel' },
        h('style', null, CSS),
        h('div', { className: 'dsh-wf-head' },
          h('div', { className: 'dsh-wf-head-main' },
            h('div', { className: 'dsh-wf-title' }, workflow.title || workflow.id || t('tab.title')),
            h('div', { className: 'dsh-wf-sub' }, `${workflow.id || ''} v${workflow.version ?? ''} · ${runShort(view)}`),
          ),
          h('span', { className: `dsh-wf-badge dsh-wf-badge-${view.status}` }, statusLabel(view.status)),
        ),
        h('div', { className: 'dsh-wf-progress' },
          h('div', { className: 'dsh-wf-progress-line' },
            h('span', null, t('panel.progress')),
            h('span', null, forks > 0 ? `${done}/${total} · ${forks} ${t('graph.forks')}` : `${done}/${total}`),
          ),
          h('div', { className: 'dsh-wf-bar' },
            h('div', { className: 'dsh-wf-bar-fill', style: { width: `${pct}%` } }),
          ),
        ),
        view.error ? h('div', { className: 'dsh-wf-error' }, view.error) : null,
        view.pendingGate
          ? h('div', { className: 'dsh-wf-gate' },
              h('div', { className: 'dsh-wf-gate-title' }, t('gate.title')),
              h('div', { className: 'dsh-wf-gate-q' }, view.pendingGate.question),
              h('div', { className: 'dsh-wf-gate-opts' }, (view.pendingGate.options || []).map(option => option.label).join(' · ')),
              h('div', { className: 'dsh-wf-gate-hint' }, t('gate.hint')),
            )
          : null,
        h('div', { className: 'dsh-wf-phase' },
          h('div', { className: 'dsh-wf-flow-head' },
            h('div', { className: 'dsh-wf-phase-title' }, t('panel.graph')),
            h('div', { className: 'dsh-wf-search' },
              h('input', {
                className: 'dsh-wf-search-input',
                type: 'search',
                value: typeof state.query === 'string' ? state.query : '',
                placeholder: t('search.placeholder'),
                'aria-label': t('search.placeholder'),
                onChange: event => { if (state.onQuery) state.onQuery(event.target.value) },
                onKeyDown: event => {
                  if (event.key === 'Enter') {
                    event.preventDefault()
                    if (event.shiftKey) { if (state.onPrev) state.onPrev() } else if (state.onNext) state.onNext()
                  } else if (event.key === 'Escape' && state.onQuery) {
                    state.onQuery('')
                  }
                },
              }),
              typeof state.query === 'string' && state.query.trim() !== ''
                ? h('span', { className: 'dsh-wf-search-count' },
                    state.matchCount > 0 ? `${state.matchIndex + 1}/${state.matchCount}` : t('search.none'))
                : null,
            ),
          ),
          h('div', { className: 'dsh-wf-graph-scroll' },
            h('div', {
              className: 'dsh-wf-graph',
              style: { height: `${height}px`, width: `${width}px`, minWidth: '100%' },
              onClick: () => { if (state.onSelect) state.onSelect(null) },
            },
              h('svg', {
                className: 'dsh-wf-graph-svg',
                viewBox: `0 0 ${width} ${height}`,
                preserveAspectRatio: 'none',
                'aria-hidden': 'true',
              }, ...paths, ...arrows),
              ...labels,
              ...boxes,
            ),
          ),
          h('div', { className: 'dsh-wf-legend' },
            h('span', { className: 'dsh-wf-legend-item' },
              h('span', { className: 'dsh-wf-legend-swatch' }), t('legend.taken')),
            h('span', { className: 'dsh-wf-legend-item' },
              h('span', { className: 'dsh-wf-legend-swatch dsh-wf-legend-swatch-untaken' }), t('legend.untaken')),
          ),
          h('div', { className: 'dsh-wf-hint' }, t('graph.hint')),
        ),
        selected ? renderDetail(selected, graph.edges, state, { ref: state.detailRef }) : null,
        renderStats(view.stats),
        h('div', { className: 'dsh-wf-foot' },
          h('span', null, `${t('panel.run')} ${runShort(view)}`),
          h('span', { title: 'panel build' }, `${t('panel.definition')} ${String(workflow.definitionHash || '').slice(0, 8)} · v${PANEL_VERSION}`),
        ),
      )
    }

    /**
     * @param {{ useProjection: Function }} props
     * @returns {any}
     */
    function WorkflowPanel(props) {
      const view = props.useProjection('workflowKit', value => value)
      const hoverState = React.useState(null)
      const selectedState = React.useState(null)
      const queryState = React.useState('')
      const indexState = React.useState(0)
      const currentRef = React.useRef(null)
      const detailRef = React.useRef(null)

      const nodes = Array.isArray(view?.nodes) ? view.nodes : []
      const query = typeof queryState[0] === 'string' ? queryState[0] : ''
      const needle = query.trim().toLowerCase()
      const matches = needle === ''
        ? []
        : nodes.filter(node => [node.title, node.id, node.phase, nodeLabel(node.type)]
            .some(value => typeof value === 'string' && value.toLowerCase().includes(needle)))
      const matchIds = matches.length > 0 ? new Set(matches.map(node => node.id)) : null
      const index = matches.length > 0 ? Math.min(Number(indexState[0]) || 0, matches.length - 1) : 0
      const activeMatch = matches.length > 0 ? matches[index] : null
      const scrollTargetId = activeMatch ? activeMatch.id : view?.currentNode?.id ?? null

      React.useEffect(() => {
        const element = currentRef.current
        if (element && typeof element.scrollIntoView === 'function') {
          element.scrollIntoView({ block: 'nearest', behavior: 'smooth' })
        }
      }, [scrollTargetId])

      React.useEffect(() => {
        const element = detailRef.current
        if (!element || selectedState[0] === null || typeof element.scrollIntoView !== 'function') return
        element.scrollIntoView({ block: 'nearest', behavior: 'smooth' })
      }, [selectedState[0]])

      const advance = step => {
        if (matches.length === 0) return
        const next = (index + step + matches.length) % matches.length
        indexState[1](next)
        selectedState[1](matches[next].id)
      }

      return renderPanel(view, {
        hover: hoverState[0],
        selected: selectedState[0],
        currentRef,
        detailRef,
        scrollTargetId,
        query,
        matchIds,
        activeId: activeMatch ? activeMatch.id : null,
        matchCount: matches.length,
        matchIndex: index,
        onHover: value => { hoverState[1](value) },
        onSelect: value => { selectedState[1](value) },
        onQuery: value => { queryState[1](value); indexState[1](0) },
        onNext: () => advance(1),
        onPrev: () => advance(-1),
      })
    }

    /**
     * @param {{ useProjection: Function, openPanel: Function }} props
     * @returns {any}
     */
    function WorkflowDock(props) {
      const view = props.useProjection('workflowKit', value => value)
      if (!view || view.status === 'idle' || !Array.isArray(view.nodes) || view.nodes.length === 0) return null
      const current = view.currentNode?.title ?? ''
      const total = view.progress?.total ?? view.nodes.length
      const done = view.progress?.done ?? 0
      const label = `${view.workflow?.title || t('tab.title')} · ${statusLabel(view.status)} · ${done}/${total}`
      return h('div', { className: 'dsh-wf-dock', 'aria-label': label },
        h('style', null, CSS),
        h('span', { className: `dsh-wf-dock-dot dsh-wf-dock-dot-${view.status}` }),
        h('span', { className: 'dsh-wf-dock-title' }, view.workflow?.title || t('tab.title')),
        current ? h('span', { className: 'dsh-wf-dock-node' }, `· ${current}`) : null,
        h('span', { className: 'dsh-wf-dock-spacer' }),
        h('span', { className: 'dsh-wf-dock-status' }, statusLabel(view.status)),
        h('span', { className: 'dsh-wf-dock-count' }, `${done}/${total}`),
        view.status === 'waiting-gate'
          ? h('span', { className: 'dsh-wf-dock-actions' },
              h('span', { className: 'dsh-wf-dock-hint' }, t('gate.dockHint')),
              h('button', { className: 'dsh-wf-dock-button dsh-wf-dock-details', type: 'button', onClick: props.openPanel }, t('tool.details')),
            )
          : h('button', { className: 'dsh-wf-dock-button', type: 'button', onClick: props.openPanel }, t('tool.open')),
      )
    }

    /**
     * Flatten one result's text blocks for the compact card.
     * @param {any} content
     * @returns {string}
     */
    function contentText(content) {
      if (!Array.isArray(content)) return ''
      return content
        .filter(block => block && block.type === 'text' && typeof block.text === 'string')
        .map(block => block.text)
        .join('\n')
    }

    /**
     * @param {{ phase: string, block: any, openPanel: Function }} props
     * @returns {any}
     */
    function WorkflowToolCard(props) {
      const { phase, block, openPanel } = props
      const meta = phase === 'result' ? block?.meta?.dshWorkflow : undefined
      const isError = phase === 'result' && block?.isError === true
      const kind = meta?.kind
      const title = kind === 'start'
        ? `${t('tool.start')} · ${meta.nodeTitle || ''}`
        : kind === 'complete'
          ? `${t('tool.complete')} · ${meta.nodeTitle || ''}`
          : kind === 'gate'
            ? `${t('tool.gate')} · ${meta.nodeTitle || ''}`
            : kind === 'status'
              ? t('tool.status')
              : t('tab.title')
      const sub = meta
        ? [
            meta.optionLabel ? `${meta.optionLabel}` : '',
            meta.nextTitle ? `→ ${meta.nextTitle}` : '',
            meta.runStatus ? statusLabel(meta.runStatus) : '',
          ].filter(Boolean).join(' · ')
        : ''
      const body = phase === 'result' ? contentText(block?.content).slice(0, 240) : ''
      const kindClass = kind === 'start' ? ' is-start' : kind === 'complete' ? ' is-complete' : kind === 'gate' ? ' is-gate' : ''
      return h('div', { className: `dsh-wf-tool${kindClass}` },
        h('style', null, CSS),
        h('div', { className: 'dsh-wf-tool-head' },
          h('span', { className: 'dsh-wf-tool-title' }, title),
          sub ? h('span', { className: 'dsh-wf-tool-sub' }, sub) : null,
        ),
        body
          ? h('div', { className: `dsh-wf-tool-body${isError ? ' dsh-wf-tool-error' : ''}` }, body)
          : null,
        openPanel
          ? h('button', { className: 'dsh-wf-tool-button', type: 'button', onClick: openPanel }, t('tool.open'))
          : null,
      )
    }

    return {
      inject: ['slots', 'locale', 'sidebarRightTabs', 'sidebarRight'],
      apply(ctx) {
        ctx.effect(() => {
          const en = ctx.locale.register(NS, 'en', EN)
          const zh = ctx.locale.register(NS, 'zh', ZH)
          return () => {
            en()
            zh()
          }
        }, 'workflow-kit: dictionaries')

        t = ctx.locale.bind(NS)

        const openPanel = () => {
          try {
            ctx.sidebarRight.openTab(KIND)
          } catch (error) {
            console.error('workflow-kit: cannot open panel', error)
          }
        }

        ctx.effect(() => ctx.sidebarRightTabs.register({
          id: PKG,
          kind: KIND,
          title: () => t('tab.title'),
          guide: [{
            id: KIND,
            title: t('guide.title'),
            description: t('guide.description'),
          }],
        }), 'workflow-kit: tab type')

        ctx.effect(() => ctx.slots.inject('sidebar.right.pane.tab', () => ctx.slots.register({
          name: 'sidebar.right.pane.tab',
          key: PKG,
        }, WorkflowPanel)), 'workflow-kit: panel body')

        ctx.effect(() => ctx.slots.inject('conversation.input.dock', () => ctx.slots.register({
          name: 'conversation.input.dock',
          id: 'workflow-status',
          order: 5,
        }, props => h(WorkflowDock, { ...props, openPanel }))), 'workflow-kit: dock')

        for (const name of ['workflow_start', 'workflow_complete', 'workflow_gate', 'workflow_status']) {
          ctx.effect(() => ctx.slots.inject('tool.call.toolview', () => ctx.slots.register({
            name: 'tool.call.toolview',
            key: name,
          }, props => h(WorkflowToolCard, { ...props, openPanel }))), `workflow-kit: ${name} view`)
        }
      },
    }
  },
})
