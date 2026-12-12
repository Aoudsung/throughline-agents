# Model Hierarchy, Three Session Lanes & Effort Routing

Assignments compile along `Role × Epistemic Stance × Model Adapter` via `research_context(..., role=..., stance=..., recipient_profile=...)`. Channel/role boundaries are machine-enforced at task intake (`intake.mjs` & `research_setup.py lint`).

## Capability Hierarchy & Empirical Responsibilities

Tier ranking: **`ChatGPT Web Pro` > (`GPT Astra` ≈ `Gemini Carbon`) > `Gemini Argon` >= `GPT-6.2 Sol` >= `Kimi 3.1 Pro` > `DeepSeek V4.1 Flash` > `GPT-6 Luna (low)`**. **`Claude` (`claude-code`) is disabled by default.**

| Model / Tier | Session Lane | Primary Responsibility | Enforced Boundary |
|---|---|---|---|
| **ChatGPT Web `Pro`** (`pro_max`) | Optional user-approved web project | Examine assumptions and derive testable predictions | Share only material expressly authorized for the destination. Review the selected files before upload. |
| **GPT `Astra`** (per assignment) | `Codex` CLI / subagent (`role` orthogonal to model/effort) | Mathematical/contract formalization, efficiency audits & independent `blind_review` (`formal_falsification`) | Never runs in Antigravity or PI |
| **Gemini `Carbon`** (per assignment) | **Pinned `Antigravity` conversation / CLI exclusively** (`target="antigravity"`; PI Gemini disabled) | Mechanism & architecture co-design, full-repo/log panoramic scans (`gemini_panoramic`) | **Never `blind_review` and never `target="pi"`** (barred at intake); map native IDs (`gemini-pro-orchestrator`) via `modelAliases` |
| **Gemini `Argon`** (per assignment) / **`GPT-6.2 Sol`** | **Pinned/dedicated `Antigravity` exclusively** (`Argon`; PI Gemini disabled) / `Codex` (`Sol`) | Core implementation, real-benchmark baselines, remote server experimental validation | Coordinator (`codex` lead) never edits business code; 1 active writer per `writeRoots` (`WORK_LOCK`) |
| **Kimi 3.1 Pro / DeepSeek V4.1 Flash** | Explicit project-rooted **PI** session (`.pi/sessions/`, `cwd=project`, `magpie` `auto/*`, `retries=0`) | Bounded data pipelines, structured coding submodules, evidence extraction | **Legacy `dyschop/*` banned**; never route GPT inside PI |
| **GPT-6 `Luna`** (`low`) | Tool-free `Luna` effort judge **OR** `Codex` `default`/`explorer` read-only role + `model="gpt-6-luna"`, `effort="low"` | Effort judging (`Luna`) OR L0 remote GPU/process & 15-min Web `Pro` checks (`default`/`explorer`) | **Never assign monitoring/tools to `agent_type="Luna"`**; no code writes or blind review |

## 一 / Cognitive Adapters & Packet Profiles

- **`pro_macro` (ChatGPT Web `Pro`, `<=6,000` chars):** Ground via an authorized GitHub repo or reviewed `.zip` (`pack_pro_bundle.py`, `.pi` ignored, default no SHA256 column) + clean 3-paragraph structural prose (`<=850` words; unrestricted answer length). Lead translates prose to formal variables/claims in SQLite.
- **`gpt_contract` (Codex — `Astra` / `6.2 Sol` / `Luna`, `focused_curated` `16k–48k`):** Strict contract/proof verification (`Astra`) or zero-drift execution (`6.2 Sol`). Ambiguities immediately trigger `bridge_handback(reasonCode='scientific_ambiguity')`.
- **`gemini_panoramic` (Pinned `Antigravity` `Carbon`/`Argon` exclusively—PI Gemini disabled, `150k–400k`):** Native long-context recall over papers, codebases, and logs in static-first prefix order. Enforce Five-Tuple Isomorphism and verbatim citations (`UNOBSERVED` if absent); keep session deltas concise and respect display/native alias mapping.
- **`claude_synthesis` (Opt-in only):** Disabled by default (`forbid_claude_code: true`); active only when user explicitly overrides in `controls.md`.

## L0–L4 Risk-Based Effort & Dynamic Triggers

The table describes typical workloads. Each new assignment uses Luna's task-specific decision from the selected model's available levels, subject to project policy and explicit user choices. Preserve fixed monitoring and Web Pro settings. Use `plan.spawnArgs` for native agents and `planId` for Bridge workers.

| Level | Workload | Model + Effort | Profile |
|---|---|---|---|
| **L0** | Read-only status, server GPU free-VRAM check, 15-min Web `Pro` check, search/export | `Luna` (`low`) / fast PI | Scoped `worker` or `exec_only` |
| **L1** | Scoped coding & unified real-benchmark execution under locked spec | `Argon` / `6.2 Sol`, `Kimi`/`DeepSeek` (`auto/*`) | Scoped `worker` |
| **L2** | Core math-to-code, mechanism co-design, claim-bound ablations | `Carbon` / `6.2 Sol` / `Astra` | `lead` / `worker` |
| **L3** | Independent `blind_review` (`formal_falsification`), boundary and leakage audit, conflicting evidence | `Astra` | `lead` (`review` packet) |
| **L4** | Unresolved premise requiring first-principles mechanism design | `ChatGPT Web Pro` (`pro_max`) + `Carbon` / `Astra` | `pro_macro` / `gemini_panoramic` |

- Use repeated failures to identify a common premise or a missing observation. Choose a feasible local check or a fresh specialist reading based on what would resolve it. Model selection and external sharing follow the existing approvals.
- **Three Session Lanes Guard (`intake.mjs` / `research_lint.py`):** Record `(taskId, model, channel, sessionId)`; keep `codex`, `antigravity`, and `.pi/sessions/` cleanly isolated.
