# Throughline Workspace

Use **中 / EN** in the top bar to switch between English and Simplified Chinese. The workbench remembers your selection in this browser when local storage is available. You can switch while viewing the task board or reading the project overview. Original research files, messages and evidence keep their own wording.

右上角的 **中 / EN** 可以切换工作台的显示语言。初次使用可从 [中文入门](../README.zh-CN.md) 开始。手机上的导航栏在页面底部。

## Try the demo

From the complete release or repository, with Python 3.11+ and Node.js 24+:

```sh
python3 setup.py workbench --demo --open
```

The demo is visibly labelled. Its tasks, participants, evidence, and operations are fictional and remain in memory. No provider is contacted, and no demonstration data is inserted into your project. Restarting the demo restores its sample dataset.

## Open your project

After installing the complete bundle, run this from the research workspace:

```sh
python3 .agents/skills/throughline/scripts/throughline.py \
  workbench --project . --open
```

The terminal prints a private browser URL. Keep the foreground server running while using the workbench. `--port 0` selects an available port; `--node /path/to/node` selects a Node installation. The standalone skill alone does not include the workbench runtime. A separately managed runtime can run `node src/workbench/server.mjs --project /path/to/project --open` from its own directory.

The server listens on loopback only. The browser URL grants access to that server instance; do not share it or include it in public reports. Opening the application reads the selected project's existing records and databases. It does not create a missing bridge database, start an agent, mark messages as read, or refresh stored memory validity. Explicit actions can create or change bridge state.

## Explore research ideas

Choose **Explore research ideas**. Give the team a field or an unexplained observation. Add a paper, resource limit or potential counterexample if useful. Preview the request, then save it. The Lead receives a read-only Teamwork request. To start the actual research in a connected session, follow the task's Lead instructions below.

A submitted proposal appears in the task detail. Read the reason for pursuing a direction, running a small test or replacing an explanation. Compare the predictions and open the sources behind the recommendation and Lead review. A plain-text submission displays the original summary.

点 **探索研究方向**，填一个研究领域或现象就可以开始。附上手头资料，预览后保存。项目主控接手后，团队才会执行研究。打开任务详情可查看提案、依据和复核意见。演示里还能点 **用四个读数试做对照**，亲自比较两种解释。

[Explore research ideas](images/workbench-discover.png) · [模拟对照](images/workbench-probe-zh.png) · [Research demo](images/workbench-overview.png)

## Find your next step

| Question | Where to look |
|---|---|
| What are we investigating? | **Overview → Project details** opens the project documents. The header shows a short excerpt. Open the original before acting on a shortened statement. |
| Is someone waiting for me? | Open **Needs your input**. Review the task before replying, approving a suggestion or retrying a message. Viewing the request changes nothing. |
| Who owns a task? | Select a status under **Task progress**. **Tasks** can show the matching records as a list or a board. Open a row to see the brief, replies, scope and checks. |
| Where did a conclusion come from? | Open **Findings**. Select a card for its sources and later revisions, or choose **Lineage** to trace direct dependencies. |
| What did two people discuss? | In **Team**, select a connection. **Updates** shows the latest messages, changes and checks across the project. |

[Task list](images/workbench-tasks.png) · [Findings](images/workbench-evidence.png) · [Mobile overview](images/workbench-mobile.png)

If nothing has been recorded yet, choose one of the editable sample requests. You can discard it, change the wording or save it. **Getting started** explains how to choose the right collaboration mode. On a phone, the guide is also available in **Settings**.

Project details include the available sources. Expand **Technical status** for service health and worker capacity. **Settings** contains message forwarding, pause and access controls. **Preview** holds forwarding suggestions for your review. **Automatic** permits authorized forwarding. This setting is independent of reasoning effort.

Lists and source text load in bounded pages. Filters and source views expose the available records without treating omitted content as absent. Missing, unreadable, or unsupported sources stay visible; an unknown count is not displayed as zero. Project documents are shown in their original wording rather than converted into invented scientific conclusions.

The source viewer can load complete task briefs, results, errors, messages, and evidence. Copy and download actions apply only to the text already loaded and label that range. Evidence dependencies open their referenced memory records directly.

## Create, dispatch, and reply

Start with **New task**. Write the result you want and which files may be used. The default file scope is read-only. Expand **File access and advanced settings** to narrow the inputs or grant specific write paths.

- **One person** records a task for the selected participant. Supply a model before dispatch. Open the saved task and confirm dispatch separately. For automatic effort selection see [assignment routing](mcp-setup.md#assignment-routing).
- **Help me choose**, **Boost**, **Swarm** and **Teamwork** record a request for the project lead. When no lead is attached, open the task and expand the connection instructions. Keep the private claim key inside the authorized lead conversation.

Saving a task does not start a provider. The workbench shows the result of checking the requested scope. In the demo, dispatch is simulated.

If an existing task has no model binding, use **Create task with a model** to prepare a separate task from its complete brief and recorded scope. Review it and provide the model before saving; the original task's binding is not changed.

Dispatch reuses the bridge's task and provider contracts. It keeps task, model, session, project, and permission scope bound and reports permission failures, unavailable clients, model mismatch, and timeout. It does not expose arbitrary shell commands or provider permission-bypass flags.

Send or reply to a message from the task inspector. A saved message has a receipt; receiving, processing, delivering artifacts, and accepting research results have separate evidence. Workbench-origin messages are labelled as user-initiated input acting for the selected participant, not as autonomous output from its model.

## Pause and resume new work

**Settings → Pause new work** blocks new provider execution admission and automatic follow-up across processes sharing this bridge database. Calls already admitted may finish and return their results. Pausing does not cancel them or change tasks to failed/completed.

You can still inspect records, create tasks, save messages, and receive results during a pause. Pending automatic follow-up is retained. **Resume** permits it to continue using the existing route and session bindings; it does not enable routes that were independently disabled. The application explains this effect before resuming.

This control applies to the selected project's bridge.

After upgrading the runtime, reopen connected MCP clients before relying on the pause control so every connection uses the current execution-admission rules.

## Interpret status accurately

| Displayed evidence | Meaning |
|---|---|
| Last recorded activity | A saved timestamp, not an online heartbeat |
| Requested model / reported model | The required or requested identity versus available runtime evidence |
| Task recorded complete | The task's stored state in the bridge |
| Validation passed | A validator's recorded result and summary; inspect its evidence and scope |
| Host accepted a turn | A bound host receipt; inspect later processing separately |
| Current memory record | Stored source and dependency freshness state |

The interface does not infer role assignments from provider brands, connect records by similar titles, or turn the protocol's evidence distinctions into a mandatory sequence of gates.

For integration details, see the [workbench API contract](workbench-api.md). For scientific responsibilities, use the [skill](../skills/codex-research-orchestrator/SKILL.md).
