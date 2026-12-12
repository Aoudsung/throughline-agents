# Project Configuration

Record only settings active for this project; preserve explicit authorizations and mark material unknowns as "not recorded".

## Entry Points & Objective
- Research topic, directory & authoritative constraints (`controls.md`):
- Overall objective (original research / reproduction / survey / bounded support):
- Current assignment & completion boundary:
- Lead researcher & code/data/evaluation entry points:

## Participants & Session Lanes
Claude (`claude-code`) requires explicit enablement. Gemini uses Antigravity only. The roles below are examples and grant no access. Three lanes: GPT -> Codex (`Astra` / `Sol` / `default|explorer` + `gpt-6-luna` `low`; `agent_type="Luna"` reserved for tool-free effort judging); Gemini (`Carbon`/`Argon`/`Neon`) -> pinned/dedicated Antigravity exclusively; Kimi/DeepSeek -> explicit `.pi/sessions/` (`magpie` `auto/*`, `retries=0`, no `dyschop/*`, no Gemini). Use `bridge_dispatch` / `bridge_plan_dispatch` before delegating; store fixed bindings in `.agent-bridge/collaborators.json`.

| Responsibility | Model / Participant | Session Lane | Read/Write Scope | Effort |
|---|---|---|---|---|
| Coordinator (non-coding) | Codex Lead | Codex | Control/ledger only | high |
| Chief Macro Architect | ChatGPT Web Pro | Optional, if authorized | Only material approved for this destination | pro_max |
| Co-Design & Panoramic Scan | Gemini Carbon | Pinned Antigravity | Read-only + diff proposal | judged per task |
| Formalization, Efficiency & Blind Review | GPT Astra | Codex (`architect`/`reviewer`) | Read/review only | judged per task |
| Implementation & Server Runs | Gemini Argon / GPT Sol (project catalog) / Kimi / DeepSeek | Antigravity / Codex / PI (`magpie`) | Exclusive `writeRoots` | judged per task |
| L0 Server & Pro Observer | GPT-6 Luna | Codex `default`/`explorer` | Read-only | low |

- Group delegation, peer contact & blind-isolation allowlist policy:

## Authorization, Execution & Resumption
| Action | Authorized scope | Source | Limits / Confirmation needed |
|---|---|---|---|
| Read/write code & run experiments | | | |
| External sharing & ongoing sessions | | | |

- Execution environment, compute/cost budget, and stop conditions:
- Primary ledger: `.research-memory/memory.sqlite3` (`research_record`); on-demand human view: `state.md` (`research_export`).
- Active MCP profile (`BRIDGE_TOOL_PROFILE`: `lead` / `worker` / `exec_only`) and session bindings:
