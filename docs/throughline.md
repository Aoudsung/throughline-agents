# Throughline · 主线

Throughline helps scientists develop a research proposal from a field, a paper or an unexpected observation. The [discovery skill](../skills/throughline/SKILL.md) coordinates the search. The [research skill](../skills/throughline-research/SKILL.md) continues a selected investigation.

## From a question to a proposal

Ask `$throughline` about the most promising unexplained result in your notes. Mention a budget, unavailable sources or an important baseline if you have one. The Lead can use the original request as its mandate for authorized work.

1. Separate readers inspect prior work, anomalies and mechanisms. They receive the original question and permitted sources, with room to disagree.
2. A synthesis identifies the questions whose answers could change a scientific conclusion. It combines equivalent ideas and asks how to improve on the strongest result.
3. New readers examine significance and originality, reconstruct competing explanations under matched conditions and run an inexpensive check where feasible.
4. A recommendation links the strongest idea to evidence and explains the next test. The Lead checks the decisive claim and strongest objection at their sources. When a mechanism fails, the team uses that failure to derive a replacement prediction.

For example, a bound that already holds for independent observations suggests asking how much dependence it tolerates. Constructing a dependent counterexample narrows the next question to the weakest assumption that restores the bound. A proof, a measured observation and a conjecture should stay distinguishable.

## A counterexample that improves the proposal

The demo compares a sensor against a reliable reference. We asked three separate agent sessions to examine a hypothetical extension. A sensor has a +2 offset over three consecutive slots in a 12-slot day. Two reference checks are allowed. A detection requires a simultaneous reading while the offset is active. There are no advance signals. The episode and missing readings are fixed before the team randomly chooses a pair of times.

One agent proposed choosing two slots uniformly from 3, 6, 9 and 12. Another pointed out the need for a usable pair. A third compared average and worst-case detection. Their combined findings reveal a flaw. If the episode covers slots 1–3 and reading 3 is lost, the grid misses every time. The Lead derived a different policy. Choose a start uniformly from slots 1–6 and take the second reading six slots later.

| Worst-case probability of detection | Three readings left | Two left | One left | None |
|---|---:|---:|---:|---:|
| Fixed slots 3 and 9 | 0 | 0 | 0 | 0 |
| Random pair from the four grid slots | 1/2 | 0 | 0 | 0 |
| Random pair from all 12 slots | 30/66 | 21/66 | 11/66 | 0 |
| Random start and six-slot separation | 1/2 | 1/3 | 1/6 | 0 |

Each retained slot in a three-slot window corresponds to a different start in the last policy. With two retained slots, this gives 2/6. To see the upper bound, partition the day into six disjoint adjacent pairs. Each pair could be the only two retained readings of an episode. Two checks can cover at most two pairs, so at least one pair has coverage probability at most 2/6.

The objective matters. A fixed pair at 3 and 9 detects six of the ten complete windows, a higher average for uniform starts. The guarantee also depends on the gaps being fixed before sampling. **What if taking a reference reading makes a dropout more likely?** A follow-up could compare preselected pairs with a second check that adapts to a failed first reading, accounting for the extra information each policy uses.

This is a constructed example. Field performance and priority in the literature remain open. [Reproduce the finite comparison](../runtimes/agent-bridge/test/test-discovery-example.mjs) by running `node --test runtimes/agent-bridge/test/test-discovery-example.mjs` from the checkout.

## What changes the decision

For a registered research question, the Lead may use `probe.impact` to describe the scientific conclusion at stake. Such questions take priority in `focus` over routine work with many dependents. Other evidence holds and rechecks stay visible. No additional form is required from the user.

The default is an inline answer with evidence and a reproducible check. An old request for a report stays with that task. A PDF or HTML source may contain decisive evidence without creating any obligation to generate another file.

In new research plans with `collaboration.brief.requireFinding`, the Lead uses the existing final check to explain how one current source changes the answer. The Bridge records the source step and version. A derivation, experimental design, source check or null observation can be useful at the appropriate stage. The protocol checks provenance. Reviewers still need to assess significance, originality, reasoning and experimental adequacy. See the [handoff protocol](../skills/codex-research-orchestrator/references/work-modes.md).

## Preview or run

