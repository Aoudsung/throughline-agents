# Install or upgrade Throughline

Use this guide when a user asks you to set up Throughline in a project. Respect their chosen project, existing permissions and requested workflow. Keep credentials, private URLs and session identifiers out of chat and commits.

## Inspect the selected project

From the framework checkout, run the read-only probe with the actual project path.

```sh
python3 setup.py probe --project ../my-project --json
```

Check existing instructions, skills, settings and records before making changes. Python 3.11+ is required. The optional Workspace and Bridge require Node.js 24+. Use each provider's own login mechanism. The presence of an executable does not establish authorization to use it.

## Install the requested components

```sh
python3 setup.py install --project ../my-project
```

Add `--dry-run` for a preview or `--skill-only` to omit the runtime. A full installation includes `$throughline`, `$throughline-research`, Boost, Swarm, Teamwork and the legacy research entry. The receipt reports any pre-existing or locally customized companion skill that it preserved. Keep existing project instructions, files and records in place.

Open the project in Codex. A suitable first request is `$throughline Find a research question that the closest published work leaves open. Use our notes to test its key assumption.` Use the installed helper at `.agents/skills/throughline/scripts/throughline.py` when the original checkout is no longer available.

## Preview a discovery plan

Start with the user's original question or observation. This preview uses Node.js 24+ and the complete bundle. It creates no database and contacts no provider.

```sh
python3 setup.py discover --project ../my-project "Can we relax the strongest assumption in the current proof?"
```

Use `$throughline` in the host to start a [research investigation](docs/throughline.md). New tasks use research defaults. Earlier task snapshots and recognized v1.8.0 profiles are preserved.

Only initialize research records for a research project where the user wants those records created. Preserve the user's exact question and any existing charter. An authorized example for a new investigation is shown below.

```sh
python3 setup.py init --project ../my-project --question "Does the improvement hold at the same budget?"
```

Projects can work from existing research records or opt into [Throughline Memory](docs/throughline.md#use-memory-with-an-existing-brief). Installing skills does not require initializing a database.

## Verify and connect

```sh
python3 setup.py doctor --project ../my-project --json
```

Check `throughline_ready`, `checks.domain`, `checks.throughline_skills` and `checks.collaboration_skills`. The separate `basic_research_ready` field reports research records and memory. A discovery session can start from existing materials without creating either.

If the user requests a provider connection, use the [Bridge setup guide](docs/mcp-setup.md). Confirm the selected client, project, allowed peers and scope. Reload the actual client after applying its configuration. Launch the optional [workspace](docs/workbench.md) with `python3 setup.py workbench --project ../my-project --open`. The printed local URL is private.

## Upgrade an existing installation

From the project directory, run `python3 .research-orchestrator/update.py --check --json`. For an authorized upgrade, apply the printed command pinned to the reviewed revision. Repeat the check using the same revision. Report the backup and any customized skills or templates that were preserved.

Old Codex Research Orchestrator installations use the same receipt, database locations and launcher. If the launcher is missing or cannot download the archive, run `python3 setup.py update --project ../my-project --source . --check` from the current checkout and remove `--check` to apply. Keep the full or skill-only selection. For multiple locally maintained installations see [manual sync](docs/local-sync.md).
