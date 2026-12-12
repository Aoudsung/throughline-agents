---
name: throughline
description: Coordinate work in Throughline (主线) when starting or resuming a project, choosing a domain, or combining multiple agents' contributions into one deliverable. Use for requests that name Throughline or need its project defaults.
license: MIT
metadata:
  version: "1.8.0"
---

# Throughline · 主线

Use Codex as the primary host. Identify the requested deliverable, the constraints that must survive each handoff, and how the user will know the work is complete. On resumption, check the latest artifact and outstanding decisions before assigning more work.

## Choose the domain

Honor an explicit domain or domain skill for this request. Otherwise read `.throughline/domain.json` in the target project when present, for example `{"domain":"engineering"}`. Use its recognized `domain` value. Without a file, infer the domain from the deliverable. If the setting is invalid, report the issue and keep the existing file and permissions intact. Resolve configuration errors before dispatch.

| Domain | What determines acceptance | Skill to read |
|---|---|---|
| `engineering` | A working change, reproduced defect or verified integration | [`$throughline-engineering`](../throughline-engineering/SKILL.md) |
| `writing` | A draft, edit or review that serves a specific reader | [`$throughline-writing`](../throughline-writing/SKILL.md) |
| `research` | A scientific claim, experiment, proof or research decision | [`$throughline-research`](../throughline-research/SKILL.md) |
| `general` | A decision, plan, coordinated delivery or other mixed outcome | [`$throughline-general`](../throughline-general/SKILL.md) |

Load the selected skill. For mixed work, apply a second domain only to the part that needs its checks. For example, editing an experiment report can stay in writing unless the user also wants the underlying result assessed. Keep research records and paper-specific checks scoped to research work.

Change the project default only when requested. From the Throughline repository run `python3 setup.py domain --project <path> --set <name>` with the target project path and a domain from the table. Verify the saved value.

## Coordinate the work

Keep a bounded task with one owner. Honor explicit collaboration modes and read the corresponding skill. When authorized collaboration would improve the result, choose by how the work fits together.

- [`$boost`](../boost/SKILL.md) challenges one candidate and retests the revision.
- [`$swarm`](../swarm/SKILL.md) combines independent contributions and reconciles disagreements.
- [`$teamwork`](../teamwork/SKILL.md) coordinates dependent milestones and final acceptance.

A project domain and a collaboration mode can be combined. Use the chosen mode's supported execution routes. Give each contributor the permitted inputs, owned output, and a check against the shared goal. Keep one writer per changed region. If a requested session is unavailable, identify the gap and distinguish local checks from independent review.

Verify the integrated result against the original request. Return the usable output, decisive evidence, and any limits that affect its use.

## Continue across sessions

Read the project's existing plan and sources before creating new records. Use the [installed helper](scripts/throughline.py) with `domain`, `doctor` or `workbench` from the project root. For a project with Throughline Memory, use `memory -- search "topic"` and `memory -- read ID` to find the decision, its source and the observation that could change it. Use the [memory guide](../codex-research-orchestrator/references/memory.md) for explicit writes. Keep existing storage paths and ask for no new database when the project already has a suitable record system. Leave the latest result, open question and next action in the agreed project record.
