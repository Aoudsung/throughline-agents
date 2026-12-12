---
name: boost
description: Improve one important result through a concrete alternative, an independent check and a targeted revision. Use for an explicit Boost request, a contested explanation, a difficult fix, or a draft with a consequential weakness.
license: MIT
metadata:
  version: "1.7.0"
---

# Boost

Return the strongest verified version of one answer, patch, argument or design. The user gets the result first, followed by the decisive check, what it changed and any remaining limit.

## Start with the actual candidate

Use the user's existing draft or implementation as the baseline when present. Identify the one criterion most likely to change their decision and a property the revision must preserve. Give the owner the smallest check that can expose a weakness. Ask for a usable first version with an exact artifact reference before optional polishing. If progress stalls, request the smallest reproducible case or partial candidate.

Choose the route from the deliverable. Set it explicitly when wording is ambiguous.

| Route | Owner delivers | Fresh challenger does |
|---|---|---|
| `improvement` | A concrete revision and its advantage over the starting version | Construct a stronger replacement for the weakest part. Compare both on the same input and check for regressions. |
| `investigation` | A source-linked explanation and a competing prediction | Seek the observation that separates the two explanations. Report what remains possible. |
| `coding` | An applicable change and the original failing case | Replay the user path and a boundary case on that revision. Preserve any failing input. |

## Make the second opinion useful

Use a separate session. Give it the original goal and permitted primary materials first. Have it choose its test before reading the owner's rationale. Then give it the exact candidate and evidence. A public challenge can see the candidate. Only describe work as blind when the history, tools and inputs were isolated.

- A failed requirement goes back to the owner with the failed input, expected and observed behavior, and evidence. The reviewer repeats that case on the repair and checks for collateral regressions.
- A promising alternative includes the replacement itself and its tradeoff. The Lead requests a revision only if adopting it could materially improve the result. The existing owner applies it within scope. If it loses the comparison, keep the stronger version and explain why.
- A pass needs a check the reviewer actually performed. Missing material is a blocker. Stop when another round would repeat the same observation. Preserve an unresolved limit rather than manufacturing a verdict.

Use [the shared handoff protocol](../codex-research-orchestrator/references/work-modes.md) for the session-bound Bridge. Plan `mode: "boost"` with `specification.route` and `requireChecks: true`. Read the retest evidence when a step reopens. The Lead spot-checks the final candidate against the original goal. The user never has to relay a review.
