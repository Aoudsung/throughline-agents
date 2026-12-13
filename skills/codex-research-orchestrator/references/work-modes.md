# 协作运行协议

## 主控替用户完成交接

先问哪个未知会改变最重要的科研判断。用 Boost 挑战候选机制，用 Swarm 对照不同来源或竞争预测，用 Teamwork 让前一步证据决定下一步投入。用户明确指定时沿用其选择。能在当下查清的前置问题先查，用户无需选择角色或填写协议。

| 环节 | compact MCP | 完整 Lead 或 worker MCP |
|---|---|---|
| 规划和恢复 | `bridge_collaborate` | 同名工具。worker 只读自己的 `brief` |
| 建子任务 | `bridge_dispatch(action="plan_only")` 后用 `create_task` | `bridge_plan_dispatch` 后用 `bridge_create_task` |
| 成员认领 | `bridge_deliver(action="claim")` | `bridge_claim_task` |
| 步骤结果 | `bridge_deliver(action="receipt", evidence=[...])` | `bridge_submit_task_receipt(operation="work_step", evidenceRefs=[...])` |
| 看板 | `bridge_inbox` 的 `board_status`、`board_read`、`board_post`，发布正文用 `content` | `bridge_work_board` 的 `status`、`read`、`post`，发布正文用 `text`。增员、改派、交接等生命周期操作用 Lead 或项目 CLI |
| 验收 | `bridge_deliver(action="accept")` | `bridge_accept_task_delivery` |

1. **主控接题。** 调用 `open`，带上题面原文 `objective`、`mode`、`eventId` 和授权范围。用返回的根 `taskId` 及新 `eventId` 执行 `plan`。同一次调用重试时键与参数保持不变。旧运行直接 `resume`。
2. **把验收条件落实到工作。** 新版技能使用 `specification.requireChecks: true`。Boost 按实际目标选 `route`，打磨方案用 `improvement`、查因用 `investigation`、交付代码修复用 `coding`。Swarm 的 `tracks` 彼此独立，可把高风险分支标为 `mode: "boost"` 提前复核。Teamwork 按交付类型选[执行路径](../../throughline-teamwork/references/execution-paths.md)，已有里程碑用 `milestones` 的 `dependsOn` 明示依赖。`discovery` 自动生成只读研究发现计划，省略 `milestones`、`tracks` 和 `integration`。研究分歧见[证据和下一步](research-focus.md)。
3. **主控记录授权。** Teamwork 执行 `approve`。题面覆盖的工作用 `approval.type="existing_authorization"`、`sourceRefs=["task:<根ID>:original-request"]`、`successCriteria` 和必要约束。明确确认的范围可用 `confirmed`。新版批准绑定计划和合同，改变阶段、要求或比较协议后需用新事件键重录。已有授权够用时由主控处理。
4. **先开能做的部分。** 通过 `start` 提交 `bindings: {成员ID: {taskId: 子任务ID}}`，也可先空绑定再逐个 `bind`。建子任务传 `collaborationTaskId=根ID` 继承禁止操作，只给必要的读写范围。compact 可传 `sourceRecordIds` 支持失效告警。真实成员在自己的会话中以 **子任务 ID** 认领，`collaborationTaskId` 始终为根 ID。后续绑定用根 ID、`eventId`、当前 `runVersion`、`memberId`、`memberTaskId`。
5. **成员读取并交付。** 绑定后用 **根 ID** 和分配的 `stepId` 读 `brief`。核对 `step.inputs`、`sourceInputs` 中的原件和 `retest` 中的历史失败用例。新版可直接复用 `step.receiptTarget` 的四个字段。手填时 `taskId`、`runId` 都填根 ID，传 `stepId`、实际 `stepVersion`、稳定 `receiptId`、`outcome`、`summary` 及可复查的证据引用。结果较短可直接放在摘要里。较长的结果提供获准读取的精确文件位置、版本或补丁 ID。已交普通回执的成员可继续绑定，复用候选并补交当前步骤证据。
6. **用结果推动下一步。** 正常交付用 `delivered`。检查、整合及终验提供 `check: {test, observed}`，附可选的 `alternative`。例如 `{"test":"按旧版地域占比重算两版失败率","observed":"同权重下新版从 2.75% 升至 3.21%","alternative":"保留原始样本降幅，撤回推广建议"}`。系统自动记录上游版本。材料不足用 `blocked`，在摘要写出缺口及解除条件。解决后原成员提交 `progress` 请求恢复，确认就绪后再工作。用户无需催全队。上游违反验收条件用 `counterexample` 指出目标 step、描述和证据，改进建议不冒充失败。主控可用 `revise` 和 `sourceRefs` 要求修改已交结果。
7. **主控接续和验收。** `resume` 查 `readySteps`、`bindingNeeded` 和 `blockers`。已有工作进行中也检查能否同时绑定空缺。遇到 `resume_bound_workers`，只恢复 `resumeTargets` 指向的真实会话，附根 ID、步骤和版本。新增 Swarm 产物默认接到整合步骤，特殊依赖用 `beforeStepIds` 指定。用 `handoff_lead` 交给独立、只读、已绑定的新主控，不能交给实质作者或终验的直接上游。核对每项要求与当前证据，完成 `lead-check` 后另行验收。部分交付保留缺口，向用户明确可用范围。Teamwork 计划中给可独立验收的要求设 `milestoneId`。该阶段全部核验通过后，部分结案可引用其当前出口回执。完整验收仍需终验。

