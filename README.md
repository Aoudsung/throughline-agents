# Throughline

**English** · [简体中文](README.zh-CN.md)　|　[Try the demo](#try-the-demo) · [Install](#start-a-project) · [Update](#update-an-existing-project) · [Changelog](CHANGELOG.md)

**Find a scientific question worth pursuing and a first experiment that can change your mind.**

Throughline is an open-source framework for multi-agent research. Start with a field, an unexpected observation or a paper you think leaves room for improvement. Agents investigate prior work, examine anomalies and derive competing explanations independently. The team develops the strongest direction into a proposal that explains what could advance the field, why it matters and how to test it.

```text
$throughline Our model only improves on long sequences. We think it has
better memory, but it also saw more long examples during training.
Use our papers and logs to find a promising research direction.
Run any small checks you can and recommend one decisive experiment.
```

[![Throughline research workspace showing a question, a sample proposal and its supporting work](docs/images/workbench-overview.png)](docs/workbench.md)

**Expect a direct answer in the conversation.** The team prioritizes the significance of the question, originality of the advance, rigor of the argument and the power of the experiment to distinguish explanations. You get the conclusion, its evidence and a reproducible check. Extra PDFs, HTML pages, slides and visualizations require an explicit request for the current task. Necessary research code, data and records remain in scope.

## What if someone has already done it?

Suppose a team finds a paper showing that more long examples improve performance. That result suggests a stronger control and a new question. **With the same examples and training budget, does their order change how well a model uses distant information?**

| Line of inquiry | How it changes the proposal |
|---|---|
| Closest paper and implementation | Check whether the authors varied the order or just the amount of training data. If they tested both, identify the assumptions behind their result. |
| Training logs and failure cases | Match checkpoints by exposure to long examples. If the gain disappears, investigate the sampling schedule itself. |
| Competing explanations | A pure exposure account predicts no effect of order at matched exposure. A memory account predicts a larger effect on tasks that require distant context. |
| First experiment | Change the order while holding the examples, compute and evaluation fixed. Include tasks that require only recent inputs to check whether the effect is specific to long-range dependencies. |

This is a hypothetical example. An order effect alone would still leave other training effects to investigate. **A prior success establishes what has been achieved. Its assumptions suggest where to push further.** [Read the discovery guide](skills/throughline/references/discovery.md)

## Try the demo

With **Python 3.11+** and **Node.js 24+**, explore a fictional estuary monitoring project locally. No model account is needed.

```sh
git clone --depth 1 https://github.com/Aoudsung/throughline-agents.git
cd throughline-agents
python3 setup.py workbench --demo --open
```

You can also [download the ZIP](https://github.com/Aoudsung/throughline-agents/archive/refs/heads/main.zip), extract it and run the last command from the folder containing `setup.py`.

1. Select **Try the comparison with four readings**. Omit low readings, then restore them and add an instrument offset. Both means are 12. Why do the paired differences disagree? [See the comparison](docs/images/workbench-probe.png)
2. Choose **Explore research ideas**. Enter a question and optionally add sources or constraints. Preview the request the team would receive. [See the form](docs/images/workbench-discover.png)
3. Open **Findings** to trace a claim to its source. Use **中 / EN** to switch languages. Press `Ctrl+C` to stop the demo and discard its changes.

If the reference is only available twice a day, when should you measure? [See how three agents helped develop a stronger sampling strategy](docs/throughline.md#a-counterexample-that-improves-the-proposal), with a check you can rerun locally.

## Start a project

From the framework checkout, replace `../my-project` with your research folder.

```sh
python3 setup.py install --project ../my-project
```

Installation requires Python 3.11+. Add `--dry-run` to preview or `--skill-only` to omit the runtime. Installation creates no research database, research documents, provider connections or background jobs.

**To start the investigation**, open your project in Codex and type `$throughline` followed by your question. Use `$throughline-research` for an established investigation, experiment or proof. For persistent teams or additional hosts such as Claude Code and Antigravity, [connect Bridge](docs/mcp-setup.md).

**To inspect a plan first**, use the full bundle with Node.js 24+.

```sh
python3 setup.py discover --project ../my-project "Can we relax the requirement for complete observations?"
python3 setup.py workbench --project ../my-project --open
```

`discover` only previews the plan. Saving a team request in the workspace records it for the project Lead. Research starts when an authorized host runs the assignments. [Getting started](docs/getting-started.md) · [Mobile preview](docs/images/workbench-mobile.png)

## Choose how the team works

A question is enough to begin. Ask for a specific mode when you want to shape the collaboration.

| Aim | Example request in Codex |
|---|---|
| **Boost** · Strengthen one idea | `$throughline-boost Find the strongest counterexample to this proposal. Revise the mechanism and retest it on the same case.` |
| **Swarm** · Reconcile independent checks | `$throughline-swarm Check training exposure, leakage and metric definitions independently. Resolve disagreements from the original records.` |
| **Teamwork** · Let one result guide the next step | `$throughline-teamwork Verify the baseline, then design a matched control. If the mechanism fails, develop a rival explanation for the same question.` |

[Collaboration examples](docs/collaboration-modes.md) · [Revising a decision](docs/research-decisions.md) · [Memory commands](docs/memory-tool.md)

**Teamwork scales with the evidence.** Ask `$throughline-teamwork` to use a large team for a broad investigation. Independent questions run together as host resources permit. Shared inputs and causal dependencies stay ordered. [How capacity and verification work](docs/throughline.md#adaptive-teams)

## Update an existing project

For multiple registered projects, run [`cro-sync`](docs/local-sync.md) when you want to publish your local source. It backs up managed changes and runs only on demand.

To use native Codex in one project, run `cro-sync disable --project .` there and open a new session. Use `enable` to resume or `uninstall` to remove the local framework. All three preserve research data and native multi-agent support. [Preview and recovery](docs/local-sync.md#只调整一个项目)

For a standalone installation, run these commands in the **project folder**. The first previews changes. The second installs from GitHub `main`.

```sh
python3 .research-orchestrator/update.py --check
python3 .research-orchestrator/update.py
```

Use the printed `--revision` command to apply the exact previewed commit. The [migration guide](docs/throughline.md#upgrading-from-codex-research-orchestrator) covers older projects, local customizations and offline updates. Existing research records and `$codex-research-orchestrator` remain available.

## What stays local

The workbench listens on your computer. Keep its private URL, account settings, project records and databases out of public commits. Dispatching real work can send the brief and permitted material to the selected provider. Distinguish measured results, proposed tests and unverified novelty claims when reviewing a recommendation.

[Setup](SETUP.md) · [Workspace](docs/workbench.md) · [API](docs/workbench-api.md) · [Assignment routing](docs/mcp-setup.md#assignment-routing) · [Design](docs/design.md) · [Related work](docs/related-work.md) · [Verification](docs/validation.md)

Maintained by [Aoudsung](https://github.com/Aoudsung) · [MIT License](LICENSE)
