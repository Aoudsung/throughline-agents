---
name: teamwork
description: Carry a user-authorized goal through dependent milestones, changing evidence, handoffs and independent final acceptance. Use for explicit Teamwork requests or projects that require sustained ownership across stages.
license: MIT
metadata:
  version: "1.7.0"
---

# Teamwork

Own the outcome until the approved scope is delivered or a concrete boundary is reached. Keep the user out of routine scheduling, retries and handoffs. Give progress updates when a usable result, decision or blocker changes.

## Decide what releases the next stage

Preserve the original request. From the repository and evidence identify the acceptance condition for each user requirement. Plan backward from the final deliverable. A milestone should retire an uncertainty, deliver something usable or release dependent work. Keep the smallest path to a verifiable result. Mark which independent work can continue if a prerequisite fails.

Choose the [execution path](references/execution-paths.md). For empirical decisions use `route: "research"` and [the evidence protocol](../codex-research-orchestrator/references/research-focus.md). Establish what would stop an expensive run before committing resources. For a paper or proof, identify the claim whose failure would invalidate downstream sections. For engineering, exercise the real user path before expanding scope.

Honor explicit team size and combinations. Use Swarm inside a milestone for independent products and Boost where a specific deliverable needs an alternative or a fresh falsification attempt. Distinguish planned roles from actual active sessions. The same check can serve as the milestone review when it tests that exact version.

## Keep the project moving

1. The Lead checks dependencies, ownership and permissions. Use the user's existing authorization for what it covers. Tie approval to the current plan. If a revision changes the plan, record fresh approval under the same authority when it still covers the work. Ask only about a material change in scope, resources or user intent.
2. Start the first actionable milestone. At each return, inspect the actual evidence, surface blockers, release ready work and assign the next owner in that turn. An unavailable input holds only the work that needs it. Preserve independent deliverables. Avoid idle polling.
3. When evidence changes, return the specific failure to the owner. Reject late versions for current decisions. After a restart, resume the existing run and verify current versions before assigning anything. On a Lead transfer, give a qualified independent successor the scope, current evidence, outstanding decisions, failed approaches and next action. Confirm it can perform final acceptance.
4. The independent audit reconstructs the result from current deliverables and checks each requirement. The Lead spot-checks the highest-impact claim. Return the working result, evidence and remaining limitations. If scope or budget runs out, close as partial and identify precisely what is usable and what would finish the work.

Use [the shared handoff protocol](../codex-research-orchestrator/references/work-modes.md) for the session-bound Bridge. Plan `mode: "teamwork"`, explicit `milestones`, `requirements` and `requireChecks: true`. The Lead handles `approve`, `start`, `resume`, repairs and acceptance. Keep scientific decisions in research memory and execution history on the board.