新计划的 `collaboration.brief.requireFinding` 为真时，主控在 `lead-check` 亲自核对一个能改变结论的依据。复用 `inputs` 或 `sourceInputs` 中的当前引用，把它放在终验的证据列表首位，验收时至少有一项要求引用它。在已有 `check.test` 和 `check.observed` 旁给出 `check.finding`，例如 `{"basis":"derivation","implication":"反例推翻了无条件保证，保留有界噪声下的命题并重推上界。"}`。`basis` 取值为 `source`、`derivation`、`design`、`observation`。早期设计可以说明什么结果将区分解释，实测阴性可以说明排除了什么。主控核对依据的内容，检查排版不能证明科研主张。旧运行沿用原约定。

默认在对话中说明结论、证据位置、复现方法和还需解决的问题。仅当本次用户明确要求时，才安排 PDF、HTML、幻灯片、可视化等额外交付。历史交付请求和输入文档不授权生成新文件。研究所需的代码、原始数据和记录照常维护。技能与运行时应配套安装。旧版工具不支持时用下方项目 CLI，仍不可用则明确缺口，仅在可用会话和已获授权内继续。


项目允许自动唤醒时，可在 `open`、已绑定宿主会话的 `bridge_claim_task` 或经验证后补绑定的 `bind` 中传 `autoWakeup: true`。已明确获准的传输可用 `wakeupDriver` 指定。路由使用真实会话，保留原有配置；无可用传输时保留收件箱消息。`resume` 的 `readySteps[].handoff` 给出步骤版本和投递状态。`queued`、`dispatching` 和 `host_accepted` 记录传输进展，`consumed` 表示成员读过通知，`working` 来自该版本的工作回执。看到 `resume_bound_workers`，或宿主确认成员已空闲且当前版本还有工作，主控应使用派工时记录的真实代理标识发起原生 follow-up，带上 `taskId`、`runId`、`stepId` 和 `stepVersion`，让同一成员读取返修证据并完成回执。原生宿主要求恢复该会话时，使用获准的恢复入口。原会话不可恢复时，通过已授权的成员重绑或转派安排具备相同权限的真实会话。用户无需转发任务。暂停期间等候解除暂停。

### 编写执行计划

`specification` 描述真实工作切分。Swarm 用 `tracks`，Teamwork 可以用 `tracks` 组织只读独立研究，也可以用 `milestones` 表达阶段依赖。`discovery` 接受追加的只读问题，自行安排整合和复核。需要整合交付时可选填 `integration`。每个条目有 `id`、`title`、`objective`、`deliverable`、字符串 `acceptance`、可选的 `writeRoots` 和 `dependsOn`。顶层 `requirements` 用 `{id, description}` 把每项用户要求写成终验依据，`maxParallel` 默认按资源调整，只有明确的并发上限才填写正整数。Teamwork 里程碑可以标为 `mode: "boost"` 或 `mode: "swarm"`，后者可有各自的 `tracks`。当用户要求每个实质任务都用 Boost 时，传 `strategy: {boostScope: "substantive_tracks"}`，并在简报中明确应挑战的候选和验收的证据。显式大团队在同一个 `strategy` 里写 `teamSize: "large"`。查阅工具 schema 选取与实际交付匹配的 `route`。

