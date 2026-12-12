# Throughline · 主线

[English](README.md) · **简体中文**　|　[先看演示](#先看演示) · [接入自己的项目](#接入自己的项目) · [更新已有项目](#更新已有项目) · [版本记录](CHANGELOG.md)

**多个智能体，始终围绕同一个目标。**

Throughline 是一套开源的多智能体协作框架。它把目标、当前成果和每次决定的依据留在项目里。换一个会话、换一位成员，团队依然知道做到哪了，接下来该做什么。

你可以用它修复软件、打磨文稿、判断实验结果，或比较几种方案。主要入口是 Codex，也可以通过 Bridge 接入 Claude Code 和 Antigravity。

[![主线工作台提供的三个工程项目起点](docs/images/workbench-engineering-zh.png)](docs/workbench.md)

**已经在使用 Codex Research Orchestrator？** [直接更新已有项目](#更新已有项目)即可。原有研究记录、技能入口和项目更新命令继续可用。

## 先看演示

准备 **Python 3.11 或更高版本**和 **Node.js 24 或更高版本**。演示在本机运行，无需登录模型账户，也不会调用真实模型。

```sh
git clone --depth 1 https://github.com/Aoudsung/throughline-agents.git
cd throughline-agents
python3 setup.py workbench --demo --open
```

也可以[直接下载 ZIP](https://github.com/Aoudsung/throughline-agents/archive/refs/heads/main.zip)。解压后，进入含 `setup.py` 的目录，执行最后一行即可。

演示中有一支研究团队，正在调查水质读数的变化。[预览演示首页](docs/images/workbench-overview-zh.png)。

1. 在**等你确认**里，点开校准记录的请求，看看团队为什么需要更多资料。打开请求不会改变权限。
2. 在**任务进度**里，点一下“待复核”，查看是哪项工作需要检查。打开任务可以读到完整要求和成员回复。
3. 点**新建任务 → 填入示例**，切换不同的分工方式。你可以先改草稿，确认后再保存。

右上角的 **中 / EN** 可以切换语言。手机上直接点显示的另一种语言。按 `Ctrl+C` 关闭演示服务，演示期间的修改随之清空。

[看看手机界面](docs/images/workbench-mobile.png) · [新建任务示例](docs/images/workbench-create.png) · [工作台操作指南](docs/workbench.md)

## 接入自己的项目

**第一步，安装技能。** 在刚才下载的框架目录中运行下面的命令。把 `../my-project` 换成自己的项目路径。技能需要 Python 3.11+ 和兼容的客户端。使用工作台或 Bridge 时才需要 Node.js 24+。

```sh
python3 setup.py install --project ../my-project
```

可以加 `--dry-run` 预览，或加 `--skill-only` 只安装技能。安装不会新建研究文档或数据库，也不会连接外部服务或启动后台任务。

**第二步，选择项目类型。** 打开工作台，进入**工作台设置 → 项目类型**，选好后点**保存**。新任务会采用对应的工作方式，进行中的任务保留原计划。

```sh
python3 setup.py workbench --project ../my-project --open
```

也可以在终端运行 `python3 setup.py domain --project ../my-project --set engineering`。把最后一个参数替换成下表中的项目类型。

| 项目类型 | 可以在 Codex 里这样说 | 交付时看什么 |
|---|---|---|
| 工程 `engineering` | `$throughline-engineering 修复导出文件丢失最后一行的问题。` | 原来的失败场景能否通过，已有程序能否继续读取 |
| [写作](docs/images/workbench-writing-zh.png) `writing` | `$throughline-writing 把这份笔记写成新手能照着完成的指南。` | 事实是否有据可查，读者能否照做 |
| 科研 `research` | `$throughline-research 训练预算相同时，提升还成立吗？` | 同条件下的对照结果，以及哪些证据会改变决定 |
| 通用 `general` | `$throughline-general 比较这两份方案，推荐一种并说明理由。` | 比较标准是否一致，哪条未知信息最可能影响选择 |

**第三步，在 Codex 中打开项目目录。** 不想记住多个技能名，也可以直接用 `$throughline` 加上你要的结果。

```text
$throughline 找出导出文件为什么少了最后一行。修复后用原来的输入复测，
保留现有文件格式，先不要发布。
```

之后换个会话，仍然可以从项目里保留的成果继续。

```text
$throughline 接着上次的导出修复继续，验证旧版导入工具能否读取新文件。
告诉我哪些行为变了，还有哪些场景没有测过。
```

项目可以沿用已有文档，也可以按需启用 [Throughline Memory](docs/throughline.md#use-memory-with-an-existing-brief)。打开工作台只会读取项目记录，不会启动模型。

## 什么时候需要多人协作

日常使用只要说明你希望得到什么结果。如果你知道问题卡在哪里，可以直接指定一种方式。

| 眼前的困难 | 可以这样说 | 最后看什么 |
|---|---|---|
| 现有结论可能站不住脚 | `$boost 找一个更强的解释，和这份报告的结论放在相同条件下比较。` | 独立复核找到了什么反例，修订后能否通过同样的检查 |
| 几条线索可以分开查 | `$swarm 分头核对数据划分和指标计算，有分歧就找同一条样本复算。` | 每条线索的出处、冲突原因和合并后的判断 |
| 前一步决定后续投入 | `$teamwork 先核实基线，再设计对照实验，最后独立复核结论。` | 哪些步骤已经完成，哪些需要返工，最后的建议依据什么 |

需要跨会话分工和交接时，按[连接指南](docs/mcp-setup.md)启用 Agent Bridge。真实执行需要相应服务的本地登录。自动选择推理强度、发现额外 Codex 模型需要[另行配置 Luna Router](docs/mcp-setup.md#assignment-routing)。你可以先查看计划，再决定是否执行。

<details>
<summary><strong>看一个完整例子 · 平均提高了 1.5 个百分点，为什么还要暂停？</strong></summary>

团队事先约定，平均提升至少 1 个百分点，而且每个随机种子都不能退步，才值得扩大实验。下面用一组模拟结果来判断。表中数字是候选相对基线的提升，单位为百分点。

| 训练量 | 种子 41 | 种子 42 | 种子 43 | 平均 |
|---|---:|---:|---:|---:|
| 基线的两倍 | +3.4 | +2.8 | +2.9 | +3.03 |
| 与基线相同 | +2.4 | −0.2 | +2.3 | +1.50 |

科研项目记录了竞争预测后，可以运行 `python3 setup.py focus --project ../my-project` 只读查看当前问题和受影响的工作。

等预算时，平均提升过了门槛，种子 42 却退步了。**先暂停扩跑，查清这组为什么退步。** 不受影响的数据核查可以继续。接手的人也能知道，下一份证据该解决哪个问题。

[完整演练与适用范围](docs/research-decisions.md) · [判断如何记录](skills/codex-research-orchestrator/references/research-focus.md)

</details>

## 更新已有项目

进入**项目目录**，先预览，再决定是否应用。

```sh
python3 .research-orchestrator/update.py --check
python3 .research-orchestrator/update.py
```

预览会列出目标提交和待更新文件。要安装刚刚核对过的版本，使用预览输出中带 `--revision` 的命令。直接执行第二行会重新读取 GitHub 的 `main` 分支。备份保存在 `.research-orchestrator/backups/`。

[旧项目和离线更新](docs/getting-started.md#updating-a-workspace)可以使用下载到本地的源码。维护多个项目时，可配置[手动同步命令 `cro-sync`](docs/local-sync.md)。它只在你调用时，把本地维护源同步到登记过的项目。

[了解主线的协作引擎、通信、路由、记忆和工作台](docs/throughline.md#how-the-parts-fit)

## 哪些信息会留在本机

项目类型保存在 `.throughline/`，启用后的项目记忆保存在 `.research-memory/`。协作任务和消息单独保存在 `.agent-bridge/`。工作台在本机读取这些记录。请将工作台的私密访问地址、账号配置、项目记录和数据库排除在公开提交之外。

保存任务不会调用模型。开始真实执行时，任务要求和获准使用的材料可能发送给你选择的服务。请先确认接收方和文件范围。判断一条发现是否可信，仍要核对它的依据。

| 想进一步了解 | 对应指南 |
|---|---|
| 在已有代码仓库安装，或排查技能没有出现 | [首次使用](docs/getting-started.md) · [安装说明](SETUP.md) |
| 查看进度、回答问题、暂停新任务 | [工作台](docs/workbench.md) · [接口说明](docs/workbench-api.md) |
| 接入 Codex、Claude Code 或 Antigravity | [连接指南](docs/mcp-setup.md) · [模型清单](runtimes/agent-bridge/docs/model-catalog.md) |
| 了解团队如何处理争议和反例 | [三种协作方式](docs/collaboration-modes.md) · [研究记录](docs/memory-tool.md) |
| 了解设计和验证范围 | [设计思路](docs/design.md) · [相关工作](docs/related-work.md) · [验证记录](docs/validation.md) |

由 [Aoudsung](https://github.com/Aoudsung) 维护 · [MIT 许可证](LICENSE)
