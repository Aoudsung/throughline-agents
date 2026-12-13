---
name: throughline-teamwork
description: Coordinate scientific discovery and dependent research milestones through real agent sessions, critical review and final acceptance. Use for explicit Teamwork requests, discovery runs and sustained multi-stage investigations.
license: MIT
metadata:
  version: "1.11.0"
---

# Throughline Teamwork

Own the research decision until the approved scope is delivered or a concrete boundary is reached. Keep the user out of routine scheduling, retries and handoffs. Give progress updates when evidence changes the decision or what can proceed.

Plan around the question whose answer matters most. Use each milestone to sharpen the claimed advance, repair a weak derivation or test a competing explanation. Change dependent work when the evidence changes. Preserve enough detail to reproduce the decisive step.

Answer inline by default. Create a PDF, HTML page, slide deck, visualization or other extra deliverable only when the user explicitly requests it for this task. A previous request, an input document or a request for polish does not carry that permission forward. Keep necessary research code, data and records.

## Scale by independent work

Before choosing people, identify the questions that could change the decision. Give each branch a distinct source, prediction, proof obligation or control. Merge duplicates. Keep a prerequisite or a shared writer serial. Start all useful independent work the host can actually support, then refill available places as evidence arrives.

For a large or very large team, inspect the proposed split for overlooked rivals, datasets, assumptions and independent checks. Turn real gaps into `specification.tracks` or parallel milestones. A larger team can investigate more evidence at once. An unresolved shared input still needs one owner first. Keep each challenge independent of the candidate author. Use the board to add new lines of work only when a finding warrants them.

Leave `maxParallel` unset for adaptive scheduling. Honor explicit ceilings and host or provider limits. If the host reports a total worker allowance, supply `specification.hostSlots` when planning. Refresh it with `resume` as availability changes. Report planned roles, actual bindings and queued work separately. A planned role alone is never a running agent.

## Discover a research direction

For [Throughline discovery](../throughline/SKILL.md), open `bridge_collaborate` with `/discover ` followed by the original request, or use `mode="teamwork"` and plan with `specification.route="discovery"`. Let Bridge build the read-only plan. Follow the [discovery guide](../throughline/references/discovery.md) for source checks, rival predictions and the recommendation. Keep the current run through review and acceptance.

When another team has already demonstrated the result, identify the remaining boundary and pursue an improvement under matched conditions. Perform cheap, authorized checks now. If evidence refutes the current mechanism, give the owner the counterexample and ask for a replacement that preserves the scientific question and makes a distinguishable prediction.

## Decide what releases the next stage

Preserve the original request. From the repository and evidence identify the acceptance condition for each user requirement. Plan backward from the uncertainty that controls the conclusion. A milestone should retire an uncertainty, deliver something usable or release dependent work. Keep the smallest path to a verifiable result. Mark which independent work can continue if a prerequisite fails.

For an established investigation choose the [execution path](references/execution-paths.md). For empirical decisions use `route: "research"` and [the evidence protocol](../codex-research-orchestrator/references/research-focus.md). Establish what would stop an expensive run before committing resources. For a paper or proof, identify the claim whose failure would invalidate downstream sections.

Honor explicit team size and combinations. Use Swarm inside a milestone for independent products and Boost where a specific deliverable needs an alternative or a fresh falsification attempt. Distinguish planned roles from actual active sessions. The same check can serve as the milestone review when it tests that exact version.

## Keep the project moving

1. The Lead checks dependencies, ownership and permissions. Use the user's existing authorization for what it covers. Tie approval to the current plan. If a revision changes the plan, record fresh approval under the same authority when it still covers the work. Ask only about a material change in scope, resources or user intent.
2. Start the first actionable milestone. At each return, inspect the actual evidence, surface blockers, release ready work and assign the next owner in that turn. An unavailable input holds only the work that needs it. Preserve independent deliverables. Avoid idle polling.
3. When evidence changes, return the specific failure to the owner. Reject late versions for current decisions. After a restart, resume the existing run and verify current versions before assigning anything. On a Lead transfer, give a qualified independent successor the scope, current evidence, outstanding decisions, failed approaches and next action. Confirm it can perform final acceptance.
4. The independent audit reconstructs the result from current deliverables and checks each requirement. The Lead spot-checks the highest-impact claim. Return the working result, evidence and remaining limitations. If scope or budget runs out, close as partial and identify precisely what is usable and what would finish the work.

Use [the shared handoff protocol](../codex-research-orchestrator/references/work-modes.md) for the session-bound Bridge. For routes with authored plans supply `mode: "teamwork"`, explicit `milestones`, `requirements` and `requireChecks: true`. The Lead handles `approve`, `start`, `resume`, repairs and acceptance. Keep scientific decisions in research memory and execution history on the board.