若当前会话没有 Lead 工具、身份显示为别的客户端或缺少真实宿主会话绑定，检查项目内的 Lead 配置和正常会话启动方式。安装版从工作区运行 `python3 .agents/skills/codex-research-orchestrator/scripts/research_setup.py doctor --project . --client codex`；执行获准的 `connect` 和宿主重新加载，再检查实际身份和路由。会话 ID 来自宿主或执行器。普通模式可继续做本地有权处理的工作，显式多人模式需要如实说明剩余绑定或权限缺口。

当前 Codex 会话已提供 `CODEX_THREAD_ID`、旧全局 MCP 配置仍绑定了错误调用者时，可从实际宿主回合用项目 CLI 调用同一组 MCP 工具。先运行下列命令查看可用动作，再用 `open` 接收标准输入里的原始请求，或用 `resume <taskId>` 恢复。

```sh
python3 .agents/skills/codex-research-orchestrator/scripts/research_setup.py collaborate --project . -- --help
```

全局挂载可使用该技能目录下的同一个 `scripts/research_setup.py` 并指定真实项目。Lead、子任务和续接共用同一项目库。自定义项目数据库用 `--bridge-db` 显式指定，并在各会话沿用。Worker 用宿主配置的 `worker` profile，或在启动 CLI 时补充 `--worker`，然后执行 `claim`、`brief` 或提交回执。

### 同一个请求只建立一次运行

`$throughline-boost` 和 `/boost` 都选择 `boost` 模式。`$throughline-swarm`、`$throughline-teamwork` 也分别对应 `swarm`、`teamwork`。保留用户原文，统一用 `bridge_collaborate` 开始或恢复。已有 `taskId` 先读原运行状态。使用 Bridge 的任务不另外建立独立看板，既有独立看板继续从其原始记录恢复。

### 每位成员单独选档

主控为每个新子任务传入各自的目标、模型、材料范围和验收条件。默认省略 `effort`，Router 会先请 Luna 选档。用户明确给某个成员指定档位时按指定值执行，固定角色和项目授权有冲突时先报告。主聊天是否输入 `@auto` 与成员选档独立。

- 原生子代理可用 `bridge_dispatch(action="plan_only", target="codex", model=目标模型, prompt=该成员的任务)`。把返回的 `plan.spawnArgs` 原样传给 `spawn_agent`，并提供 `task_name`、适用角色和完整任务消息。旧接口 `bridge_plan_dispatch` 的字段在返回值顶层。
- Bridge 成员把同一个 `planId` 传给 `create_task` 或直接执行，续跑使用原 `taskId`。同一任务的同一步骤、重试和唤醒复用原决定。新成员、新步骤和分叉各自选档。一个 `planId` 只绑定一个任务。
- 复核时查看 `effortRouting.source` 与选定档位。只在执行器提供记录时报告实际档位。

## 按研究问题分配并发

先根据现有证据决定分工。不同来源、竞争预测、因果混杂、理论边界、复现和消融可能独立改变结论。同一份信息换个标题没有增加独立证据。超大规模请求应尽量找全能并行推进的实质问题。使用顶层 `tracks` 表达这些读权限内的研究分支，或把独立工作放进 `mode: "swarm"` 的里程碑。明确列出真正的依赖。只有可以分别交付、复核和改变判断的工作才拆分。

`requestedStrategy.maxParallel` 默认为 `"auto"`。`scheduling.demand` 只统计当前依赖满足的独立工作成员，`limit` 是本轮容量，`occupied` 统计已就绪且已绑定的名额，`available` 表示还可绑定的就绪成员数。已就绪不代表模型已开始推理。读取 `resume` 的 `bindingNeeded` 和 `resumeTargets`，同批处理能启动的分支。每次交付、阻塞或返修后立即补位。不要等待最慢的成员才检查新工作。

