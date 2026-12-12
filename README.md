# Codex Research Orchestrator

**English** · [简体中文](README.zh-CN.md)　|　[Try the demo](#try-the-demo) · [Install](#start-a-project) · [Update](#update-an-existing-project) · [Changelog](CHANGELOG.md)

Keep a research project going across Codex conversations. Save the question, the evidence behind a decision, and what would change your mind. When you return, pick up the investigation from those records.

> **“Our model scored three points higher. Should we spend another week training it?”**
>
> A useful first check is whether both models trained on the same amount of data. If the new model saw twice as many examples, compare earlier checkpoints before committing more compute.

The local workbench shows what the team is investigating, which decisions need you, and where to find the original evidence. The example below uses fictional sensor readings.

[![Research desk with a research question, three decisions to review, task progress, updates and findings](docs/images/workbench-overview.png)](docs/workbench.md)

## Try the demo

You need **Python 3.11+** and **Node.js 24+**. The demo runs locally with sample data. It needs no provider account and makes no model calls.

```sh
git clone --depth 1 https://github.com/Aoudsung/codex-research-orchestrator.git
cd codex-research-orchestrator
python3 setup.py workbench --demo --open
```

Prefer a [ZIP download](https://github.com/Aoudsung/codex-research-orchestrator/archive/refs/heads/main.zip)? Extract it and run the last command from the folder containing `setup.py`.

1. Open **Needs your input** to see why the team is asking for access to a calibration log. Reviewing the question makes no changes.
2. Select a status under **Task progress** to see those tasks. Open one to read the original brief and replies.
3. Choose **New task → Fill in an example**. Try different ways of dividing the work. You can edit the draft before saving.

Use **中 / EN** in the top bar to change language. Stop the demo with `Ctrl+C` to discard its changes. [Workbench guide](docs/workbench.md) · [Mobile preview](docs/images/workbench-mobile.png)

## Start a project

For research in Codex, you need Codex and Python 3.11+. Node.js is only needed for the workbench and Agent Bridge. You can start with one investigator.

**1. Install into your research folder.** From the framework checkout, run the following command. Replace `../my-research` with an existing project or a new directory.

```sh
python3 setup.py install --project ../my-research
```

This installs the research skill, three collaboration skills and the local Bridge files. It leaves accounts, host connections and background services alone. Use `--dry-run` to preview the files or `--skill-only` to omit the runtime.

**2. Open the research folder in Codex.** Try a request like this, adapted to your files.

```text
Use $codex-research-orchestrator to decide whether the new model is worth a larger run.
Read the training logs and compare the settings first. Do not start training.
Tell me what the evidence supports, what could change the decision,
and the smallest check that would settle it. Save the decision and its sources.
```

**3. Continue in a new conversation.** Give Codex the new information and the decision you need.

```text
The matched checkpoints are available now. Revisit the decision.
Which conclusions changed? What can continue, and what should we stop?
```

Once you've recorded a decision with competing predictions, run `python3 setup.py focus --project ../my-research` from the framework checkout to see the open question and affected work. This is a read-only view. It cannot infer decisions from an old chat or start an experiment.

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

The matched result clears the average threshold. Seed 42 fails the second condition. **Hold the larger run and inspect that seed.** An independent data audit can continue. A later reviewer can see exactly which observation would justify reopening the decision.

[Research example and limits](docs/research-decisions.md) · [Decision record format](skills/codex-research-orchestrator/references/research-focus.md)

</details>

## Update an existing project

From the **research folder**, preview the update and then apply it when ready.

```sh
python3 .research-orchestrator/update.py --check
python3 .research-orchestrator/update.py
```

The preview reports the candidate commit and changed files. Use the printed `--revision` command to install that exact commit. The unpinned command checks GitHub `main` again. Backups go to `.research-orchestrator/backups/`.

For [older projects or offline updates](docs/getting-started.md#updating-a-workspace), use a local checkout. If you maintain multiple registered projects, [`cro-sync`](docs/local-sync.md) publishes your local source to those projects when you run it.

## What stays local

Research decisions live in `.research-memory/`. The optional Bridge stores assignments and messages separately in `.agent-bridge/`. The workbench reads these records on your computer. Keep the private workbench URL, account settings, project records and databases out of public commits.

Saving a task does not call a provider. Starting a real assignment can send its brief and permitted material to the selected provider. Check the recipient and file scope first. Open the source behind a finding before relying on it.

| I want to… | Read |
|---|---|
| Install in an existing codebase or diagnose a missing skill | [Getting started](docs/getting-started.md) · [Setup guide](SETUP.md) |
| View tasks, review a result or pause new work | [Workbench](docs/workbench.md) · [API](docs/workbench-api.md) |
| Connect Codex, Claude Code or Antigravity | [Connection guide](docs/mcp-setup.md) · [Model catalog](runtimes/agent-bridge/docs/model-catalog.md) |
| Understand how the team handles disagreement | [Collaboration examples](docs/collaboration-modes.md) · [Memory commands](docs/memory-tool.md) |
| Explore the design or verify its limits | [Design](docs/design.md) · [Related work](docs/related-work.md) · [Verification](docs/validation.md) |

Maintained by [Aoudsung](https://github.com/Aoudsung) · [MIT License](LICENSE)
