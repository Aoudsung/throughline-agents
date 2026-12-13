# Changelog

## Unreleased

- Pause, resume or remove one project with `cro-sync disable`, `enable` or `uninstall` and `--project PATH`. Each action supports `--check` and backup-based recovery. Paused projects stay out of normal updates.
- Set `global_skills` to `modes` to keep the three standalone modes and Bridge up to date after removing the global orchestrator.

## v1.11.0 — Adaptive Teamwork

- Use `$throughline-boost`, `$throughline-swarm` and `$throughline-teamwork`. The Bridge accepts legacy spellings and keeps saved run IDs and bindings.
- Let research questions, independent evidence and dependencies determine team size. New plans use adaptive capacity unless a ceiling is specified. Large teams can work on distinct read-only questions before synthesis.
- The Bridge starts independent deliveries concurrently, refills vacancies and checks capacity across workers sharing a database. Active work survives reduced availability. [Scheduling and constraints](docs/throughline.md#adaptive-teams)

## v1.10.0 — Scientific priorities and inline delivery

- Discovery, Boost, Swarm and Teamwork put the scientific question, actual contribution, critical inference and discriminating experiment first. The default response includes reproducible evidence in the conversation. Creating supplementary files requires a specific user request for this task.
- A research Lead links the existing final check to the implication of current upstream evidence. The workbench shows what changed. Existing runs retain their receipt contract.
- In research memory, optional `probe.impact` lets a question central to the scientific claim take priority over routine dependencies. Earlier one-off output preferences remain in their original context.

## v1.9.0 — Multi-agent research discovery

- Give `$throughline` a research area, an unexplained observation or a paper. A discovery run compares prior work, anomalies and rival mechanisms, challenges the strongest proposals and uses counterexamples to improve them.
- Preview the read-only plan with `setup.py discover` or open a `/discover` request in Bridge. The bilingual workspace shows research proposals and their evidence. Try the interactive four-reading experiment in the demo.
- New tasks use research defaults. Existing task history, research records and legacy profile files remain intact. Upgrades retire unmodified managed general, engineering and writing skills while preserving local changes. See [migration details](docs/throughline.md#upgrading-from-codex-research-orchestrator).

## v1.8.0 — Throughline

- Start with `$throughline` or choose a domain skill for engineering, writing, research or general coordination. Boost, Swarm and Teamwork remain independent choices.
- Select a project type in Throughline Workspace or with `setup.py domain`. New Teamwork plans can check integration and recovery for engineering, or readability and accuracy for writing. Existing runs retain their original domain.
- Access existing local records with `setup.py memory`. Upgrades keep the existing ledger, permissions, MCP names, updater and `$codex-research-orchestrator` entry.
- The GitHub repository is now [Aoudsung/throughline-agents](https://github.com/Aoudsung/throughline-agents). See the [compatibility notes](docs/throughline.md#upgrading-from-codex-research-orchestrator).

## v1.7.0 — Evidence-driven collaboration and manual updates

- The bilingual [workbench](docs/workbench.md) opens with the research question, a decision inbox, progress and findings. Switch between Chinese and English without leaving the current view. New projects include editable starter requests.
- Use [focus](docs/research-decisions.md) to resume a research decision, compare predictions and identify which work depends on new evidence.
- [Boost, Swarm and Teamwork](docs/collaboration-modes.md) can record observed checks, challenge selected branches, reopen affected work and transfer the Lead role. The research route checks the decisive observation at each milestone.
- Plan each child assignment with its own model, task and permitted effort levels. Keep explicit choices and reuse a bound plan only for its original assignment.
- [Manually synchronize registered installations](docs/local-sync.md) with change previews, backups, local conflict detection and rollback. Host configuration, research records and deployment targets remain local.
- Replace workspace-specific examples with synthetic fixtures. Exclude local bindings, session exports and unrelated working-tree paths from review bundles.

## v1.6.2 — Scoped integration and supervised writer handoff

Read-only members can integrate evidence under a broader approved step. Local supervised CLI writers can hand overlapping paths to dependent steps after versioned delivery and confirmed process-group exit. Pending tasks, active attempts, stale receipts and repairs are covered by a single-file SQLite regression with a local stand-in executable.

## v1.6.1 — Resume deferred collaboration members

- Bind previously started workers to the file scopes recorded in the approved plan. Preflight-generated filesystem commands can narrow the same operation to an approved child path. Explicit commands and tool restrictions continue to apply.
- A member that claimed its task and returned a candidate before binding can attach to its original pending role. The worker still submits a versioned evidence receipt for its step, and the Lead retains final acceptance.

## v1.6.0 — Update from the research workspace

- Preview or apply GitHub updates with the installed project updater. Checks report the candidate commit and changed paths. Projects can pin that commit or use an offline bundle.
- Existing full and skill-only installations keep their component selection. Changed managed files use the installer's backup and rollback path.
- The compact MCP interface now binds the calling Codex thread, completes collaboration runs through acceptance, reports dispatch blockers and links validation to the checked patches. Independent dispatches start fresh conversations.

## v1.5.0 — Boost, Swarm and Teamwork

The Lead can open a collaboration from a plain-language request, a named skill, or an Antigravity command chip. Boost assigns a candidate and a fresh challenger. Swarm distributes distinct deliverables through a persistent, addressed board. Teamwork freezes the approved scope, gates dependent milestones and transfers responsibility across sessions. Project-wide Boost applies to new assignments as the team grows. Real members can claim their roles in waves.

Comparative research can register the dimensions, matching conditions and source requirements for each cell. Acceptance distinguishes a fair design from observed results and records unresolved coverage. The workbench and host-bound local CLI share the same project runtime. See the [collaboration verification record](docs/validation-v1.5.md).

## v1.4.3 — Stable collaboration workflows

Parallel reports can use targeted independent replay and directly apply verified corrections to a frozen draft. Milestone runs track versioned dependencies, addressed handoffs and per-requirement acceptance. Timed investigations retain phase and provider measurements. The in-turn patch proposal from the v1.4.2 trial stays in the experimental archive. See [the trial results and selection criteria](docs/stable-collaboration.md).

## v1.4.2 — Direct verified errata and in-turn patch proposals

A coordinator can fold a verifier's exact, evidence-backed correction into a frozen report using the installed errata helper. A bound Antigravity structured-patch call can publish scoped proposals through a private live journal. Each proposal is checked before a separate reviewer receives an immutable candidate. The final task and its approval remain distinct from the provisional snapshot.

## v1.4.1 — Reproduction receipts and bounded investigations

Antigravity CLI can return the command and output digests, session, step and observed exit status for real verifier actions. The benchmark workflow measures the initial author phase, budgets subsequent review, and records claim-specific reproductions.

## v1.4.0 — Named work runs and evidence-linked acceptance

Coordinators can open single, parallel, investigation and milestone runs through the existing task interface. Members share addressed handoffs and consumption receipts. Dependent steps advance from versioned evidence, independent PI reviews use frozen input packets, and task detail shows the current owners, blockers and requirements. Projects can configure eligible models and channels per workload.

## v1.3.0 — Compaction-Resilient Collaboration Recovery, Dynamic Cross-Channel Dispatch & Detached PI Executor

Released on 2026-11-16.

- **Three-Surface Collaboration Recovery (`collaborator-registry.mjs`, `drivers.mjs`, `engine.mjs`, `research_memory.py`):** Stores user policy & pinned sessions in `.agent-bridge/collaborators.json` separate from `bridge.sqlite` runtime truth; automatically injects `[Collaboration Recovery]` across coordinator wakeups, `bridge_get_task_overview`, and `research_context(profile="resume")` (omitted on `pro_macro` bundles).
- **Dynamic Cross-Channel Dispatch & Task-Scoped `Luna` Effort Judge (`bridge_plan_dispatch`, `dispatch-planner.mjs`, `effort-judge.mjs`):** Jointly selects across `Web Pro`, `Codex` (`gpt-6-astra`, `gpt-6.1-sol`, `default`/`explorer` + `gpt-6-luna low`), `Gemini Carbon`/`Argon` (pinned PI session preferred -> pinned Antigravity fallback when PI busy/unavailable + `gemini-pro-orchestrator*` native ID matching), and explicit PI (`magpie auto/*`), caches `gpt-6-luna` effort judgments per `(task, model)` without silent defaults, and enforces plan binding at `bridge_create_task(planId)`.
- **Detached Dual-Mode PI Executor (`pi_exec`, `pi-executor.mjs`, `pi-worker.mjs`) & Wakeup/Lint Hardening:** Spawns detached surviving PI workers with pinned config/retry/compaction preservation vs `task_explicit` `retries=0, compaction=false`, selective progress coalescing in `superagent-daemon.mjs`, `notifications/tools/list_changed` on schema updates, and `research_lint.py` `ROUTE-001`/`ROUTE-002`/`ROUTE-003` fixes.

## v1.2.0 — Lint-First Guards, Three Session Lanes & Runtime Wakeup Fixes

Released on 2026-11-15.

- **Runtime Intake & Preflight Admission Guards (`intake.mjs`, `policy.mjs`, `preflight.mjs`):** Enforces three session lanes (`GPT -> Codex`, `Gemini -> Antigravity`, `Kimi/DeepSeek -> .pi/sessions/` with legacy `dyschop/*` banned), bars `Carbon` from `blind_review`, locks `Luna` to read-only L0 observation, disables `claude-code` by default, enforces non-coding coordinator boundaries and `writeRoots` exclusivity, blocks synthetic/mock/`fallback`/`staged`/unclaimed tasks, and schedules remote GPUs via `evaluateGpuPlacement` (`free VRAM >= required + safetyMargin`, excluding faulty GPUs).
- **Static Read-Only Project Linter (`setup.py lint` / `research_lint.py`):** Checks `DOC-001`..`MEM-001` over read-only SQLite URIs, replacing prose bloat in `AGENTS.md`; updates `pack_pro_bundle.py` (`.pi` ignored, SHA-256 table optional via `--include-sha256`) and `research_memory.py` (`<=40`-word tombstone cap & `--strict-hygiene`).
- **Bridge Session Wakeup & Worker Tooling (`agent-bridge`):** Fixes same-provider distinct-session delivery wakeups while suppressing lead self-wakeups, watches `domain/` for MCP hot reload, and exposes `bridge_claim_task` / `bridge_complete_task` in the 11-tool `worker` profile.

## v1.1.0 — 任务接续与通知改进

Updated on 2026-11-05.

保存任务目标、负责人、已有成果和下一步，交接或等待结束后继续处理。任务页展示谁在处理、正在等待什么，以及接下来做什么。

同一问题集中更新，减少重复通知和重复确认；需要决定、任务受阻或工作完成时再提醒。已有任务保留原来的运行方式和会话，桌面与命令行投递继续兼容。

安装版和发布包使用同一份代码及发布清单。此次更新仅做语法检查，按用户要求未运行单元测试或模拟试跑。真实任务的运行记录用于后续确认效果。

## v1.0.0 — Deterministic Research Router, Dual-Layer Watchdog & Pure Domain Engine

Released on 2026-11-01.

**Architectural upgrade for reliable, low-relay multi-agent scientific collaboration.** `v1.0.0` separates pure domain rules from durable SQLite effects, adds a zero-LLM deterministic Research Router and Dual-Layer Watchdog, and redesigns the Workbench around human attention—all with zero third-party dependencies.

- **Pure Zero-I/O Domain Engine & Durable Effects Queue:** Splits `agent-bridge` into `src/domain/`, `src/store/`, and `src/runtime/` with `SAVEPOINT` nested transactions, `afterCommit` durable `bridge_effects` coalescing, `generation`-guarded deletion, and `Later` non-error deferrals.
- **Deterministic Research Router (`off | observe | auto`):** Supports `direct` and `context` thread subscription fan-out (`bridge_subscribe_thread`) with hard blind-isolation guards (`blind_analysis` / `blind_review`), out-of-scope ownership release (`bridge_handback`), anti-paraphrase pointer routing, `controls.md` `controlVersion` mandate revalidation, and shadow `would_dispatch` proposals in `observe` mode.
- **Dual-Layer Watchdog, `HealthBoard` & `+1` Human-Priority Slot:** L1 infrastructure self-healing reaps orphaned `in_flight` locks, recovers two-phase `delivered`-but-unconsumed messages with `RecoveryNote`, opens a 3-failure delivery circuit breaker, and runs quiet external-channel checks only while work is pending. L2 semantic probes append deduplicated spin/stale-evidence facts to `.optimizer/watchdog-events.jsonl` without overriding scientific ownership.
- **Inline Cards + Spill Pointers:** Compact `<= 200`-char previews with SHA-256 digests and lossless `bridge://<kind>/<id>` pagination via `bridge_read_card`, plus `bridge_watchdog_status` and KV-cache-friendly deterministic anchor prefixes in `research_memory.py`.
- **Attention-First Workbench, `builtInBase` 3-Way Upgrades & `SETUP.md`:** Surfaces `Needs human attention` (`Approve dispatch`, `Retry delivery`, `Answer & resume`), `HealthBoard` badges, and `Router Mode` controls at the top of Overview; tracks template baselines in `.research-orchestrator/baselines/` so `install --upgrade` never overwrites customized files; adds `probe`, `baselines`, and 4-level exit-code (`0/1/2/3`) `watchdog` CLI subcommands.

## [v0.5.0 — Epic update: collaboration visualization](https://github.com/Aoudsung/throughline-agents/releases/tag/v0.5.0)

Released on 2026-10-26.

**An epic update: collaboration visualization is here.** A new visual workbench brings collaboration between Codex, Claude Code, and Antigravity into one interactive workspace.

- Explore directed message relationships, task boards, evidence dependencies, and collaboration activity.
- Create and dispatch scoped tasks, send messages and replies, and inspect original sources and operation results.
- Pause new executions and automatic follow-up while already admitted calls finish; resume with existing routes and session bindings.
- Use a responsive English interface with desktop and mobile layouts, keyboard navigation, and a fictional demo that contacts no providers.

See the [workbench guide](docs/workbench.md) and [validation results](docs/validation-v0.5.md). Earlier release notes are available on [GitHub Releases](https://github.com/Aoudsung/throughline-agents/releases).
