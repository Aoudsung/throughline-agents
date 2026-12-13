---
name: codex-research-orchestrator
description: Continue existing research projects with their evidence, constraints and agent sessions intact. Use this compatibility entry for Codex Research Orchestrator requests, research memory, reproducible experiments and scientific review.
license: MIT
metadata:
  version: "1.11.0"
---

# Throughline Research · research workflow and compatibility entry

For original research proposals, use [Throughline discovery](../throughline/SKILL.md). Its Teamwork route `discovery` generates the read-only plan for finding, challenging and strengthening a direction. Keep the existing project memory and run identifiers. Use the workflow below for established investigations.

Start from the decision the user needs. Identify the one uncertainty whose answer changes the next action. Do the cheapest authorized check that can distinguish the leading explanation from a credible alternative. Give the first usable finding early, with its limits. One owner can finish a bounded task.

Spend effort where it can most improve the science. Ask what changes if the question is answered, what the closest work still leaves open, which inference could fail and what experiment would separate the strongest explanations. Pursue the most consequential gap first. Give a clear conclusion and a way to reproduce the decisive check.

Answer inline by default. Create a PDF, HTML page, slide deck, visualization or other extra deliverable only when the user explicitly requests it for this task. A previous request, an input document or a request for polish does not carry that permission forward. Keep necessary research code, data and records.

## When research changes direction

- For a consequential unresolved choice, read [Evidence and next action](references/research-focus.md). Have the Lead extract the decision, competing predictions, matched test, affected steps and what each outcome changes. When persistence helps, use `probe.impact` for the scientific conclusion a decision could change. This gives it priority in `focus` over routine work. Do not ask users to fill a form.
- Preserve first readings on permitted primary material before sharing the candidate. If the predictions coincide, change the observation. Use a close prior result to look for an unresolved boundary, weaker premise or improvement at matched cost. If an observation refutes a mechanism, preserve the question, develop a replacement and check what it predicts differently.
- On new evidence or resumption, use `research_memory(action="focus")` or the installed `scripts/research_setup.py focus --project .` with the setup Python. Treat `state.md` as a snapshot. Verify scope, controls and source versions. Record the observed result once and the decision it supports. Distinguish invalid tests from inconclusive results. State what was ruled out and what would reopen it.
- Before dispatch and acceptance, hold affected work, revise invalidated steps through the board and resume the responsible members. Keep unrelated work moving. Tell the user which judgment changed, the evidence, what stops or continues, and the next action. Surface only decisions that require their authority.

## Choose the smallest useful collaboration

Honor explicit modes and nested requests. Use **Boost** for a specific challenge and repair, **Swarm** for independently useful outputs, and **Teamwork** for dependent milestones. For evidence-dependent research milestones use `specification.route="research"` with the updated runtime. The Lead checks the plan at approval. One independent test per milestone and a final audit cover distinct risks. Keep explicit comparison and formal proof requirements intact.

For substantial collaboration, open the verbatim request with `bridge_collaborate` and reuse the task ID. On the matching runtime set `specification.requireChecks: true` and record tests and observations with the work. Read the named skill for the selected mode. Read [Lead collaboration protocol](references/work-modes.md) when planning or recovering. The Lead handles binding and follow-up. Use the project-approved model catalog and `bridge_dispatch` or legacy `bridge_plan_dispatch` for task-scoped routing. Keep Gemini on Antigravity only, PI for authorized open-weight models and Claude disabled unless enabled. See [routing and isolation](references/collaboration.md).

## Project records and execution

1. **Lazy Phase Loading (<=1–2 Reference Cards per Turn):** Read `SKILL.md` and only the 1–2 reference files needed for your active phase.
2. **SQLite Single-Write Authority:** `controls.md` holds immutable constraints & lint switches. `.research-memory/memory.sqlite3` (`research_record`) is the single runtime ledger for claims, evidence, decisions, evaluations, and compact tombstones (`<=40` words). Write **once** per milestone—never double-write flat `research-log.md` / `open-questions.md` or turn-by-turn `state.md`. Export `state.md` when requested or needed for an actual handoff.
3. **Zero-Copy Context Assembly & Lint-First Gates:** Call `research_context(query, profile, recipient_profile, role, stance)` instead of re-typing constraints. Run `research_setup.py lint` rather than appending defensive prohibition prose into docs.
4. **Tiered Tool Profiles:** Prefer V2 unified `agent_bridge` (`compact`: 5 compound tools `bridge_dispatch`/`bridge_collaborate`/`bridge_inbox`/`bridge_deliver`/`bridge_status`, workers auto-isolated to `blind`/`standard_worker`/`patch_worker`); in legacy multi-peer mode use `lead`, `worker`, and `exec_only`. Ready work resumes in the actual host-bound session. A reader uses only the assigned step's brief, permitted board channels, and evidence references.
5. **Finish-and-Exit, Zero Busy-Wait:** Never spin on shell `sleep`, `bridge_poll_updates` loops, or long idle waits. Verify the next actor can resume. If the host must restore a member, follow up on the bound session in this turn. Leave an explicit continuation when genuinely waiting.

