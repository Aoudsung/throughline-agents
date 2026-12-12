# Throughline

**English** · [简体中文](README.zh-CN.md)　|　[Try the demo](#try-the-demo) · [Install](#start-a-project) · [Update](#update-an-existing-project) · [Changelog](CHANGELOG.md)

**Many agents. One shared purpose.**

Throughline is an open-source framework for coordinating AI agents across sessions. Keep the goal, the latest work and the reasons behind each decision together, so a new contributor can pick up where the last one stopped.

Use it to ship a fix, edit a draft, investigate a result or compare options. Codex is the primary host. You can connect Claude Code and Antigravity through the optional Bridge.

[![Throughline Workspace showing three suggested first steps for a software project](docs/images/workbench-engineering.png)](docs/workbench.md)

**Already using Codex Research Orchestrator?** [Upgrade in place](docs/throughline.md#upgrading-from-codex-research-orchestrator). Your existing research records, skill commands and project updater still work.

## Try the demo

You need **Python 3.11+** and **Node.js 24+**. The demo runs locally with sample data. It needs no provider account and makes no model calls.

```sh
git clone --depth 1 https://github.com/Aoudsung/throughline-agents.git
cd throughline-agents
python3 setup.py workbench --demo --open
```

Prefer a [ZIP download](https://github.com/Aoudsung/throughline-agents/archive/refs/heads/main.zip)? Extract it and run the last command from the folder containing `setup.py`.

The demo is a fictional research team investigating a change in water quality. [Preview its workspace](docs/images/workbench-overview.png).

1. Open **Needs your input** to see why the team is asking for access to a calibration log. Reviewing the question makes no changes.
2. Select a status under **Task progress** to see those tasks. Open one to read the original brief and replies.
3. Choose **New task → Fill in an example**. Try different ways of dividing the work. You can edit the draft before saving.

Use **中 / EN** in the top bar to change language. Stop the demo with `Ctrl+C` to discard its changes. [Workbench guide](docs/workbench.md) · [Mobile preview](docs/images/workbench-mobile.png)

## Start a project

**1. Install the skills.** From the checkout, replace `../my-project` with your project folder. The skills need Python 3.11+ and a compatible host. Node.js 24+ is needed for the workspace and Bridge.

```sh
python3 setup.py install --project ../my-project
```

Use `--dry-run` to preview the installation or `--skill-only` to skip the runtime. Installation creates no research documents, database, provider connections or background jobs.

**2. Pick the kind of work.** Open the local workspace and choose **Settings → Project type → Save**. The type guides new tasks. Existing assignments keep their original plan.

```sh
python3 setup.py workbench --project ../my-project --open
```

Prefer the terminal? Set a type with `python3 setup.py domain --project ../my-project --set engineering`. The [project guide](docs/throughline.md) covers the defaults for older installations.

| Project type | Example request in Codex | What to verify |
|---|---|---|
| Engineering | `$throughline-engineering Fix the export that drops the final row.` | Replay the failing export and check existing callers. |
| [Writing](docs/images/workbench-writing.png) | `$throughline-writing Turn these notes into a guide for a first-time user.` | Check the claims against their sources and walk through the instructions. |
| Research | `$throughline-research Does the gain hold at the same training budget?` | Compare matched checkpoints and state what changes the decision. |
| General | `$throughline-general Compare these two proposals and recommend one.` | Apply the same criteria, identify tradeoffs and name the decisive uncertainty. |

**3. Open the project folder in Codex.** You can also start with just `$throughline` and a goal.

```text
$throughline Find out why export drops the last row. Fix it and repeat
the failing case. Preserve the current format. Do not publish a release.
```

When the work continues in another session, point it to the saved result.

```text
$throughline Continue from the export fix. Check that the old importer
still reads the new file. Tell me what changed and what remains untested.
```

The project can use existing files or [Throughline Memory](docs/throughline.md#use-memory-with-an-existing-brief). The local workspace helps you inspect the work and its sources. Opening it never launches a model.

## Choose how the work runs

Describe the outcome in ordinary language, or ask for a mode when you know what kind of help you want.

| Situation | Ask Codex | What you should get |
|---|---|---|
| One conclusion is in doubt | `$boost Check whether the recommendation survives a stronger alternative.` | A candidate, an independent challenge and the result of retesting any revision. |
| Different checks can run together | `$swarm Check the data split and the metric calculation independently.` | Separate findings reconciled into one answer, with conflicts and missing evidence identified. |
| One decision affects later work | `$teamwork Audit the baseline, design a fair comparison, then review the result.` | A plan with dependencies, a check at each research stage and a review of the final result. |

For sustained team runs, connect an authorized [Agent Bridge](docs/mcp-setup.md). The provider you choose needs its own local login. Automatic effort selection and discovery of additional Codex models use a [separate Luna Router installation](docs/mcp-setup.md#assignment-routing). You can inspect a plan before launching any worker.

<details>
<summary><strong>Worked example · When a higher score is not enough</strong></summary>

A team agreed to scale up only if the average improvement reached one percentage point and no seed regressed. Here are the results from a synthetic comparison, in percentage points relative to the baseline.

| Training budget | Seed 41 | Seed 42 | Seed 43 | Average |
|---|---:|---:|---:|---:|
| Twice the baseline | +3.4 | +2.8 | +2.9 | +3.03 |
| Same as the baseline | +2.4 | −0.2 | +2.3 | +1.50 |

For research projects with recorded predictions, `python3 setup.py focus --project ../my-project` shows the current question and affected work without launching an experiment.

The matched result clears the average threshold. Seed 42 fails the second condition. **Hold the larger run and inspect that seed.** An independent data audit can continue. A later reviewer can see exactly which observation would justify reopening the decision.

[Research example and limits](docs/research-decisions.md) · [Decision record format](skills/codex-research-orchestrator/references/research-focus.md)

</details>

## Update an existing project

From the **project folder**, preview the update and then apply it when ready.

```sh
python3 .research-orchestrator/update.py --check
python3 .research-orchestrator/update.py
```

The preview reports the candidate commit and changed files. Use the printed `--revision` command to install that exact commit. The unpinned command checks GitHub `main` again. Backups go to `.research-orchestrator/backups/`.

For [older projects or offline updates](docs/getting-started.md#updating-a-workspace), use a local checkout. If you maintain multiple registered projects, [`cro-sync`](docs/local-sync.md) publishes your local source to those projects when you run it.

[Throughline Core, Bridge, Router, Memory and Workspace](docs/throughline.md#how-the-parts-fit)

## What stays local

Throughline Memory uses `.research-memory/`. The project type lives in `.throughline/`. The optional Bridge stores assignments and messages separately in `.agent-bridge/`. The workbench reads these records on your computer. Keep the private workbench URL, account settings, project records and databases out of public commits.

Saving a task does not call a provider. Starting a real assignment can send its brief and permitted material to the selected provider. Check the recipient and file scope first. Open the source behind a finding before relying on it.

| I want to… | Read |
|---|---|
| Install in an existing codebase or diagnose a missing skill | [Getting started](docs/getting-started.md) · [Setup guide](SETUP.md) |
| View tasks, review a result or pause new work | [Workbench](docs/workbench.md) · [API](docs/workbench-api.md) |
| Connect Codex, Claude Code or Antigravity | [Connection guide](docs/mcp-setup.md) · [Model catalog](runtimes/agent-bridge/docs/model-catalog.md) |
| Understand how the team handles disagreement | [Collaboration examples](docs/collaboration-modes.md) · [Memory commands](docs/memory-tool.md) |
| Explore the design or verify its limits | [Design](docs/design.md) · [Related work](docs/related-work.md) · [Verification](docs/validation.md) |

Maintained by [Aoudsung](https://github.com/Aoudsung) · [MIT License](LICENSE)
