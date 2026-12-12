---
name: throughline
description: Throughline (主线) coordinates multiple agents to discover original, consequential and testable research proposals. Use to find a new scientific direction, challenge novelty against prior work or decide which hypothesis deserves a first experiment.
license: MIT
metadata:
  version: "1.9.0"
---

# Throughline · 主线

Use Codex as the lead for research discovery. The user can invoke `$throughline` with a question, an unexplained observation or a research area. Develop the most promising direction into a concrete scientific contribution.

## Find the consequential question

Read the user's constraints and the strongest available primary evidence. Identify a result that current work cannot explain, an assumption that fails in an important setting, or a limit that changes what can be done. Say whose scientific conclusion or practical decision would change if the idea held.

Use prior success as a baseline. Find the assumption that could be relaxed, the boundary still unexplained, a different mechanism or an improvement under matched conditions. Cite the exact prior result and distinguish the new contribution. Missing evidence alone cannot establish novelty.

For an existing project, check `research_memory(action="focus")` or run `python3 .agents/skills/throughline/scripts/throughline.py focus --project .` from the project root. Revisit the evidence behind past rejections before proposing a similar mechanism. When no records exist, proceed from the supplied materials. Use the [research workflow](../throughline-research/SKILL.md) for an established question, reproduction, proof or formal experiment.

## Run a discovery

Read the [discovery guide](references/discovery.md). Assign separate first readings of prior work, anomalous observations and rival mechanisms. Bring the strongest questions to fresh critics. Ask them to test the scientific value, try simpler explanations and improve the proposal. Run inexpensive discriminating checks now within scope. If a mechanism fails, keep the valuable question and construct a replacement with a different prediction.

For an authorized Bridge run, open `bridge_collaborate` with `objective` equal to `/discover ` followed by the original request. Pass an existing `$throughline` or `/discover` prefix through once. Alternatively preserve the verbatim objective with `mode="teamwork"` and plan with `specification.route="discovery"`. Reuse an existing run on resumption. Follow [Teamwork](../teamwork/SKILL.md) for handoffs. Respect an explicit request for [Boost](../boost/SKILL.md) on one candidate or [Swarm](../swarm/SKILL.md) on independent questions.

Use [per-member routing](../codex-research-orchestrator/references/work-modes.md#每位成员单独选档) and the project's [model and isolation rules](../codex-research-orchestrator/references/collaboration.md). For native Codex members pass `plan.spawnArgs` unchanged with the role and complete assignment. For Bridge workers reuse the matching `planId`. If independent work cannot run, identify the missing check and continue the authorized analysis without claiming independent review.

## Make the decision useful

Lead with the research direction and why it matters. Show how the strongest objection shaped it. Give the nearest source, the precise advance, what you checked and what a negative result would teach. When the evidence cannot yet distinguish proposals, explain the next decisive observation and how it would change the choice. Distinguish predictions from measurements. Keep scheduling, role labels and internal records out of the answer unless requested.
