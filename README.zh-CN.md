# Throughline · 主线

[English](README.md) · **简体中文**　|　[先看演示](#先看演示) · [接入自己的项目](#接入自己的项目) · [更新已有项目](#更新已有项目) · [版本记录](CHANGELOG.md)

**用多智能体协作，找到值得研究、也能动手验证的科学问题。**

给主线一个领域、一个反常现象，或者一篇让你觉得“这里应该还能做得更好”的论文。多位智能体分别查找最接近的工作、追踪异常、推导竞争解释，再用证据比较候选方向。最后交给你一份科研提案，讲清楚为什么值得做、相对已有工作能推进什么、第一步怎么验证。

```text
$throughline 新方法只在长序列上有优势。大家说是记忆能力更强，
但训练时长样本也更多。请用现有论文和日志，找出值得深入的方向。
先做能做的小验证，再推荐一个有区分力的实验。
```

[![主线科研工作台，展示研究问题、示例提案、待核对的证据和任务进度](docs/images/workbench-overview-zh.png)](docs/workbench.md)

**默认直接在对话中交付。** 团队优先解决有分量的科学问题，明确方法相对已有工作的实质推进，检验关键推导，并设计能排除竞争解释的实验。答复中给出结论、依据和复现方法。只有你在当前任务中明确提出时，才另做 PDF、网页、幻灯片或交互图。研究所需的代码、数据和记录照常保留。

## 前人已经做过，还能研究什么？

假设研究团队找到了相似论文，证明增加长样本能改善表现。它解释了部分现象，也给出了一个更强的对照条件。团队可以进一步追问，**总训练量、长样本数量和内容都相同时，仅改变长样本出现的顺序，是否就能改变模型利用远距离信息的能力？**

| 谁在看什么 | 什么发现会改变方案 |
|---|---|
| 查原论文和实现 | 如果过去只改变了长样本的总量，出现顺序仍是可检验的变量。如果顺序也研究过，继续查清结论依赖哪些条件。 |
| 查训练日志和异常样本 | 若两组看到的长样本数量不同，先找暴露量相同的检查点。若已有优势消失，转向研究样本安排本身。 |
| 推导不同解释 | 如果仅靠样本数量就能解释收益，匹配数量后顺序效应应消失。如果学习顺序影响长期记忆，差距应集中在必须使用远处信息的任务上。 |
| 设计第一项实验 | 固定样本集合、总计算量和评测流程，只改变训练顺序。另设只依赖近期信息的对照，检查差异是否真与长距离依赖有关。 |

这是一个假设案例。即使发现了顺序效应，也还要区分记忆变化和其他训练效应。**先前有人成功过，不能据此推断已经最优。一个解释被推翻，也可能给下一项研究提供更好的起点。** [查看选题方法](skills/throughline/references/discovery.md)

## 先看演示

准备 Python 3.11+ 和 Node.js 24+。演示使用虚构的河口观测站数据，无需模型账号。

```sh
git clone --depth 1 https://github.com/Aoudsung/throughline-agents.git
cd throughline-agents
python3 setup.py workbench --demo --open
```

也可以[下载 ZIP](https://github.com/Aoudsung/throughline-agents/archive/refs/heads/main.zip)，解压后从包含 `setup.py` 的目录执行最后一行。

1. 点 **用四个读数试做对照**。分别让低读数缺失、让仪器偏高。两次均值都是 12，和参考仪器的差值为什么不同？[查看对照](docs/images/workbench-probe-zh.png)
2. 点 **探索研究方向**，写下一个问题。可以附上论文、实验记录或预算限制。预览系统会怎样把它交给团队。[查看表单](docs/images/workbench-discover-zh.png)
3. 点 **研究发现** 追溯依据，或用右上角 **中 / EN** 切换语言。按 `Ctrl+C` 退出，演示数据随之清空。

如果每天只能复测两次，什么时候测最有用？[看看三位智能体怎样从一个反例推进到改进方案](docs/research-decisions.md#从已有办法找出更好的研究方案)，还可以在本机复算全部 80 种情形。

## 接入自己的项目

在框架目录下运行，先把 `../my-project` 换成科研项目的路径。

```sh
python3 setup.py install --project ../my-project
```

安装只需 Python 3.11+。加 `--dry-run` 预览，或加 `--skill-only` 仅安装技能。安装不会创建研究数据库、改写研究文档或启动模型。

**直接开始研究**　在 Codex 中打开项目，输入 `$throughline` 加一个想研究的现象。已有明确课题时，用 `$throughline-research` 继续实验、推导或复核。如果需要跨会话协作或接入 Claude Code、Antigravity，请按 [Bridge 指南](docs/mcp-setup.md) 连接可用的智能体。

**先看分工**　完整安装含本地工作台和计划预览，需要 Node.js 24+。

```sh
python3 setup.py discover --project ../my-project "现有方法依赖完整观测，能否放宽这个假设？"
python3 setup.py workbench --project ../my-project --open
```

`discover` 只展示计划。工作台保存协作请求后，由项目主控在授权范围内接手。只有实际启动智能体后才会产生研究结果。[第一次使用](docs/getting-started.md) · [手机预览](docs/images/workbench-mobile.png)

## 什么时候需要指定协作方式？

一般只需说出问题。需要特别安排时，可以直接使用以下技能。

| 想解决的问题 | 可以直接发给 Codex |
|---|---|
| **Boost** 挑战一个有潜力的想法 | `$throughline-boost 找出这份方案最有力的反例，改进解释，再用同一个反例复测。` |
| **Swarm** 独立检查几种可能性 | `$throughline-swarm 分头核对训练量、数据泄漏和指标定义，用原始记录解决分歧。` |
| **Teamwork** 让前一步的结果决定后一步 | `$throughline-teamwork 先核实基线，再设计对照。如果结果不支持原机制，沿着同一个问题发展替代方案。` |

[协作实例](docs/collaboration-modes.md) · [如何依据新证据调整方案](docs/research-decisions.md) · [记录和恢复研究进度](docs/memory-tool.md)

**团队规模随研究问题和资源调整。** 直接说 `$throughline-teamwork 使用超大规模多智能体协作，分别检查数据泄漏、理论边界、消融设计和统计功效。` 能独立改变结论的工作并行推进，共用的实验只跑一份。主控随时补位，保留真正的依赖。[查看分工示例](docs/collaboration-modes.md#一个大团队怎样展开)

## 更新已有项目

已配置多项目同步的维护者，在决定更新时运行一次 [`cro-sync`](docs/local-sync.md)。它使用本机维护源，保留备份，不定时推送。

只想让某个项目使用原生 Codex，可以在该项目中运行 `cro-sync disable --project .`，然后新开会话。用 `enable` 恢复，用 `uninstall` 移除项目内的框架。三者都会保留科研资料和原生多智能体能力。[预览、备份与恢复](docs/local-sync.md#只调整一个项目)

单独安装的项目可在**项目目录**使用原更新入口。`--check` 只预览，第二条命令执行更新。

```sh
python3 .research-orchestrator/update.py --check
python3 .research-orchestrator/update.py
```

[旧版迁移和离线更新](docs/throughline.md#upgrading-from-codex-research-orchestrator)保留原有研究记录、`$codex-research-orchestrator` 和项目更新命令。

## 哪些信息会留在本机

工作台只在本机监听。请保管好私有访问链接、登录配置、项目文档和数据库。实际派工会把任务说明及授权材料交给选定的模型服务。团队应标明已核实的事实、仍待查证的新意和计划中的实验。演示中的模拟数据只能说明推理方法。

[安装说明](SETUP.md) · [工作台](docs/workbench.md) · [接口](docs/workbench-api.md) · [路由与模型](docs/mcp-setup.md#assignment-routing) · [设计](docs/design.md) · [相关工作](docs/related-work.md) · [验证范围](docs/validation.md)

[Aoudsung](https://github.com/Aoudsung) 维护 · [MIT 许可证](LICENSE)
