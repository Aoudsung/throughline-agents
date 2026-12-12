# Throughline · 主线

Throughline keeps a shared outcome visible when contributors, methods or sessions change. A project type determines the checks that matter for a deliverable. A collaboration mode determines how the work is divided. You can use either independently.

## Pick a project type

Use **Settings → Project type → Save** in a live workspace or run the following commands from the checkout. Replace the example project path with your own.

```sh
python3 setup.py domain --project ../my-project
python3 setup.py domain --project ../my-project --set engineering
```

The first command reads the current selection. The second saves `{"domain":"engineering"}` in `.throughline/domain.json`. You can use `general`, `engineering`, `writing` or `research`. To switch, repeat the second command with another value. The demo stays in research mode.

| Project type | Skill | What a Teamwork reviewer checks |
|---|---|---|
| General | [`$throughline-general`](../skills/throughline-general/SKILL.md) | Whether the recommendation meets the constraints, survives counterexamples and follows from the evidence |
| Engineering | [`$throughline-engineering`](../skills/throughline-engineering/SKILL.md) | Whether the original case now works, affected callers stay compatible and changes to stored state are recoverable |
| Writing | [`$throughline-writing`](../skills/throughline-writing/SKILL.md) | Whether the intended reader can use the draft, and whether facts, quotes and commitments remain accurate |
| Research | [`$throughline-research`](../skills/throughline-research/SKILL.md) | Which competing prediction the observation supports, whether the comparison was fair and which action changes |

A saved type applies to new Bridge tasks. A running task keeps the type recorded at creation. Explicit execution routes and specialized proof or review requests can override default planning. Changing a type does not authorize new file access, change account bindings or start an agent.

Without a saved type, the workspace recognizes older research projects from `controls.md` or `.research-memory/` and uses a general presentation elsewhere. The [main skill](../skills/throughline/SKILL.md) can infer the task from the request. Bridge keeps its historical intake checks until a type is explicitly saved. For a non-research project, choose a type before the first team run. Explicit project restrictions still apply.

## How the parts fit

| Component | Responsibility | Entry point |
|---|---|---|
| Throughline Core | Task state, dependencies, modes and acceptance | [Planning rules](../runtimes/agent-bridge/src/domain/collaboration-playbook.mjs) |
| Throughline Bridge | Connect authorized hosts and preserve handoffs | [MCP setup](mcp-setup.md) |
| Throughline Router | Select an authorized model and effort for one assignment | [Model catalog](../runtimes/agent-bridge/docs/model-catalog.md) |
| Throughline Memory | Store decisions, sources, dependencies and revisions | [Memory guide](memory-tool.md) |
| Throughline Workspace | Review decisions, tasks, messages and evidence locally | [Workspace guide](workbench.md) |

Codex is the primary skill host. Claude Code and Antigravity connections are optional. Automatic effort selection uses an external Luna Router. Message forwarding in Workspace has its own setting.

## Use memory with an existing brief

When your project already has an approved source of truth, use it directly. For example, a writing project with a `brief.md` can opt into local memory. From the checkout, run these commands only when you want to create that database.

```sh
python3 setup.py domain --project ../my-project --set writing
python3 setup.py memory --project ../my-project -- init --control brief.md
python3 setup.py memory --project ../my-project -- search "audience"
```

This reuses the existing SQLite format. It creates no research charter or experiment plan. An existing database keeps its original control files. For a research investigation, use the [research decision guide](research-decisions.md).

## Upgrading from Codex Research Orchestrator

The GitHub project is now [Aoudsung/throughline-agents](https://github.com/Aoudsung/throughline-agents). Existing installations keep their data and update paths. If you cloned the old repository, point that checkout at the new address with `git remote set-url origin https://github.com/Aoudsung/throughline-agents.git`.

- `$codex-research-orchestrator` still opens the research workflow. `$boost`, `$swarm` and `$teamwork` retain their names.
- `.research-orchestrator/update.py` and the existing installation receipt remain valid. The new installed CLI is `.agents/skills/throughline/scripts/throughline.py`. Both use the same installer and project data.
- Keep `.agent-bridge/`, `.research-memory/`, `.research-orchestrator/`, `.throughline/` and host settings private. Leave existing MCP tool names, project paths and databases in place.
- The optional [manual publisher](local-sync.md) still uses `cro-sync`. A repository rename alone does not update installed copies.

If an old updater cannot reach the previous download address, extract the [current ZIP](https://github.com/Aoudsung/throughline-agents/archive/refs/heads/main.zip). From the extracted folder, use `python3 setup.py update --project ../my-project --source . --check` to preview and remove `--check` to apply. Inspect the reported backup and any locally customized skills.
