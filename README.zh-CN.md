# Codex Research Orchestrator

[English](README.md) · **简体中文**　|　[先看演示](#先看演示) · [接入自己的项目](#接入自己的项目) · [更新已有项目](#更新已有项目) · [版本记录](CHANGELOG.md)

让 Codex 接着上次的研究做下去。把关键问题、判断依据和改变决定的条件留在项目里。下次打开新会话，团队就能沿着证据继续查。

> **“新模型高了三个点，值得再花一周时间训练吗？”**
>
> 先核对两次训练用了多少数据。如果新模型多看了一倍样本，就先找已有的等预算检查点。用现成日志做一次公平比较，可能就能决定下一周的算力该花在哪里。

打开工作台，可以看到团队正在研究什么、哪些事情等你决定，以及每条发现背后的原始材料。下图是用虚构数据搭建的河口观测项目。

[![研究工作台，首页显示研究问题、等你确认的事项、任务进度和最新发现](docs/images/workbench-overview-zh.png)](docs/workbench.md)

## 先看演示

准备 **Python 3.11 或更高版本**和 **Node.js 24 或更高版本**。演示在本机运行，无需登录模型账户，也不会调用真实模型。

```sh
git clone --depth 1 https://github.com/Aoudsung/codex-research-orchestrator.git
cd codex-research-orchestrator
python3 setup.py workbench --demo --open
```

也可以[直接下载 ZIP](https://github.com/Aoudsung/codex-research-orchestrator/archive/refs/heads/main.zip)。解压后，进入含 `setup.py` 的目录，执行最后一行即可。

1. 在**等你确认**里，点开校准记录的请求，看看团队为什么需要更多资料。打开请求不会改变权限。
2. 在**任务进度**里，点一下“待复核”，查看是哪项工作需要检查。打开任务可以读到完整要求和成员回复。
3. 点**新建任务 → 填入示例**，切换不同的分工方式。你可以先改草稿，确认后再保存。

右上角的 **中 / EN** 可以切换语言。手机上直接点显示的另一种语言。按 `Ctrl+C` 关闭演示服务，演示期间的修改随之清空。

[看看手机界面](docs/images/workbench-mobile.png) · [新建任务示例](docs/images/workbench-create.png) · [工作台操作指南](docs/workbench.md)

## 接入自己的项目

使用 Codex 和 Python 3.11+ 就可以开始研究。使用浏览器工作台或 Agent Bridge 时才需要 Node.js 24+。一个人也可以先把问题查清楚。

**第一步，把技能装到研究目录。** 在刚才下载的框架目录中运行下面的命令。把 `../my-research` 换成你的项目路径，可以是已有代码仓库，也可以是新目录。

```sh
python3 setup.py install --project ../my-research
```

安装会复制科研主技能、三种协作技能和本地 Bridge 文件。它不会登录账号、连接其他成员或启动后台服务。想先看会改动哪些文件，可以加 `--dry-run`。只需要技能时加 `--skill-only`。

**第二步，在 Codex 中打开你的研究目录。** 把下面这段改成你手上的实际问题。

```text
用 $codex-research-orchestrator 帮我判断新模型是否值得扩大训练规模。
先读已有训练日志，核对两次实验的设置，不要启动新训练。
告诉我目前能确定什么，什么证据会让我改变决定，
以及最省成本的验证方式。把这次判断和依据记在项目里。
```

**第三步，有了新证据就接着问。** 换一个会话也可以。

```text
同等训练量的检查点已经补齐。请重新判断是否值得扩跑。
哪些结论变了？哪些工作可以继续，哪些应该停下来？
```

当团队把不同解释、各自的预测和对应决定记入项目后，可以在框架目录运行 `python3 setup.py focus --project ../my-research`，查看当前问题和受影响的工作。这条命令只读取已有记录，不会猜测旧对话里的决定，也不会启动实验。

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

等预算时，平均提升过了门槛，种子 42 却退步了。**先暂停扩跑，查清这组为什么退步。** 不受影响的数据核查可以继续。接手的人也能知道，下一份证据该解决哪个问题。

[完整演练与适用范围](docs/research-decisions.md) · [判断如何记录](skills/codex-research-orchestrator/references/research-focus.md)

</details>

## 更新已有项目

进入**研究项目目录**，先预览，再决定是否应用。

```sh
python3 .research-orchestrator/update.py --check
python3 .research-orchestrator/update.py
```

预览会列出目标提交和待更新文件。要安装刚刚核对过的版本，使用预览输出中带 `--revision` 的命令。直接执行第二行会重新读取 GitHub 的 `main` 分支。备份保存在 `.research-orchestrator/backups/`。

[旧项目和离线更新](docs/getting-started.md#updating-a-workspace)可以使用下载到本地的源码。维护多个项目时，可配置[手动同步命令 `cro-sync`](docs/local-sync.md)。它只在你调用时，把本地维护源同步到登记过的项目。

## 哪些信息会留在本机

研究结论和证据保存在 `.research-memory/`。协作任务和消息单独保存在 `.agent-bridge/`。工作台在本机读取这些记录。请将工作台的私密访问地址、账号配置、项目记录和数据库排除在公开提交之外。

保存任务不会调用模型。开始真实执行时，任务要求和获准使用的材料可能发送给你选择的服务。请先确认接收方和文件范围。判断一条发现是否可信，仍要核对它的依据。

| 想进一步了解 | 对应指南 |
|---|---|
| 在已有代码仓库安装，或排查技能没有出现 | [首次使用](docs/getting-started.md) · [安装说明](SETUP.md) |
| 查看进度、回答问题、暂停新任务 | [工作台](docs/workbench.md) · [接口说明](docs/workbench-api.md) |
| 接入 Codex、Claude Code 或 Antigravity | [连接指南](docs/mcp-setup.md) · [模型清单](runtimes/agent-bridge/docs/model-catalog.md) |
| 了解团队如何处理争议和反例 | [三种协作方式](docs/collaboration-modes.md) · [研究记录](docs/memory-tool.md) |
| 了解设计和验证范围 | [设计思路](docs/design.md) · [相关工作](docs/related-work.md) · [验证记录](docs/validation.md) |

由 [Aoudsung](https://github.com/Aoudsung) 维护 · [MIT 许可证](LICENSE)
