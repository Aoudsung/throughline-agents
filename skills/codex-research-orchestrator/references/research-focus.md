# 让证据决定下一步

只在不同答案会改变行动、且需要跨会话或跨成员保留判断时使用。主控从题面和现有记录提取信息，用户照常描述目标。一次就能查清的问题直接查。

## 第一次接手

从眼下的决定倒推。如果知道答案仍会做同一件事，略过这个问题。优先查能改变结论、阻止昂贵误跑或解开关键依赖的未知。有多个候选时，选最小的可逆判别检查。主控可因用户优先级或真实代价调整次序，说明依据即可。

若尚无可信备择且独立判断能改变选择，给独立分析者相同的定义、控制条件和一手材料，请其先写另一种解释及可观察预测。使用 `context(profile="analysis", allow=[...])` 组装材料。需要查候选漏洞时，用 `review`、指定完整 proposal 的 `target` 和显式 `allow`。只传中性的材料正文。不要转交主控的 focus、上下文清单、其他评语或含有答案的说明。隔离还取决于会话和文件访问范围。得到相同预测就换一个可区分的观测，或直接合并重复工作。

## 一次真实决定的记录

在项目绑定的 compact MCP 上用 `research_memory`，下例为参数。传统 Lead MCP 用 `research_record`，去掉 action。无 MCP 时使用已安装技能内的 `scripts/research_memory.py --project . api record`，从标准输入传入去掉 action、补充 author 的 JSON。使用实际来源、记录 ID、范围和预算。示例是一个判别设计，无实测结论。

```json
{
  "action": "record", "kind": "question", "scope": "ranker-v3 / split-2",
  "title": "离线评估是否使用了预测时点之后才可用的特征？",
  "summary": "决定是否按原特征集扩跑",
  "body": "固定 split-2 和原基线，按预测 ID 连接冻结的特征可用时间表。先查缺失与覆盖率，再统计 available_at > predicted_at 的行数。只读检查一次，不启动训练。",
  "probe": {
    "owner": "audit", "blocks": ["train-v3"], "cost": "small",
    "a": {"prediction": "存在可用时点晚于预测时点的特征", "action": "冻结旧分数，重建时点正确的特征表后同预算复测", "stop": ["train-v3"]},
    "b": {"prediction": "覆盖完整且晚到行数为零", "action": "仅排除本次时点泄漏，再检查同预算的收益是否可靠"}
  }
}
```

把观测单独写作普通 `kind: "evidence"`，保留事实、相同 scope 与可追溯的 `origin` 或文件来源。对问题或原结论有直接影响时，加 `relations: [{"type":"refutes","target":实际记录ID}]`，也可用 limits、conflicts 或 supports。关联反证会提示复核。只有核实证据适用性后才能下判断。不要把评语当成观测。

由主控用普通 decision 记录写下解释。假定问题 ID 为 1，观测 ID 为 2，下一步不确定时把具体补查写入 summary。

```json
{
  "action":"record", "kind":"decision", "scope":"ranker-v3 / split-2",
  "title":"预测时点核验", "summary":"先补齐缺失的可用时间日志，再复查覆盖率",
  "body":"观测缺失，无法区分全量无泄漏和日志漏记。保留原始运行，不据此扩跑。",
  "probe":{"question":1,"outcome":"inconclusive","evidence":[2]}
}
```

- 结果为 `a` 或 `b` 时采用事先约定的动作。区间过宽、两者均符合或均不符合用 `inconclusive`。协议或数据检查失败用 `invalid`。后两者暂缓关联工作，并给出下一项补查。没有合格观测就保留问题，记录具体障碍。
- 对收到的反证逐项说明如何处置，在决议的 probe 里添加 `"addressed":{"7":"复算确认旧切分存在未来特征，撤回旧分数"}`。修订用顶层 `supersedes` 指向原决议版本和简短 `reason`。依赖只引用仍成立的输入。条件、预测或实验改变时修订问题，保留旧版并用新问题 ID 再判断。重试相同写入复用 `external_key`。
- 在拒绝一个方向时保留适用条件、观测、失效机制和重开条件。换名重提先按预测、关键假设和原始来源搜索旧反证。新条件能改变预测时才重开。

## 接续和改派

用 `research_memory(action="focus")` 或 `python3.12 .agents/skills/codex-research-orchestrator/scripts/research_memory.py --project . focus`。指定问题用 `id` 或 `--id`。传统 Lead 用默认的 `research_context(profile="resume")` 查看摘要，再按 ID 读取。旧项目没有结构化记录时按题面接续，勿强行补表。

先处理输入失效的 recheck，再看有新材料的 assess。其余项目按受影响步骤数、声明的检查成本、稳定 ID 排序。排序仅供主控参考。阅读当前问题、版本、两条预测和动作。全局 hold 和 stop 按问题与研究范围分组。一个步骤有多项前提时，任一 stop 优先，其次 hold。只有全部前提成立且授权仍有效才能派工。

主控在新证据、续接、派工和验收前检查。把受影响的工作对应到实际 run、step 和版本。暂缓未发出的相关任务，保留在途结果并标注版本。已有交付需重做时用 Lead 的 `revise` 和来源引用，或让下游检查者提交具体 `counterexample`。只恢复被影响的原成员，独立工作继续。版本变化后复验失败输入。研究记忆给出建议，不能自行撤销进程、提升权限或批准资源。新问题超出预算或授权时汇报决定所需的最小信息。

日常回复先说明发生变化的判断、决定性证据、停止或继续的工作、下一步。用户需要选择时只问那个决定。无新增观测、推导、反例或条件变化，就停止重复讨论。能做小检查就执行，缺少可行检查时明确未决。
