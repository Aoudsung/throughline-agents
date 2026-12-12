# Optional Collaboration Workbench

Start the local workbench when requested by the user (requires complete bundle + Node.js 24+):
```sh
python3 /path/to/project/.agents/skills/codex-research-orchestrator/scripts/research_setup.py workbench --project /path/to/project --open
```
Add `--demo` for isolated demo mode or `--port 0` if the default port is busy; never commit the private loopback URL.

Use the **中 / EN** control in the header to switch language. The overview shows the question, requests for a decision, recent tasks and findings. Choose a request to inspect it before answering. Saving a task is separate from launching it.

- **Project details** opens local documents and source availability. Technical status includes service health and worker capacity.
- **Tasks**, **Team**, **Findings** and **Updates** let the reader trace a result back to its sources. Report a missing source as unknown.
- **Settings** controls message forwarding, access, appearance and the pause on new work. Existing calls can finish during a pause. Only approve an assignment or send a reply within the user's current authorization.