若宿主明确报告会话额度，主控在初次 `plan` 传 `specification: {"hostSlots": N}`，随后用 `resume` 更新当前可用工作成员总量（含已在做的成员，不含主控）。零表示暂停新增，填 `null` 恢复自动。该值只能收窄已批准的范围。用户指定的 `maxParallel` 继续生效。额度降低时保留现有工作，待释放后再补位。宿主未给出额度时，按实际可用会话与 Bridge 的资源估算共同决定，遇到拒绝先处理手头证据与待办，不能声称计划里所有人都跑过。

## 大团队与逐任务 Boost

大团队可以是分环境的研究、多组件工程或显式大规模证明。按真实独立性设置赛道、接口责任人和独立验收者，按获准并发和预算分批启动。每个要求使用 Boost 的实质任务都需要一份版本化候选、一位独立会话的改进或挑战者、基于反例的修复与复测，以及项目级的独立验收。将没有发现反例的观察也附在候选版本上。验收者检查证据和跨分支的一致性。把这一要求写进新增成员、接手者及其分支的简报。基础复核、消息中转和重复读取直接完成。

跨环境、跨模型规模比较先建“规模 × 环境”证据矩阵，列出用户要求覆盖的每个条件。每个格子核对同规模基线、训练数据及分割、信息与工具权限、交互及训练推理预算、调参机会、随机种子、评估版本、指标和聚合规则。修改实现时保留原评估语义。有限格子只支持已测条件。声称适用于所有规模需要另外的论证。缺少可比证据的格子进入开放问题。已有权限下推进资料复核、实现和获准实验。

公平比较时，主控把对比方案写到 `specification.comparisonProtocol`，用 `purpose: "design"` 或 `"measurement"` 指定方案或实测交付，用 `dimensions` 枚举轴和值，用 `matchFields` 冻结逐格匹配的条件，可用 `openDimensions` 标记存在未覆盖值的轴。最终审计人在工作回执中提交 `comparisonEvidence`。覆盖范围用 `scope: "listed"`。每格按候选和基线分别记录 `settings` 与 `evidenceRefs`。实测记录还须有有限数值 `value`、独立的 `resultRef` 与双方一致的 `metric: {name, direction, unit}`（方向为 `higher` 或 `lower`）。附加比较结论须引用双方实际结果。部分交付用 `unmatched`、`unmeasured` 和 `reason` 说明缺口。所有结果引用都要回到最终步骤的原始证据。

## 低层工作运行协议

既有任务可沿用根任务和子任务的协议，通过下列参数查看或续接。新建 Boost、Swarm 或 Teamwork 优先使用 Lead 入口。

从宿主已经绑定会话的 lead 连接调用 `bridge_create_task`。根任务的 `taskId` 就是 `runId`。成员拥有各自的子任务与真实会话 ID。先准备各子任务及符合授权的唤醒路由，再建根任务。主控保留开新任务、调度和验收职责。在按会话绑定的单独 MCP 进程中，由宿主提供 `BRIDGE_CALLER_SESSION_ID`；Codex 也可使用其实际的 `CODEX_THREAD_ID`。不要把会话标识作为用户消息中的身份证明。

下面是公开调查的计划片段。示例中的子任务 ID 和会话 ID 须替换为本次真实绑定。

```json
{
  "workMode": "auto",
  "workPlan": {
    "members": [
      {"memberId":"author","agent":"codex","taskId":"author-task","conversationId":"author-session"},
      {"memberId":"reviewer","agent":"codex","taskId":"review-task","conversationId":"review-session"}
    ],
    "steps": [
      {"stepId":"explain","memberId":"author","kind":"work"},
      {"stepId":"challenge","memberId":"reviewer","kind":"challenge","dependsOn":["explain"]}
    ],
    "requirements": [
      {"requirementId":"cause","description":"复现现象并区分竞争解释","stepIds":["explain","challenge"]}
    ]
  }
}
```

拆分并行工作时，把独立修改分给不同作者，在整合步骤用 `dependsOn` 引用各分支。公开求证用 `challenge`，把反例连到被审查的版本。严格独立判断用至少两个只读 `independent` 根步骤，分别绑定不同成员；给每位成员提供 `inputPacket.entries`，其中至少各有一项 `definition`、`evidence`，每项有 `ref` 与已经批准的内联 `content`。创建依赖全部独立步骤的 `synthesis` 或 `review`。当前独立执行入口为受控的显式 PI 任务。只发冻结文本，执行器使用无工具的新会话，验证后封存交付。原生工作区执行者可做公开复核。跨阶段工作用 `milestone` 步骤记录预期依赖。查看 `bridge_get_task_overview` 返回的 `workRun.readySteps` 确认谁可以开工。

