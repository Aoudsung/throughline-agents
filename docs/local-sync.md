# 手动同步 Throughline 多项目协作环境

已配置的电脑上，在任意目录运行一次即可更新。

```sh
cro-sync
```

同步只在手动调用时发生。工具从本机维护源构建，不拉取远端代码，不创建定时任务，不启动模型推理。它先列出每个目标的差异。存在更新时，在临时目录测试 Bridge 和三个解包技能，随后备份并逐文件替换。命令最后检查正在使用的共享 Router 和主控派工。重复运行时，相同的受管文件不会重写。

## 哪些内容会一起更新

| 维护源 | 发布到 |
|---|---|
| 编排器仓库的 `skills/` 和 `runtimes/agent-bridge/` | 全局 Bridge、登记项目的本地技能与运行时、编排器安装包 |
| Bridge 的计划、比较、任务分类和 Router 客户端模块 | 三个独立技能的源目录、全局技能及各自的 `.skill` 包 |
| 独立技能库的各自说明、`throughline-teamwork` 维护的公共脚本和操作说明 | 对应全局技能和包。公共部分由该库的 `tools/package.py` 分发 |
| 已安装的 `~/.codex/luna-router/` | 所有调用方共享同一服务。同步更新客户端，并用 `doctor` 检查当前服务 |

修改时请优先改维护源。只改全局安装或某个项目副本，会被视为本地修改。若新发布内容与该修改不一致，工具会列出冲突路径并在写入前停止。先把要保留的修改合入维护源，再同步。用户自主维护的文档、角色卡、数据库、协作者限制、MCP 配置与未托管文件保留原状。默认模板有变化时，工具只更新内置模板及变更提示。项目内已经进行的对话可能保留旧技能说明，新会话会重新加载。

## 技能更名

从 1.11.0 起，三个技能目录和独立包使用 `throughline-boost`、`throughline-swarm`、`throughline-teamwork`。全局每个模式只安装一份带独立记录工具的技能，项目安装使用同名项目技能。旧短命令和 `codex_` 名称仍可交给 Bridge 解析。应使用新版目录名引用文件路径。升级仅移除与上一份托管快照完全一致的旧目录。自定义副本保留原状。

## 登记范围

旧配置里的仓库目录、安装包文件名和 `cro-sync` 命令继续可用。旧的 `.throughline/domain.json` 保留原样。1.9.0 起，选题从 `$throughline` 开始。只有登记范围内、与上次发布快照完全一致的旧版通用、写作和工程技能会退出安装。自行添加或改过的文件会保留。

本机清单为 `~/.config/cro-sync/targets.json`。只填写用户目录内的真实路径。新项目先安装同一来源的框架，再将路径加入 `projects`。移除登记会保留该项目的安装。移走的项目、单独删除的安装记录或指向其他位置的链接会阻止发布，便于先确认项目去向。冻结快照、临时试用目录和备份无需登记。

```json
{
  "portable": "~/Documents/codex-collaboration-skills",
  "archives": ["~/Documents/throughline-agents/dist/throughline-agents.zip"],
  "projects": [
    {"path": "~/Documents/my-research"},
    {"path": "~/Documents/static-project", "static_only": true}
  ]
}
```

`static_only` 只复制从维护源准备好的文件，不生成项目文档差异。所有项目都不会执行目标项目的脚本。首次建档时，`install_missing` 可用于明确允许的空安装位置，只补齐技能、运行时和安装元数据，不初始化研究库。后续安装记录缺失会停止发布。

## 检查与恢复

公开仓库和安装包只分发 Luna Router 客户端。独立服务、模型目录、桌面配置和运行记录应保留在本机。Bridge 生成发布清单和 `cro-sync` 收集源文件时会检查这些内容。发布前可从仓库根目录运行 `python3 -IB runtimes/agent-bridge/scripts/distribution_guard.py`，核对 Git 暂存区中的实际文件。检查只读暂存内容，不访问本机 Router。Git 本地钩子不会随克隆安装。

- `cro-sync --check` 只预览文件。退出码 0 表示一致，1 表示有差异，2 表示构建、路径或冲突问题。正常同步退出码 3 表示文件已就位，但在线 Router 自检尚未通过。
- 每次有写入时，在 `~/.codex/backups/cro-sync-日期-时间-微秒/` 保存变更前后的受管文件。最近一次成功同步的文件基线放在 `~/.local/share/cro-sync/last.zip`。保留这些文件可用于检测后续差异。
- 写入报错会尝试按相反顺序还原。若进程被强制终止，或需要撤销，可用 `cro-sync --check --rollback 备份目录名` 预览，再用同一入口的 `--rollback 备份目录名` 恢复。请使用命令打印的目录末段。恢复会检查发布后发生的新改动，发现冲突即停止。恢复范围限于文件，不重启服务，也不修改研究数据。

## 维护者首次配置

普通单项目安装只需 `setup.py`。维护多个项目时，在 macOS 或 Linux 用户目录中保留一份可信的框架源码，准备 Python 3.11+ 和 Node.js 24+。将 `tools/cro_sync.py` 作为 `cro-sync` 放进用户的 PATH，建议用指向原脚本的符号链接。脚本按自身真实位置找到维护源。

**从公开仓库开始。** 在用户目录下创建 `~/.config/cro-sync/targets.json`，将示例路径换成你自己的真实路径。先用同一份源码安装目标项目，再登记。下面的配置只管理登记项目和 ZIP，无需全局技能、独立技能库或 Router。

```json
{
  "projects_only": true,
  "archives": ["~/Documents/throughline-agents/dist/throughline-agents.zip"],
  "projects": [{"path": "~/Documents/my-research"}]
}
```

**同步全局安装。** 如需同时发布全局 Bridge 和三个独立包，使用上文含 `portable` 的完整配置。该选项依赖另行维护的独立技能源码、其 `tools/package.py` 和 `tests/portable.py`、可用的共享 Luna Router，以及指向本仓库主技能的全局挂载。全局模式还会检查本机 Router。仓库不含个人登记清单或账户设置。

首次接管有差异的既有安装时，用 `cro-sync --check --adopt` 预览，核对本地改动后用 `cro-sync --adopt` 建档。已有基线时不能再次接管。日常更新只需文首的一条命令。
