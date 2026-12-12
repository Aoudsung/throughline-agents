# Zero-Copy Handoff & Prompt Delta Templates

Do **not** waste output tokens manually copying `controls.md`, role manuals, or stance rules into every message. Call `research_context` (or `research_memory.py context`) with explicit `profile`, `recipient_profile`, `role`, and `stance`:

- `controls.md` verbatim block, `=== Role & Stance Contract ===`, and anchor records sit at the **static leading prefix** (high KV-cache hit rate).
- `=== JIT Recency Check ===` sits deterministically at the **tail** right before generation.
- The Lead names the scientific question, what this assignment could change, the source pointers (`record #ID` / `bridge://`) and authorized scope. Return findings inline. Prior format requests and source files carry no new assignment to produce presentation materials.

## 1. ChatGPT Web `Pro` Macro Inquiry (`pro_macro`, `<= 400–850` Words + Grounding)

Use an external web project only when the user has authorized the destination and the material to be shared. Check the selected files, prompt and manifest for embedded secrets and private research data before transfer. This template grants no access. Schedule follow-up checks only when requested.

Each Web `Pro` dispatch pairs **one grounding attachment** with a **3-paragraph zero-bureaucracy prompt**:

1. **Grounding (`github_repo` or `upload_bundle`):**
   - `github_repo`: synced GitHub repo URL/branch + target paths; OR
   - `upload_bundle` uses `scripts/pack_pro_bundle.py --project . --output <bundle.zip> --include <paths> --prompt-file PRO_PROMPT.md`. The local packer filters common sensitive file names and runtime directories. Review the contents separately. Use `--include-sha256` for file digests.
2. **Inline Prompt (`<= 850` words):** Reference target files directly, keep prose clean (no fenced code blocks, unified diffs, itemized `D{k}/C{n}` ledgers, or rigid word/checklist caps restricting `Pro` output):

```markdown
Grounding: {GitHub repo or uploaded bundle `BUNDLE_MANIFEST.md`; key files: `src/...`, `results/...`}

{Paragraph 1 — Research Object & Invariants: core mathematical/information-theoretic description of system O and unbroken causal loop + essential constraints.}

{Paragraph 2 — Starting Evidence: closest prior result and its conditions, or an anomaly grounded in a derivation or real benchmark. Identify the consequential question it leaves open.}

{Paragraph 3 — First-Principles Inquiry: ask what mechanism can address the open question, where it differs from the strongest rival and what a feasible check could distinguish.}
```

**Post-reply:** `Astra` / Lead formalizes `Pro`'s prose into equations, code specs, and claim records in SQLite, then dispatches blind falsification (`Astra` only).

## 2. Independent Blind Review Delta (`review` + `deductive_auditor`)

Assemble packet with `research_context(profile="review", target=PROPOSAL_ID, allow=[...], role="reviewer", stance="deductive_auditor", recipient_profile="focused_curated")`, excluding all prior evaluations. Add only this delta:

```markdown
Target: Proposal Material 1 (immutable version/revision) | Track: {formal_falsification | prior_art_isomorphism | mechanistic_reconstruction}
Deliverable scope: {bounded review question & independence requirement}
Required checks:
1. Object consistency across prose claims, equations, and code (exact variable/path locus).
2. Check consequential boundary cases, degeneracy, leakage and whether the claimed mechanism requires each component.
3. Identify the closest predecessor in the authorized sources. Cite its exact result and conditions. State the overlap, what remains open and a consequence to check. Mark absent evidence UNOBSERVED.
4. For each finding give its location, trigger, and consequence for the claim. For a decisive flaw give a repair or a different prediction worth testing on the original question.
```

## 3. Panoramic Cross-Domain / Literature / Log Delta (`gemini_panoramic`)

Assemble raw primary papers, module trees, or logs via `research_context(..., recipient_profile="gemini_panoramic", role="brainstormer", stance="abductive_pioneer")` (or `role="researcher"` for a prior-work comparison), dispatched to Gemini `Carbon` / `Argon` via Antigravity only:

```markdown
Question: {limits of the closest result | equivalent operators and unresolved differences | cross-domain transfer | whole-log failure trace}
Requirements:
- Anchor every factual statement to exact paper section/equation, `file:line`, or log timestamp; mark absent facts `UNOBSERVED`.
- For cross-domain ideas, state the complete Five-Tuple Isomorphism (state mapping, runtime signal observability, transferred operator, broken assumption + adaptation, falsifiable prediction).
```

## 4. Zero-Drift Implementation / Execution Delta (`implementer` + `zero_drift_executor`)

Assemble context with `research_context(..., role="implementer", stance="zero_drift_executor", recipient_profile="focused_curated")`:

```markdown
Task binding: {logicalTaskId / session / artifact revision} | Write scope: {explicit writeRoots}
Invariant semantics (zero silent drift): {metric, split, objective rules that must NOT change}
Budget & stop conditions: {max batches, timeout, device limits}
On scientific/objective ambiguity: stop and call `bridge_handback(reasonCode="scientific_ambiguity")`.
Return Receipt: status (complete|partial|blocked), diff scope, exact commands + exit status, raw metrics + artifact paths, unexecuted checks.
```

## 5. Multi-Round Follow-up & Format Repair

- Before new delegation or stage transitions, call `bridge_plan_dispatch` against `.agent-bridge/collaborators.json` to select model, channel, and task-scoped `Luna` effort; when `fork_turns="none"`, always include complete materials, active constraints, and write boundaries.
- Follow-ups send `Continue {task/cursor}`, `Current revision`, `New finding or question` and `Evidence pointers`. Keep Antigravity and PI history concise and preserve pinned PI retry and compaction settings. If discussion repeats, change the observation or develop a replacement hypothesis and run a feasible authorized check.
- If an output violates a required JSON/schema contract, resend the schema and minimal valid example naming only the violated field/type—never echo the broken output in full.