From the full checkout, use a preview for a local inspection without model calls or database creation.

```sh
python3 setup.py discover --project ../my-project "Can the result hold with correlated observations?" --json
```

In a connected host session, `$throughline` can open the team request. For a direct Bridge intake, use `bridge_collaborate` with `action="open"` and `objective="/discover Can the result hold with correlated observations?"`. Reuse the returned task ID. An existing authorization can cover the plan. The Lead handles approval, member assignments, checks and acceptance through the [collaboration protocol](../skills/codex-research-orchestrator/references/work-modes.md).

The discovery steps have read-only project access. A formal experiment with write access needs an appropriately scoped assignment. [How agents develop the proposal](../skills/throughline/references/discovery.md) describes the evidence and handoffs. Only actual observations belong in a check. The workspace can display a plain-language recommendation or structured proposal.

## Adaptive teams

The Lead assigns work by independent evidence, scientific value and actual prerequisites. An explicit large-team request broadens the search for competing mechanisms, controls and boundary cases. A narrow question can remain small. Supply independent read-only `specification.tracks` to cover the project's specific research questions. For dependencies or exclusive file ownership use `milestones`. Each track identifies an objective, deliverable and check. A new observation can justify another independent track during the run.

By default `maxParallel` is `"auto"`. The plan and approval describe work and constraints. The transient `scheduling` estimate lives outside the approval fingerprint. The Bridge samples available CPU parallelism, recent load and available memory. `BRIDGE_WORKER_MEMORY_MB` controls the estimated memory per worker (512 MiB by default). `BRIDGE_MAX_WORKERS` and a numeric `specification.maxParallel` are optional ceilings. The Lead can supply a tighter total worker allowance at planning and later via `resume` with `specification.hostSlots` (zero suspends further admissions, null restores automatic sizing). Existing workers finish during contraction. A read-only status call leaves scheduling unchanged.

The daemon overlaps independent wakeups, preserves per-task ordering and reserves a slot for user-initiated work. A transaction also checks active routes within the shared database before a worker claims a message. Workbench counts for bound sessions, eligible work and in-flight deliveries describe different events. Local estimates cannot reveal every external provider quota or guarantee a model turn. Actual execution always depends on the host.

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

When your project already has an approved source of truth, use it directly. For example, a research team with a `brief.md` can opt into local memory. From the checkout, run these commands only when you want to create that database.

```sh
python3 setup.py memory --project ../my-project -- init --control brief.md
python3 setup.py memory --project ../my-project -- search "hypothesis"
```

This reuses the existing SQLite format. It creates no research charter or experiment plan. An existing database keeps its original control files. For a research investigation, use the [research decision guide](research-decisions.md).

## Upgrading from Codex Research Orchestrator

The GitHub project is now [Aoudsung/throughline-agents](https://github.com/Aoudsung/throughline-agents). Existing installations keep their data and update paths. If you cloned the old repository, point that checkout at the new address with `git remote set-url origin https://github.com/Aoudsung/throughline-agents.git`.

- In v1.9.0, new work uses research defaults. Existing v1.8.0 domain files and historical tasks stay in place. The installer backs up and retires unmodified managed general, writing and engineering skills on upgrade. It preserves local customizations.
- `$codex-research-orchestrator` still opens the research workflow. Use `$throughline-boost`, `$throughline-swarm` and `$throughline-teamwork`. The Bridge parser still accepts the previous short and `codex_` spellings. Update direct paths to use the renamed directories.
- `.research-orchestrator/update.py` and the existing installation receipt remain valid. The new installed CLI is `.agents/skills/throughline/scripts/throughline.py`. Both use the same installer and project data.
- Keep `.agent-bridge/`, `.research-memory/`, `.research-orchestrator/`, `.throughline/` and host settings private. Leave existing MCP tool names, project paths and databases in place.
- The optional [manual publisher](local-sync.md) still uses `cro-sync`. A repository rename alone does not update installed copies.

If an old updater cannot reach the previous download address, extract the [current ZIP](https://github.com/Aoudsung/throughline-agents/archive/refs/heads/main.zip). From the extracted folder, use `python3 setup.py update --project ../my-project --source . --check` to preview and remove `--check` to apply. Inspect the reported backup and any locally customized skills.
