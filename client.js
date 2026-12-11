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
      'detail.reruns': 'Reruns',
      'detail.rerunHint': 'Ask to re-run from this node',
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
      'detail.reruns': '重跑次数',
      'detail.rerunHint': '可在对话中要求从此节点重跑',
      'detail.instructions': '节点说明',
      'detail.started': '开始',
      'detail.duration': '耗时',
      'detail.output': '输出',
      'detail.truncated': '已截断',
      'detail.close': '关闭',
    }

    const CSS = `
.dsh-wf-panel,.dsh-wf-empty,.dsh-wf-dock,.dsh-wf-tool{
  --dsh-wf-accent:#4a78f5;
  --dsh-wf-ink:var(--dsw-alias-label-primary);
  --dsh-wf-ink-2:var(--dsw-alias-label-secondary);
  --dsh-wf-ink-3:rgba(16,24,40,.46);
  --dsh-wf-surface:var(--dsw-alias-bg-base);
  --dsh-wf-surface-2:var(--dsw-alias-bg-layer-1);
  --dsh-wf-surface-3:var(--dsw-alias-bg-layer-2);
  --dsh-wf-ok:var(--dsw-alias-state-success-primary);
  --dsh-wf-warn:var(--dsw-alias-state-warn-primary);
  --dsh-wf-bad:var(--dsw-alias-state-error-primary);
  --dsh-wf-idle:var(--dsw-alias-state-idle-primary);
  --dsh-wf-hair:rgba(16,24,40,.10);
  --dsh-wf-hair-2:rgba(16,24,40,.18);
  --dsh-wf-tint:rgba(16,24,40,.04);
  --dsh-wf-accent-soft:rgba(74,120,245,.12);
  --dsh-wf-accent-line:rgba(74,120,245,.38);
  --dsh-wf-ok-soft:rgba(22,163,74,.12);
  --dsh-wf-ok-line:rgba(22,163,74,.32);
  --dsh-wf-warn-soft:rgba(217,119,6,.12);
  --dsh-wf-warn-line:rgba(217,119,6,.34);
  --dsh-wf-bad-soft:rgba(220,38,38,.12);
  --dsh-wf-bad-line:rgba(220,38,38,.32);
  --dsh-wf-shadow-1:0 1px 1px rgba(16,24,40,.05),0 3px 8px -4px rgba(16,24,40,.14);
  --dsh-wf-shadow-2:0 2px 4px rgba(16,24,40,.06),0 14px 30px -16px rgba(16,24,40,.26);
  --dsh-wf-ease:cubic-bezier(.2,.8,.2,1);
  --dsh-wf-r-s:6px;--dsh-wf-r-m:10px;--dsh-wf-r-l:14px;
}
@supports (color:color-mix(in srgb,red 10%,white)){
  .dsh-wf-panel,.dsh-wf-empty,.dsh-wf-dock,.dsh-wf-tool{
    --dsh-wf-ink-3:color-mix(in srgb,var(--dsh-wf-ink) 46%,transparent);
    --dsh-wf-hair:color-mix(in srgb,var(--dsh-wf-ink) 11%,transparent);
    --dsh-wf-hair-2:color-mix(in srgb,var(--dsh-wf-ink) 19%,transparent);
    --dsh-wf-tint:color-mix(in srgb,var(--dsh-wf-ink) 4%,transparent);
    --dsh-wf-accent-soft:color-mix(in srgb,var(--dsh-wf-accent) 12%,transparent);
    --dsh-wf-accent-line:color-mix(in srgb,var(--dsh-wf-accent) 38%,transparent);
    --dsh-wf-ok-soft:color-mix(in srgb,var(--dsh-wf-ok) 12%,transparent);
    --dsh-wf-ok-line:color-mix(in srgb,var(--dsh-wf-ok) 32%,transparent);
    --dsh-wf-warn-soft:color-mix(in srgb,var(--dsh-wf-warn) 12%,transparent);
    --dsh-wf-warn-line:color-mix(in srgb,var(--dsh-wf-warn) 34%,transparent);
    --dsh-wf-bad-soft:color-mix(in srgb,var(--dsh-wf-bad) 12%,transparent);
    --dsh-wf-bad-line:color-mix(in srgb,var(--dsh-wf-bad) 32%,transparent);
    --dsh-wf-shadow-1:0 1px 1px color-mix(in srgb,var(--dsh-wf-ink) 5%,transparent),0 3px 8px -4px color-mix(in srgb,var(--dsh-wf-ink) 15%,transparent);
    --dsh-wf-shadow-2:0 2px 4px color-mix(in srgb,var(--dsh-wf-ink) 6%,transparent),0 14px 30px -16px color-mix(in srgb,var(--dsh-wf-ink) 28%,transparent);
  }
}
.dsh-wf-panel{height:100%;box-sizing:border-box;overflow:auto;padding:14px 14px 24px;background:var(--dsh-wf-surface);color:var(--dsh-wf-ink);font-family:inherit;font-size:12.5px;line-height:1.5;-webkit-font-smoothing:antialiased}
.dsh-wf-panel *,.dsh-wf-dock *,.dsh-wf-tool *,.dsh-wf-empty *{box-sizing:border-box}
.dsh-wf-panel button,.dsh-wf-dock button,.dsh-wf-tool button{font-family:inherit}

/* header */
.dsh-wf-head{display:flex;align-items:flex-start;justify-content:space-between;gap:12px}
.dsh-wf-head-main{min-width:0}
.dsh-wf-title{font-size:15px;font-weight:600;letter-spacing:-.01em;line-height:1.3;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.dsh-wf-sub{margin-top:3px;color:var(--dsh-wf-ink-3);font-size:11px;font-variant-numeric:tabular-nums;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.dsh-wf-badge{flex:none;display:inline-flex;align-items:center;gap:5px;height:22px;padding:0 9px 0 8px;border-radius:999px;border:1px solid var(--dsh-wf-hair);background:var(--dsh-wf-tint);color:var(--dsh-wf-ink-2);font-size:11px;font-weight:500;white-space:nowrap}
.dsh-wf-badge::before{content:'';width:5px;height:5px;border-radius:50%;background:currentColor}
.dsh-wf-badge-running{color:var(--dsh-wf-accent);border-color:var(--dsh-wf-accent-line);background:var(--dsh-wf-accent-soft)}
.dsh-wf-badge-waiting-gate{color:var(--dsh-wf-warn);border-color:var(--dsh-wf-warn-line);background:var(--dsh-wf-warn-soft)}
.dsh-wf-badge-completed{color:var(--dsh-wf-ok);border-color:var(--dsh-wf-ok-line);background:var(--dsh-wf-ok-soft)}
.dsh-wf-badge-rejected,.dsh-wf-badge-failed{color:var(--dsh-wf-bad);border-color:var(--dsh-wf-bad-line);background:var(--dsh-wf-bad-soft)}

/* progress */
.dsh-wf-progress{margin-top:14px}
.dsh-wf-progress-line{display:flex;justify-content:space-between;align-items:baseline;gap:8px;color:var(--dsh-wf-ink-3);font-size:11px}
.dsh-wf-progress-line span:last-child{color:var(--dsh-wf-ink-2);font-variant-numeric:tabular-nums}
.dsh-wf-bar{height:3px;border-radius:999px;background:var(--dsh-wf-hair);margin-top:7px;overflow:hidden}
.dsh-wf-bar-fill{height:100%;border-radius:999px;background:var(--dsh-wf-accent);transition:width .45s var(--dsh-wf-ease)}

/* section heads */
.dsh-wf-phase{margin-top:20px}
.dsh-wf-phase-title{display:flex;align-items:center;gap:8px;font-size:10.5px;font-weight:600;letter-spacing:.08em;text-transform:uppercase;color:var(--dsh-wf-ink-3)}
.dsh-wf-phase-title::after{content:'';flex:1;height:1px;background:var(--dsh-wf-hair)}
.dsh-wf-flow-head{display:flex;align-items:center;justify-content:space-between;gap:10px}
.dsh-wf-flow-head .dsh-wf-phase-title{flex:1;min-width:0}

/* search */
.dsh-wf-search{position:relative;display:flex;align-items:center;gap:6px;flex:none}
.dsh-wf-search::before{content:'';position:absolute;left:8px;width:11px;height:11px;color:var(--dsh-wf-ink-3);background:currentColor;-webkit-mask:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 16 16'%3E%3Cpath d='M7.2 1.8a5.4 5.4 0 1 0 3.3 9.66l3.02 3.02a.75.75 0 0 0 1.06-1.06l-3.02-3.02A5.4 5.4 0 0 0 7.2 1.8Zm0 1.5a3.9 3.9 0 1 1 0 7.8 3.9 3.9 0 0 1 0-7.8Z'/%3E%3C/svg%3E") center/contain no-repeat;mask:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 16 16'%3E%3Cpath d='M7.2 1.8a5.4 5.4 0 1 0 3.3 9.66l3.02 3.02a.75.75 0 0 0 1.06-1.06l-3.02-3.02A5.4 5.4 0 0 0 7.2 1.8Zm0 1.5a3.9 3.9 0 1 1 0 7.8 3.9 3.9 0 0 1 0-7.8Z'/%3E%3C/svg%3E") center/contain no-repeat;pointer-events:none}
.dsh-wf-search-input{-webkit-appearance:none;appearance:none;width:136px;height:24px;padding:0 8px 0 24px;border:1px solid var(--dsh-wf-hair);border-radius:7px;background:var(--dsh-wf-surface-2);color:var(--dsh-wf-ink);font-family:inherit;font-size:11.5px;line-height:1;outline:none;transition:border-color .16s var(--dsh-wf-ease),box-shadow .16s var(--dsh-wf-ease),background .16s var(--dsh-wf-ease)}
.dsh-wf-search-input::placeholder{color:var(--dsh-wf-ink-3)}
.dsh-wf-search-input:focus{background:var(--dsh-wf-surface);border-color:var(--dsh-wf-accent);box-shadow:0 0 0 3px var(--dsh-wf-accent-soft)}
.dsh-wf-search-input::-webkit-search-cancel-button{-webkit-appearance:none;appearance:none}
.dsh-wf-search-count{font-size:10.5px;color:var(--dsh-wf-ink-3);font-variant-numeric:tabular-nums;white-space:nowrap}

/* graph canvas */
.dsh-wf-graph-scroll{margin-top:10px;padding:2px 2px 6px;overflow-x:auto;overflow-y:hidden;scrollbar-width:thin}
.dsh-wf-graph{position:relative;box-sizing:border-box}
.dsh-wf-graph-svg{position:absolute;inset:0;width:100%;height:100%;overflow:visible;pointer-events:none}
.dsh-wf-edge{fill:none;stroke:var(--dsh-wf-hair-2);stroke-width:1.25;stroke-dasharray:2 4;stroke-linecap:round;transition:opacity .2s var(--dsh-wf-ease),stroke .2s var(--dsh-wf-ease)}
.dsh-wf-edge.is-taken{stroke:var(--dsh-wf-accent);stroke-width:1.6;stroke-dasharray:none}
.dsh-wf-edge.is-muted{opacity:.14}
.dsh-wf-arrow{fill:var(--dsh-wf-hair-2);transition:opacity .2s var(--dsh-wf-ease),fill .2s var(--dsh-wf-ease)}
.dsh-wf-arrow.is-taken{fill:var(--dsh-wf-accent)}
.dsh-wf-arrow.is-muted{opacity:.14}
.dsh-wf-flow{fill:none;stroke:#ffffff;stroke-width:1.6;stroke-linecap:round;stroke-dasharray:5 40;opacity:.4;animation:dsh-wf-flow 3.2s linear infinite;pointer-events:none}
@keyframes dsh-wf-flow{to{stroke-dashoffset:-36}}
.dsh-wf-edge-label{position:absolute;transform:translate(-50%,-50%);max-width:118px;height:17px;line-height:17px;padding:0 6px;border-radius:5px;border:1px solid var(--dsh-wf-hair);background:var(--dsh-wf-surface);color:var(--dsh-wf-ink-3);font-size:10px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;pointer-events:none;z-index:2;transition:opacity .2s var(--dsh-wf-ease),border-color .2s var(--dsh-wf-ease),color .2s var(--dsh-wf-ease)}
.dsh-wf-edge-label.is-taken{border-color:var(--dsh-wf-accent-line);background:var(--dsh-wf-accent-soft);color:var(--dsh-wf-accent)}
.dsh-wf-edge-label.is-muted{opacity:.2}

/* node card */
.dsh-wf-gnode{position:absolute;box-sizing:border-box;display:flex;flex-direction:column;justify-content:center;gap:4px;padding:6px 9px 6px 13px;border:1px solid var(--dsh-wf-hair-2);border-radius:var(--dsh-wf-r-m);background:var(--dsh-wf-surface);color:var(--dsh-wf-ink);overflow:hidden;z-index:1;cursor:pointer;box-shadow:var(--dsh-wf-shadow-1);transition:transform .18s var(--dsh-wf-ease),border-color .18s var(--dsh-wf-ease),box-shadow .18s var(--dsh-wf-ease),opacity .18s var(--dsh-wf-ease)}
.dsh-wf-gnode::after{content:'';position:absolute;left:0;top:8px;bottom:8px;width:2px;border-radius:2px;background:var(--dsh-wf-hair-2);opacity:.7}
.dsh-wf-gnode.is-ok::after{background:var(--dsh-wf-ok);opacity:1}
.dsh-wf-gnode.is-running::after{background:var(--dsh-wf-accent);opacity:1}
.dsh-wf-gnode.is-waiting::after{background:var(--dsh-wf-warn);opacity:1}
.dsh-wf-gnode.is-failed::after{background:var(--dsh-wf-bad);opacity:1}
.dsh-wf-gnode.is-pending::after,.dsh-wf-gnode.is-skipped::after,.dsh-wf-gnode.is-end::after{content:none}
.dsh-wf-gnode.is-gate{border-radius:12px}
.dsh-wf-gnode.is-end{border-radius:999px}
.dsh-wf-gnode:hover{transform:translateY(-1px);box-shadow:var(--dsh-wf-shadow-2)}
.dsh-wf-gnode:focus-visible{outline:2px solid var(--dsh-wf-accent);outline-offset:2px}
.dsh-wf-gnode.is-current{border-color:var(--dsh-wf-accent);box-shadow:0 0 0 1px var(--dsh-wf-accent),var(--dsh-wf-shadow-2)}
.dsh-wf-gnode.is-match{outline:1.5px solid var(--dsh-wf-warn);outline-offset:2px}
.dsh-wf-gnode.is-selected{outline:2px solid var(--dsh-wf-accent);outline-offset:2px}
.dsh-wf-gnode.is-pending,.dsh-wf-gnode.is-skipped{border-color:var(--dsh-wf-hair);box-shadow:none}
.dsh-wf-gnode.is-pending .dsh-wf-gnode-top,.dsh-wf-gnode.is-pending .dsh-wf-gnode-meta{opacity:.6}
.dsh-wf-gnode.is-skipped{opacity:.62}
.dsh-wf-gnode.is-muted{opacity:.24}
.dsh-wf-gnode.is-away{opacity:.2}
.dsh-wf-gnode.is-narrow{padding:6px 8px 6px 11px}
.dsh-wf-gnode.is-narrow .dsh-wf-gnode-kind{display:none}
.dsh-wf-gnode-top{display:flex;align-items:center;gap:6px;min-width:0}
.dsh-wf-gnode-kind{flex:none;margin-left:auto;height:15px;line-height:15px;padding:0 5px;border-radius:4px;font-size:10px;font-weight:500;background:var(--dsh-wf-tint);color:var(--dsh-wf-ink-3)}
.dsh-wf-gnode-kind.is-gate{background:var(--dsh-wf-warn-soft);color:var(--dsh-wf-warn)}
.dsh-wf-gnode-kind.is-end{background:var(--dsh-wf-ok-soft);color:var(--dsh-wf-ok)}
.dsh-wf-gnode-title{flex:1;min-width:0;font-size:12px;font-weight:600;line-height:1.3;letter-spacing:-.01em;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden;word-break:break-word}
.dsh-wf-gnode-decision{flex:none;max-width:76px;height:15px;line-height:15px;padding:0 6px;border-radius:999px;background:var(--dsh-wf-surface-3);color:var(--dsh-wf-ink-2);font-size:10px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.dsh-wf-gnode-meta{display:flex;align-items:center;gap:5px;font-size:10.5px;color:var(--dsh-wf-ink-3);white-space:nowrap;min-width:0}
.dsh-wf-gnode-meta-text{flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;font-variant-numeric:tabular-nums}
.dsh-wf-gnode-dot{flex:none;width:5px;height:5px;margin-left:4px;border-radius:50%;background:var(--dsh-wf-idle)}
.dsh-wf-gnode-dot-running{background:var(--dsh-wf-accent)}
.dsh-wf-gnode-dot-waiting{background:var(--dsh-wf-warn)}
.dsh-wf-gnode-dot-ok{background:var(--dsh-wf-ok)}
.dsh-wf-gnode-dot-failed{background:var(--dsh-wf-bad)}
.dsh-wf-gnode.is-running .dsh-wf-gnode-dot,.dsh-wf-gnode.is-waiting .dsh-wf-gnode-dot{animation:dsh-wf-blink 1.2s ease-in-out infinite}
.dsh-wf-gnode.is-running .dsh-wf-gnode-dot{box-shadow:0 0 0 2px var(--dsh-wf-surface),0 0 0 3.5px var(--dsh-wf-accent)}
.dsh-wf-gnode.is-waiting .dsh-wf-gnode-dot{box-shadow:0 0 0 2px var(--dsh-wf-surface),0 0 0 3.5px var(--dsh-wf-warn)}
@keyframes dsh-wf-blink{0%,100%{opacity:1}50%{opacity:.32}}

/* live node */
.dsh-wf-gnode.is-running,.dsh-wf-gnode.is-waiting{border-color:var(--dsh-wf-accent);animation:dsh-wf-live 2s var(--dsh-wf-ease) infinite}
.dsh-wf-gnode.is-running::before,.dsh-wf-gnode.is-waiting::before{content:'';position:absolute;inset:0;border-radius:inherit;pointer-events:none;transform:translateX(-130%);animation:dsh-wf-sheen 2.8s ease-in-out infinite}
.dsh-wf-gnode.is-running::before{background:linear-gradient(105deg,transparent 34%,var(--dsh-wf-accent) 50%,transparent 66%);opacity:.24}
.dsh-wf-gnode.is-waiting{border-color:var(--dsh-wf-warn);animation:dsh-wf-live-warn 2.4s ease-in-out infinite}
.dsh-wf-gnode.is-waiting::before{background:linear-gradient(105deg,transparent 34%,var(--dsh-wf-warn) 50%,transparent 66%);opacity:.2;animation-duration:3.4s}
@keyframes dsh-wf-sheen{0%{transform:translateX(-130%)}100%{transform:translateX(130%)}}
@keyframes dsh-wf-live{0%,100%{box-shadow:0 0 0 1px var(--dsh-wf-accent),0 0 0 0 var(--dsh-wf-accent-soft)}50%{box-shadow:0 0 0 1px var(--dsh-wf-accent),0 0 0 5px var(--dsh-wf-accent-soft)}}
@keyframes dsh-wf-live-warn{0%,100%{box-shadow:0 0 0 1px var(--dsh-wf-warn),0 0 0 0 var(--dsh-wf-warn-soft)}50%{box-shadow:0 0 0 1px var(--dsh-wf-warn),0 0 0 5px var(--dsh-wf-warn-soft)}}
@media (prefers-reduced-motion:reduce){
  .dsh-wf-gnode.is-running,.dsh-wf-gnode.is-waiting{animation:none}
  .dsh-wf-gnode.is-running::before,.dsh-wf-gnode.is-waiting::before{animation:none;opacity:.1;transform:none}
  .dsh-wf-gnode.is-running .dsh-wf-gnode-dot,.dsh-wf-gnode.is-waiting .dsh-wf-gnode-dot{animation:none}
  .dsh-wf-flow{animation:none;opacity:0}
  .dsh-wf-gate-title::before{animation:none}
}

/* legend */
.dsh-wf-legend{display:flex;flex-wrap:wrap;align-items:center;gap:6px 14px;margin-top:8px;color:var(--dsh-wf-ink-3);font-size:10.5px}
.dsh-wf-legend-item{display:inline-flex;align-items:center;gap:6px}
.dsh-wf-legend-swatch{width:14px;height:0;border-top:1.6px solid var(--dsh-wf-accent)}
.dsh-wf-legend-swatch-untaken{border-top:1.25px dashed var(--dsh-wf-hair-2)}
.dsh-wf-hint{margin-left:auto;font-size:10.5px;color:var(--dsh-wf-ink-3)}

/* gate banner */
.dsh-wf-gate{margin-top:14px;padding:12px 13px;border:1px solid var(--dsh-wf-warn-line);border-radius:var(--dsh-wf-r-l);background:var(--dsh-wf-warn-soft)}
.dsh-wf-gate-title{display:flex;align-items:center;gap:6px;font-size:10.5px;font-weight:600;letter-spacing:.08em;text-transform:uppercase;color:var(--dsh-wf-warn)}
.dsh-wf-gate-title::before{content:'';width:5px;height:5px;border-radius:50%;background:currentColor;animation:dsh-wf-blink 1.4s ease-in-out infinite}
.dsh-wf-gate-q{margin-top:7px;font-size:13px;font-weight:600;letter-spacing:-.01em;line-height:1.4}
.dsh-wf-gate-opts{display:flex;flex-wrap:wrap;gap:6px;margin-top:9px}
.dsh-wf-gate-opt{display:inline-flex;align-items:center;height:22px;padding:0 9px;border-radius:999px;border:1px solid var(--dsh-wf-warn-line);background:var(--dsh-wf-surface);color:var(--dsh-wf-ink);font-size:11.5px;font-weight:500}
.dsh-wf-gate-hint{margin-top:9px;color:var(--dsh-wf-ink-3);font-size:11px}

/* error */
.dsh-wf-error{margin-top:12px;padding:8px 10px;border:1px solid var(--dsh-wf-bad-line);border-radius:var(--dsh-wf-r-m);background:var(--dsh-wf-bad-soft);color:var(--dsh-wf-bad);font-size:11.5px;line-height:1.5}

/* detail card */
.dsh-wf-detail{margin-top:12px;padding:12px;border:1px solid var(--dsh-wf-hair);border-radius:var(--dsh-wf-r-l);background:var(--dsh-wf-surface);box-shadow:var(--dsh-wf-shadow-1);display:flex;flex-direction:column;gap:7px}
.dsh-wf-detail-head{display:flex;align-items:center;justify-content:space-between;gap:8px}
.dsh-wf-detail-title{font-size:13px;font-weight:600;letter-spacing:-.01em;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.dsh-wf-detail-close{flex:none;-webkit-appearance:none;appearance:none;display:inline-flex;align-items:center;justify-content:center;width:20px;height:20px;padding:0;border:none;border-radius:6px;background:transparent;color:var(--dsh-wf-ink-3);font-size:15px;line-height:1;cursor:pointer;transition:background .15s var(--dsh-wf-ease),color .15s var(--dsh-wf-ease)}
.dsh-wf-detail-close:hover{background:var(--dsh-wf-tint);color:var(--dsh-wf-ink)}
.dsh-wf-detail-row{display:grid;grid-template-columns:72px minmax(0,1fr);gap:10px;align-items:baseline;font-size:11.5px;min-width:0}
.dsh-wf-detail-key{color:var(--dsh-wf-ink-3)}
.dsh-wf-detail-value{color:var(--dsh-wf-ink);min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;font-variant-numeric:tabular-nums}
.dsh-wf-detail-section{display:flex;flex-direction:column;gap:5px;margin-top:3px;padding-top:9px;border-top:1px solid var(--dsh-wf-hair)}
.dsh-wf-detail-section .dsh-wf-detail-key{font-size:10.5px;font-weight:600;letter-spacing:.06em;text-transform:uppercase}
.dsh-wf-detail-output{font-family:ui-monospace,SFMono-Regular,"SF Mono",Menlo,Consolas,monospace;font-size:11px;line-height:1.55;padding:8px 9px;max-height:168px;overflow:auto;background:var(--dsh-wf-surface-2);border:1px solid var(--dsh-wf-hair);border-radius:8px;color:var(--dsh-wf-ink-2);white-space:pre-wrap;word-break:break-word;scrollbar-width:thin}
.dsh-wf-detail-hint{margin-top:2px;font-size:10px;color:var(--dsw-alias-label-secondary);opacity:.8}
.dsh-wf-detail-instructions{margin-top:3px;padding-top:9px;border-top:1px solid var(--dsh-wf-hair);font-size:11px;line-height:1.6;color:var(--dsh-wf-ink-3);white-space:pre-wrap;display:-webkit-box;-webkit-line-clamp:5;-webkit-box-orient:vertical;overflow:hidden}

/* session stats */
.dsh-wf-stats{margin-top:20px;padding-top:14px;border-top:1px solid var(--dsh-wf-hair)}
.dsh-wf-stats-title{font-size:10.5px;font-weight:600;letter-spacing:.08em;text-transform:uppercase;color:var(--dsh-wf-ink-3)}
.dsh-wf-kpis{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));margin:10px 0 14px;border:1px solid var(--dsh-wf-hair);border-radius:var(--dsh-wf-r-m);background:var(--dsh-wf-surface-2);overflow:hidden}
.dsh-wf-kpi{display:flex;flex-direction:column;gap:2px;padding:9px 10px;min-width:0;border-left:1px solid var(--dsh-wf-hair)}
.dsh-wf-kpi:first-child{border-left:none}
.dsh-wf-kpi-value{font-size:16px;font-weight:600;letter-spacing:-.02em;line-height:1.2;font-variant-numeric:tabular-nums;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.dsh-wf-kpi-label{font-size:10px;color:var(--dsh-wf-ink-3);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.dsh-wf-bars{display:flex;flex-direction:column;gap:6px;margin-bottom:12px}
.dsh-wf-bar-row{display:grid;grid-template-columns:minmax(0,1fr) minmax(64px,104px) 42px;gap:10px;align-items:center;font-size:11px;color:var(--dsh-wf-ink-2)}
.dsh-wf-bar-name{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.dsh-wf-bar-track{height:4px;border-radius:999px;background:var(--dsh-wf-hair);overflow:hidden}
.dsh-wf-bar-value{display:block;height:100%;border-radius:999px;background:var(--dsh-wf-accent);opacity:.85}
.dsh-wf-bar-dur{text-align:right;font-variant-numeric:tabular-nums;color:var(--dsh-wf-ink-3)}
.dsh-wf-runs{display:flex;flex-direction:column;gap:5px;padding-top:10px;border-top:1px solid var(--dsh-wf-hair)}
.dsh-wf-run-row{display:flex;align-items:center;gap:7px;font-size:11px;color:var(--dsh-wf-ink-2)}
.dsh-wf-run-status{flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.dsh-wf-run-dur{flex:none;font-variant-numeric:tabular-nums;color:var(--dsh-wf-ink-3)}

/* footer */
.dsh-wf-foot{margin-top:18px;padding-top:10px;border-top:1px solid var(--dsh-wf-hair);display:flex;justify-content:space-between;gap:10px;color:var(--dsh-wf-ink-3);font-size:10.5px;font-variant-numeric:tabular-nums}

/* empty state */
.dsh-wf-empty{height:100%;box-sizing:border-box;display:flex;flex-direction:column;justify-content:center;align-items:flex-start;gap:6px;padding:28px 24px;background:var(--dsh-wf-surface);color:var(--dsh-wf-ink);font-size:12.5px}
.dsh-wf-empty-icon{display:flex;align-items:center;justify-content:center;width:34px;height:34px;margin-bottom:6px;border:1px solid var(--dsh-wf-hair);border-radius:10px;background:var(--dsh-wf-surface-2);color:var(--dsh-wf-ink-3)}
.dsh-wf-empty-title{font-size:14px;font-weight:600;letter-spacing:-.01em}
.dsh-wf-empty-body{color:var(--dsh-wf-ink-3);max-width:340px;font-size:12px;line-height:1.65}

/* composer dock */
.dsh-wf-dock{display:flex;align-items:center;gap:8px;min-height:32px;padding:4px 5px 4px 10px;margin-bottom:6px;border:1px solid var(--dsh-wf-hair);border-radius:10px;background:var(--dsh-wf-surface-2);color:var(--dsh-wf-ink);font-size:12px;overflow:hidden}
.dsh-wf-dock-dot{width:6px;height:6px;border-radius:50%;flex:none;background:var(--dsh-wf-accent)}
.dsh-wf-dock-dot-waiting-gate{background:var(--dsh-wf-warn)}
.dsh-wf-dock-dot-completed{background:var(--dsh-wf-ok)}
.dsh-wf-dock-dot-rejected,.dsh-wf-dock-dot-failed{background:var(--dsh-wf-bad)}
.dsh-wf-dock-dot-aborted{background:var(--dsh-wf-idle)}
.dsh-wf-dock-title{font-weight:600;white-space:nowrap;min-width:0;overflow:hidden;text-overflow:ellipsis;flex-shrink:1}
.dsh-wf-dock-node{color:var(--dsh-wf-ink-3);white-space:nowrap;min-width:0;overflow:hidden;text-overflow:ellipsis;flex-shrink:2}
.dsh-wf-dock-spacer{flex:1;min-width:4px}
.dsh-wf-dock-status{color:var(--dsh-wf-ink-2);font-size:11px;white-space:nowrap;flex:none}
.dsh-wf-dock-count{color:var(--dsh-wf-ink-3);font-size:11px;font-variant-numeric:tabular-nums;white-space:nowrap;flex:none}
.dsh-wf-dock-hint{color:var(--dsh-wf-warn);font-size:11px;white-space:nowrap;flex:none}
.dsh-wf-dock-actions{display:flex;align-items:center;gap:6px;flex:none}
.dsh-wf-dock-button,.dsh-wf-tool-button{flex:none;-webkit-appearance:none;appearance:none;height:22px;padding:0 9px;border:1px solid var(--dsh-wf-hair-2);border-radius:7px;background:var(--dsh-wf-surface);color:var(--dsh-wf-ink);font-size:11.5px;font-weight:500;line-height:1;cursor:pointer;transition:background .15s var(--dsh-wf-ease),border-color .15s var(--dsh-wf-ease)}
.dsh-wf-dock-button:hover,.dsh-wf-tool-button:hover{background:var(--dsh-wf-surface-3);border-color:var(--dsh-wf-ink-3)}
@media (max-width:720px){.dsh-wf-dock-count{display:none}.dsh-wf-dock-title{max-width:45%}}

/* tool result card */
.dsh-wf-tool{position:relative;display:flex;flex-direction:column;gap:5px;padding:10px 12px 10px 15px;border:1px solid var(--dsh-wf-hair);border-radius:var(--dsh-wf-r-l);background:var(--dsh-wf-surface-2);color:var(--dsh-wf-ink);font-size:12px;overflow:hidden}
.dsh-wf-tool::before{content:'';position:absolute;left:0;top:0;bottom:0;width:2px;background:var(--dsh-wf-hair-2)}
.dsh-wf-tool.is-start::before{background:var(--dsh-wf-accent)}
.dsh-wf-tool.is-complete::before{background:var(--dsh-wf-ok)}
.dsh-wf-tool.is-gate::before{background:var(--dsh-wf-warn)}
.dsh-wf-tool-head{display:flex;align-items:baseline;gap:8px;flex-wrap:wrap}
.dsh-wf-tool-title{font-weight:600;letter-spacing:-.01em}
.dsh-wf-tool-sub{color:var(--dsh-wf-ink-3);font-size:11px}
.dsh-wf-tool-body{color:var(--dsh-wf-ink-2);white-space:pre-wrap;word-break:break-word;font-size:11.5px;line-height:1.55;max-height:132px;overflow:hidden}
.dsh-wf-tool-error{color:var(--dsh-wf-bad)}
.dsh-wf-tool-button{align-self:flex-start}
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
      if (node.reruns > 0) rows.push([t('detail.reruns'), String(node.reruns)])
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
        node.type !== 'end' ? h('div', { className: 'dsh-wf-detail-hint' }, t('detail.rerunHint')) : null,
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
          h('div', { className: 'dsh-wf-empty-icon', 'aria-hidden': 'true' },
            h('svg', { width: 16, height: 16, viewBox: '0 0 16 16', fill: 'none' },
              h('rect', { x: 5.75, y: 1.75, width: 4.5, height: 3.5, rx: 1, stroke: 'currentColor', strokeWidth: 1.3 }),
              h('rect', { x: 1.75, y: 10.75, width: 4.5, height: 3.5, rx: 1, stroke: 'currentColor', strokeWidth: 1.3 }),
              h('rect', { x: 9.75, y: 10.75, width: 4.5, height: 3.5, rx: 1, stroke: 'currentColor', strokeWidth: 1.3 }),
              h('path', { d: 'M8 5.5v2.2M4 10.5V8.6a.9.9 0 0 1 .9-.9h6.2a.9.9 0 0 1 .9.9v1.9', stroke: 'currentColor', strokeWidth: 1.3, strokeLinecap: 'round' }),
            ),
          ),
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
          spot.width < 132 ? 'is-narrow' : '',
          current ? 'is-current' : '',
          muted ? 'is-muted' : '',
          away ? 'is-away' : '',
          node.id === state.activeId ? 'is-match' : '',
          node.id === selectedId ? 'is-selected' : '',
        ].filter(Boolean).join(' ')
        const rerunMark = node.reruns > 0 ? `↻${node.reruns} · ` : ''
        const meta = `${rerunMark}${nodeLabel(node.status)}${node.durationMs != null ? ` · ${formatDuration(node.durationMs)}` : ''}`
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
            h('span', {
              className: 'dsh-wf-gnode-title',
              style: { WebkitLineClamp: spot.width < 108 ? 1 : 2 },
            }, node.title),
            node.decision ? h('span', { className: 'dsh-wf-gnode-decision' }, node.decision.label) : null,
          ),
          h('div', { className: 'dsh-wf-gnode-meta' },
            h('span', { className: `dsh-wf-gnode-dot dsh-wf-gnode-dot-${node.status}` }),
            h('span', { className: 'dsh-wf-gnode-meta-text' }, meta),
            h('span', { className: `dsh-wf-gnode-kind is-${node.type}` }, nodeLabel(node.type)),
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
              h('div', { className: 'dsh-wf-gate-opts' },
                ...(view.pendingGate.options || []).map(option => h('span', {
                  className: 'dsh-wf-gate-opt',
                  key: `opt:${option.id ?? option.label}`,
                }, option.label)),
              ),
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
            h('span', { className: 'dsh-wf-hint' }, t('graph.hint')),
          ),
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