## Child assignments

Use the same Bridge run for the short mode name and its `codex_` alias. Provide each member's objective, scope and chosen model. Follow [the shared dispatch protocol](references/work-modes.md#每位成员单独选档) for `plan.spawnArgs` and `planId`. Leave effort unset for Luna unless the user or a fixed role already chose it. The parent’s `@auto` applies only to the current main turn.

## Task Scope & Role Routing

Determine task type (Original research / Reproduction / Survey / Bounded support) and load **only** the active role card:
[Researcher](references/roles/researcher.md) | [Brainstormer](references/roles/brainstormer.md) | [Reviewer](references/roles/reviewer.md) | [Implementer](references/roles/implementer.md) | [Optimizer](references/roles/optimizer.md) | [Fact observer](references/roles/fact-observer.md)

| Need | Reference |
|---|---|
| Install, `init`, multi-peer `connect --tool-profile`, `doctor` | [getting-started.md](references/getting-started.md) |
| Model adapters (`pro_macro` / `gemini_panoramic`), L0–L4 effort routing | [model-profiles.md](references/model-profiles.md) |
| Universal rhetoric rules & 3 epistemic stances | [epistemic-stances.md](references/epistemic-stances.md) |
| Claims, closest prior work, derivations and matched experiments | [method.md](references/method.md) |
| Blind isolation, epistemic-delta gate, hypothesis forks, thin control plane | [collaboration.md](references/collaboration.md) |
| Task lease, `bridge_handback`, `waitForDelivery`, `pro_macro` guard | [mcp-collaboration.md](references/mcp-collaboration.md) |
| Zero-copy delta prompt templates & `pro_macro` inquiry | [prompts.md](references/prompts.md) |
| SQLite `research_*` tools, KV-cache packets, on-demand export | [memory.md](references/memory.md) / [records.md](references/records.md) |
| Host capabilities, optional observer, visual workbench | [codex-runtime.md](references/codex-runtime.md) / [observer.md](references/observer.md) / [workbench.md](references/workbench.md) |

## Authority Separation & Core Loop

- **Authority:** Preserve the original text of `controls.md` and `charter.md`. Apply active constraints within their stated scope. Read older one-off format requests as project history. Decisions change when evidence warrants. Candidate claims track status (`conjecture | derived | supported | refuted`) and refutation criteria. Never shrink the research object for convenience.
- **Construction & Endogenous Loop:**
  1. *Ground & complete before formal runs:* Inspect real benchmarks and baselines before building machinery. Finish core method + baseline implementations together before launching unified formal suites.
  2. *For original mechanism design:* Derive representation, operator, and update from one invariant relationship; reject fallback wrappers, heuristic gates, staged releases, calibration layers, or synthetic/toy stand-ins (enforced at task intake).
  3. *Claim-bound verification:* Link experiments and ablations to the scientific claim they test. When local patches repeatedly fail, revisit the mechanism, derive a simpler alternative and seek a fresh reading through an approved session.
  4. *Single-writer safety & Epistemic-delta gate:* Lead coordinator never edits business code; keep one active writer per target path; break zero-delta loops via discriminative probes or two-branch forks.

## Stopping & Delivery

One writer per region; Lead owns scientific alignment and final acceptance. Independent review (`profile="review"`) remains distinct from self-checks. Deliver bounded tasks once verified; stop ongoing research only when acceptance criteria are met or an authorized pause/budget boundary is reached (save any necessary resumption state). State supported conclusions, conditions, evidence locations, deliverables, and open questions cleanly.
