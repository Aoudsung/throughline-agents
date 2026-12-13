# Turning a known result into a new research question

Start from a consequential tension. Look for a pattern the prevailing account would miss, or a capability that depends on an assumption the intended setting violates. Ask what scientists could conclude or practitioners could do if that limit moved. Use the answer to choose where to invest effort.

## Work outward from primary evidence

Give separate readers the same question, constraints, resources and permitted primary materials. Keep the Lead's preferred answer and peer assessments out of their first readings. Bring the findings together once each reader has formed a judgment.

- **Prior work.** Inspect the closest paper, proof or implementation. Cite a stable link or identifier, version and exact locator such as a theorem, equation, table or code path. Follow relevant references and later work. Search adjacent fields for equivalent operations under different names. A missing search result leaves priority unresolved.
- **Anomalies.** Find a counterexample, unexplained residual or binding assumption in the original observations or derivation. Check definitions and measurement conditions. Identify where the strongest existing result still applies and where its explanation runs out.
- **Mechanisms.** Derive how the effect could arise. Give a simpler account, including the possibility of no effect, and a prediction on which the accounts differ. For a theorem, try changing one premise and identify the implication that needs a new argument.

When an idea overlaps prior work, use the closest result as a starting point. Try relaxing a costly assumption, covering an unresolved boundary, deriving an alternative mechanism or improving the result at matched information and compute. If the operation is equivalent, give credit and move the contribution to the real difference. Check that difference against primary sources again. A renamed method or extra resources alone cannot explain why the proposed contribution matters.

## Make dissent productive

Ask a fresh critic for the strongest reason the argument could fail and a concrete way to improve it. Compare the candidate with the strongest simpler account under the same conditions. A serious objection may change the mechanism, what to measure or which question matters most. Preserve that change in the recommendation.

State rival predictions before checking the outcome. Run inexpensive, authorized checks now. Recompute a contrast from available data, inspect the original baseline settings, work through a boundary case or derive a counterexample. If the predictions coincide, change the observation. For a larger probe, verify feasibility against available inputs and resources, describe the result that would change course and explain what a negative outcome would teach.

Suppose a memory advantage appears only on long sequences. The new model may have seen more long examples. Check existing training logs and compare runs matched on exposure and compute. If the advantage remains, perturb distant context while preserving recent inputs and include a control for disruption alone. If matching exposure removes the advantage, the original question still matters. Test whether the order of long examples changes retention when total exposure is fixed. A sampling explanation now makes a different prediction from a memory-capacity explanation.

## Coordinate in Bridge

Use the [handoff protocol](../../codex-research-orchestrator/references/work-modes.md). Open once with `/discover ` plus the user's request, or select Teamwork and set `specification.route="discovery"` when planning. Reuse the task ID. Discovery generates its own read-only plan. Omit `milestones` and `integration`. Supply independent read-only `tracks` for additional source-specific questions when useful. These replace automatic topic suggestions. The Lead binds separate sessions, handles approval within scope and uses `resume` for ready work and follow-up.

A narrow verification can use two independent readings and one synthesis before the Lead check. A broader investigation sends `prior-art`, `anomalies`, `mechanisms` and any distinct specialist findings to `shortlist`. Combine equivalent ideas and develop the most promising unanswered questions. The next readers challenge the importance and novelty of the contribution (`value-originality`), reconstruct rivals (`matched-alternatives`) and perform feasible checks (`cheap-disproof`). At `recommendation`, resolve disagreements at the original sources. At `lead-check`, verify the decisive claim and strongest dissent against the current evidence.

Use `check.test` and `check.observed` for actual checks in synthesis, challenge and review receipts. Cite the evidence that bears on the judgment. When `collaboration.brief.requireFinding` is true, the Lead attaches the scientific implication and reuses the decisive current input reference as described in the [handoff protocol](../../codex-research-orchestrator/references/work-modes.md). An optional `check.proposal` can carry `decision` (`pursue`, `probe` or `pivot`), `question`, `reason` and `nextStep`. Include useful context such as `closestWork`, `difference`, `impact`, `mechanism`, `rival`, `prediction`, `rivalPrediction`, `probe`, `stopIf`, `negativeValue` or `alternatives` when it helps the next researcher. Keep the conversation free of receipt fields. Outside Bridge, use the same scientific approach directly.

## Carry the question forward

Lead with the most promising direction and what changes if it works. If a missing observation determines the choice, make that probe the next contribution. If evidence overturns the proposed mechanism, name the failure precisely, preserve the consequential question and develop a replacement with a distinct prediction. Separate observations from conjectures. Explain what you already checked and which uncertainty remains.

For lasting decisions follow [Evidence and next action](../../codex-research-orchestrator/references/research-focus.md). Keep source observations, proposal versions and judgments distinct. Record the conditions under which a mechanism failed and what the replacement changes. Recheck `research_memory(action="focus")` when new evidence changes the next step.