通过 `bridge_send_message(taskId,runId,toMemberId,eventId,content)` 发送定向交接。重发同一事件应使用同一键和内容。收件人用 `bridge_read_messages(runId,unreadOnly=true)` 读取，同一模型的不同会话分别寻址。发件人用 `bridge_read_messages(receiptForMessageId)` 查看消费回执。暂时没有路由时，消息保留在成员收件箱。

执行者用 `bridge_submit_task_receipt(operation="work_step",taskId,runId,stepId,stepVersion,receiptId,outcome,summary,evidenceRefs)` 报告结果。有效反例使用 `outcome="counterexample"` 和 `counterexample={stepId,description,evidenceRefs}` 指定需要修正的上游结果。主控用 `outcome="revise"` 附修订理由和 `sourceRefs`。读取新版本，按就绪状态重新分工。独立步骤的交付由受控执行器证明。最终由接收者调用 `bridge_accept_task_delivery(taskId,runId,eventId,runVersion,requirementEvidence)`；每项引用要求编号、步骤、版本、原始回执及其证据。对照合同判断这些证据究竟支持哪项科学结论。

每项验收意见可附 `assessment` 和 `explanation`。完成交付要求当前证据支持所有必要项。出现反例或依据不足且授权范围或预算已尽时，接收者用 `disposition="partial"`、`summary`、`openQuestions` 明确结案。对尚无证据的要求标记 `insufficient` 并写明缺失信息。部分结案停止待派工作，保留已获得的回执。

## 关键断言的独立验真

整合稿交付后，主控将其版本摘要、用户题面与获准的冻结工作区交给一个新会话。验证者从稿中选择决定交付结论的断言，在执行前记录原文、适用条件和可判定的预期。优先通过公开入口与最小合成夹具重放。主控保持正常沙箱和任务的读写授权，只为验真提供所需的运行入口。先前答案、盲评标准与生产数据不进入验证会话。

把命令、输入、实际输出、退出状态和被测稿件版本放进可追踪的证据。测试通过记录须指出对应断言和实际观测。结果与预期不符时，按观察修正或限定断言，保留差异和适用范围。验收核对最终稿引用的证据与具体断言。稿件改变了断言或其适用条件时，复核证据能否覆盖变动，必要时用新版本重放。

如果独立分支的材料可直接整合，作者用轻量并行收集结果，在草稿中把每条影响结论的主要断言单列成有出处的完整句。验证者只复现会改变交付判断的断言。若证据允许局部更正，验证者提交冻结稿中唯一对应的原句和可直接置换的文本，并检查报告其他段落与勘误是否一致。主控依据既有写入授权提交并应用这份有来源记录的更正。正式验收核对实际终稿与按原稿、勘误和证据生成的候选逐字一致。结论均获支持时，记录针对原句的实际观测。无法定位原句或局部更正会留下冲突时，保留草稿与实测证据，按部分交付记录缺口。

## 限时调查的首次交付与复核

比较两个限时运行时，冻结题面、实现起点、模型、权限和总墙钟预算。首次可能调用模型前开始计时，并为派工、首份可应用修改、独立复核、返修和验收分别保留起止记录。遇到超时，先读取调度和提供方事件，区分已完成的工具耗时、已报告的模型耗时，以及最后一次可见事件到停止之间的间隔。无法拆分的时间标为未归因。

记录首份可应用候选的交付时间与关联版本。若到截止时间仍没有候选，记录作者用时、最后一个可见事件及尚未启动的复核阶段，并按部分交付结案。下一轮依据这份记录选择要改变的环节。


### 整合与返修的写范围

只汇总既有证据时，以 `deliveryMode="read_only"`、`writeRoots=[]` 创建整合成员，核对原步骤版本和证据后提交回执。确需顺序修改同一文件，且写入全过程由本地 POSIX CLI 受管时，为各子任务在创建时指定 `supervisedWrites=true`，绑定后经 `bridge_dispatch` 派工。原生独立会话沿用保守占用。检查已交付与执行器已退出两个条件，再让后续作者接手。
