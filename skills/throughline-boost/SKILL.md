---
name: throughline-boost
description: Challenge one research proposal, result, proof or experimental implementation with a credible alternative and an independent check. Use for explicit Boost requests or a consequential weakness in a specific scientific claim.
license: MIT
metadata:
  version: "1.11.0"
---

# Throughline Boost

Improve the research claim through a serious attempt to overturn it. When the mechanism fails, preserve the question and develop a replacement that makes a different prediction. Return the strongest revision, the decisive check and remaining uncertainty. For an open search for a new proposal use [Throughline discovery](../throughline/SKILL.md).

Use the challenge where it can change the scientific answer. Test the claimed advance against the closest method, reconstruct the weakest inference or run a matched comparison with a simpler rival. Choose the test that matters for this candidate. Explain what changed and how to reproduce it.

Answer inline by default. Create a PDF, HTML page, slide deck, visualization or other extra deliverable only when the user explicitly requests it for this task. A previous request, an input document or a request for polish does not carry that permission forward. Keep necessary research code, data and records.

## Start with the actual candidate

Use the user's existing draft or implementation as the baseline when present. Identify the one criterion most likely to change their decision and a property the revision must preserve. Give the owner the smallest check that can expose a weakness. Ask for the strongest supported claim and a precise reference to the version checked. If progress stalls, request the smallest reproducible case or partial candidate.

Choose the route from the deliverable. Set it explicitly when wording is ambiguous.

| Route | Owner delivers | Fresh challenger does |
|---|---|---|
| `improvement` | A revised mechanism, argument or study design and its advantage | Use the closest prior result to propose a weaker premise, new boundary case or improvement under matched conditions. |
| `investigation` | A source-linked explanation and a competing prediction | Try a simpler account such as measurement bias or extra compute. Seek the observation that separates the two explanations. |
| `coding` | A scoped change to research code and the original failing case | Replay the affected experiment entry point and a boundary case. Check that the metric and baseline remain comparable. |

## Make the second opinion useful

Use a separate session. Give it the original goal and permitted primary materials first. Have it choose its test before reading the owner's rationale. Then give it the exact candidate and evidence. A public challenge can see the candidate. Only describe work as blind when the history, tools and inputs were isolated.

- A failed requirement goes back to the owner with the failed input, expected and observed behavior, and evidence. The reviewer repeats that case on the repair and checks for collateral regressions.
- A promising alternative includes the replacement itself and its tradeoff. The Lead requests a revision only if adopting it could materially improve the result. The existing owner applies it within scope. If it loses the comparison, keep the stronger version and explain why.
- Run affordable checks now within scope. If an input is missing, look for another observation that separates the predictions. Report what the reviewer actually checked and which inference remains uncertain.

Use [the shared handoff protocol](../codex-research-orchestrator/references/work-modes.md) for the session-bound Bridge. Plan `mode: "boost"` with `specification.route` and `requireChecks: true`. Read the retest evidence when a step reopens. The Lead spot-checks the final candidate against the original goal. The user never has to relay a review.
