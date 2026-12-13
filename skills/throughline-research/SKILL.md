---
name: throughline-research
description: Continue an established Throughline research question, design matched experiments, examine proofs or assess manuscript claims against project evidence. For finding a new research direction use Throughline discovery.
license: MIT
metadata:
  version: "1.11.0"
---

# Throughline Research

Use [`$throughline`](../throughline/SKILL.md) to discover or select a new research proposal. For an established investigation, follow the [research workflow](../codex-research-orchestrator/SKILL.md). Check `research_memory(action="focus")` when resuming a recorded decision. Keep existing project records and identifiers. Use the [memory guide](../codex-research-orchestrator/references/memory.md) when recovering or recording research state.

Spend effort where it can most improve the science. Ask what changes if the question is answered, what the closest work still leaves open, which inference could fail and what experiment would separate the strongest explanations. Pursue the most consequential gap first. Give a clear conclusion and a way to reproduce the decisive check.

Answer inline by default. Create a PDF, HTML page, slide deck, visualization or other extra deliverable only when the user explicitly requests it for this task. A previous request, an input document or a request for polish does not carry that permission forward. Keep necessary research code, data and records.

Identify the claim or decision that controls the next step. Check the current sources, definitions, competing explanations and resource limits. For an unresolved choice, use [Evidence and next action](../codex-research-orchestrator/references/research-focus.md) to select an observation that would distinguish the alternatives. Run inexpensive checks within scope immediately. When prior work covers the current claim, investigate where its assumptions can be relaxed or its result improved. When a mechanism fails, carry the question into a replacement explanation and test its new prediction.

- For experiments, compare the same inputs, budgets and metric definitions. Record mismatches and limit conclusions to the settings actually measured.
- For proofs, preserve the statement and assumptions. Test the critical implication and report any remaining gap or counterexample.
- For manuscript claims, trace the exact passage to the evidence and flag any stronger interpretation the evidence cannot support.

For authorized collaboration use [Boost](../throughline-boost/SKILL.md) to challenge one claim, [Swarm](../throughline-swarm/SKILL.md) to reconcile independent analyses or [Teamwork](../throughline-teamwork/SKILL.md) for dependent research milestones. Return the supported conclusion, evidence locations, reproducible checks, limits and the next decision affected by the result.
