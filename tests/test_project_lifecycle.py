"""Exercise the real command in a disposable home, without global clients or services."""

import importlib.util
import json
import os
import runpy
import subprocess
import sys
import tempfile
import unittest
from pathlib import Path
from unittest.mock import patch

ROOT = Path(__file__).resolve().parents[1]
spec = importlib.util.spec_from_file_location("cro_sync", ROOT / "tools/cro_sync.py")
sync = importlib.util.module_from_spec(spec)
spec.loader.exec_module(sync)


class ProjectLifecycle(unittest.TestCase):
    def setUp(self):
        temp = tempfile.TemporaryDirectory()
        self.addCleanup(temp.cleanup)
        self.home = Path(temp.name).resolve()
        self.env = dict(os.environ, HOME=str(self.home))
        self.project = self.home / "study with spaces"
        self.cli = ROOT / "tools/cro_sync.py"
        self.config = self.home / ".config/cro-sync/targets.json"
        self.snapshot = self.home / ".local/share/cro-sync/last.zip"
        self.backups = self.home / ".codex/backups"
        self.run_cli(ROOT / "setup.py", "install", "--project", self.project)
        self.preserved = {
            "AGENTS.md": b"Use codex-research-orchestrator. Keep the study blinded.\n",
            "project.md": b"prior plan\n",
            "state.md": b"ongoing\n",
            ".research-memory/memory.sqlite3": b"\x00unmodified",
            ".agent-bridge/bridge.sqlite": b"work in progress",
            ".agents/skills/unrelated/SKILL.md": b"mine",
            ".agents/roles/critic.md": b"custom",
            str(sync.RUNTIME / "data/run.sqlite"): b"local DB",
            str(sync.SKILLS / sync.MAIN / "notes.md"): b"field notes",
        }
        for name, body in self.preserved.items():
            sync.atomic(self.project / name, (body, 0o600))
        self.skill = self.project / sync.SKILLS / sync.MAIN / "SKILL.md"
        self.policy = self.project / sync.OVERRIDE

    def run_cli(self, *args, code=0):
        result = subprocess.run([sys.executable, "-IB", *args], cwd=self.home, env=self.env,
                                capture_output=True, text=True, timeout=45)
        self.assertEqual(result.returncode, code, result.stdout + result.stderr)
        return result.stdout + result.stderr

    def action(self, action, *opts, code=0):
        return self.run_cli(self.cli, action, "--project", self.project, *opts, code=code)

    def register(self):
        other = self.home / "other"
        self.run_cli(ROOT / "setup.py", "install", "--project", other)
        config = {"projects_only": True, "archives": [], "projects": [
            {"path": str(self.project), "static_only": True, "install_missing": True},
            {"path": str(other)}]}
        sync.atomic(self.config, (sync.dump(config), 0o600))
        bundle, _ = sync.stage_bundle(self.home)
        self.cli = bundle / "tools/cro_sync.py"
        self.run_cli(self.cli)
        return config

    def assert_preserved(self):
        for name, body in self.preserved.items():
            self.assertEqual(sync.data(self.project / name), (body, 0o600), name)

    def test_registered_roundtrip_and_ordinary_sync_while_paused(self):
        config = self.register()
        old = sync.data(self.snapshot)
        self.action("disable", "--check", code=1)
        self.assertTrue(self.skill.exists())
        self.assertFalse(self.policy.exists())
        count = len(list(self.backups.iterdir()))
        self.action("disable")
        self.action("disable")
        self.assertEqual(len(list(self.backups.iterdir())), count + 1)
        self.assertIn(sync.POLICY, self.policy.read_bytes())
        self.assertFalse((self.project / sync.LAUNCHER).exists())
        for name in sync.SUITE:
            self.assertFalse((self.project / sync.SKILLS / name / "SKILL.md").exists())
        self.assertTrue(json.loads(self.config.read_bytes())["projects"][0]["disabled"])
        self.assert_preserved()
        self.run_cli(ROOT / "setup.py", "install", "--project", self.project, "--upgrade", code=2)
        self.run_cli(self.cli, "--check")
        self.run_cli(self.cli)
        self.assertEqual(sync.data(self.snapshot), old)
        self.assertFalse(self.skill.exists())
        self.assertTrue((self.home / "other" / sync.SKILLS / sync.MAIN / "SKILL.md").exists())
        self.action("enable", "--check", code=1)
        self.action("enable")
        self.action("enable", "--check")
        self.assertFalse(self.policy.exists())
        self.assertTrue(self.skill.exists())
        self.assertTrue((self.project / sync.LAUNCHER).exists())
        self.assertEqual(json.loads(self.config.read_bytes()), config)
        self.run_cli(self.cli, "--check")
        self.assert_preserved()

    def test_remove_paused_registration_and_rollback(self):
        config = self.register()
        self.action("disable")
        self.action("uninstall", "--check", code=1)
        self.action("uninstall")
        backup = max(self.backups.iterdir()).name
        self.action("uninstall")
        self.assertFalse(self.skill.exists())
        self.assertFalse((self.project / sync.RECEIPT).exists())
        self.assertFalse((self.project / sync.MARKER).exists())
        self.assertFalse((self.project / sync.RUNTIME / "package.json").exists())
        self.assertEqual(json.loads(self.config.read_bytes())["projects"], config["projects"][1:])
        self.assertFalse(any(k.startswith(self.project.name + "/") for k in sync.unpack(self.snapshot)))
        self.run_cli(self.cli, "--check")
        self.assert_preserved()
        self.run_cli(self.cli, "--rollback", backup)
        self.assertTrue((self.project / sync.MARKER).exists())
        self.action("enable")
        self.assertTrue(self.skill.exists())
        self.assert_preserved()

    def test_standalone_uninstall_preserves_edits_and_ignores_untrusted_paths(self):
        metadata = self.project / sync.RECEIPT
        receipt = json.loads(metadata.read_bytes())
        receipt["components"][str(sync.SKILLS / sync.MAIN)]["files"].append("../../../project.md")
        metadata.write_bytes(sync.dump(receipt))
        edited = self.project / sync.RUNTIME / "README.md"
        edited.write_text("custom")
        self.action("uninstall")
        self.assertFalse(self.skill.exists())
        self.assertFalse(self.config.exists())
        self.assertFalse(metadata.exists())
        self.assertEqual(edited.read_text(), "custom")
        self.assertIn(sync.POLICY, self.policy.read_bytes())
        self.assert_preserved()

    def test_override_edits_collision_and_foreign_mount(self):
        self.policy.write_bytes(b"Original\r\n")
        self.action("disable")
        self.policy.write_bytes(self.policy.read_bytes() + b"New note\n")
        self.skill.write_bytes(b"replacement")
        self.action("enable", code=2)
        self.assertEqual(self.skill.read_bytes(), b"replacement")
        self.skill.unlink()
        self.action("enable")
        self.assertEqual(self.policy.read_bytes(), b"Original\r\nNew note\n")
        self.skill.write_bytes(b"local edit")
        self.action("uninstall", code=2)
        self.assertTrue((self.project / sync.RECEIPT).exists())
        self.skill.unlink()
        self.skill.symlink_to(self.project / "project.md")
        self.action("disable", code=2)
        self.action("uninstall", code=2)
        self.assert_preserved()

    def test_connections_preserve_other_servers_and_restore_exact_files(self):
        setup = self.cli.parents[1] / "skills" / sync.MAIN / "scripts/research_setup.py"
        helpers = runpy.run_path(str(setup))
        originals = {}
        for client in helpers["AGENTS"]:
            _, record, config = helpers["connection_paths"](client)
            entries = {"cro_agent_bridge": {"command": "node", "args": ["bridge"], "env": {}}}
            sync.atomic(self.project / record, (sync.dump({"client": client, "generated": entries,
                                                           "applied": entries}), 0o600))
            initial = ('[mcp_servers.custom]\ncommand="mine"\n' if client == "codex"
                       else '{"mcpServers":{"custom":{"command":"mine"}}}')
            content = helpers["merged_config"](client, initial, {}, entries).encode()
            originals[self.project / config] = (content, 0o600)
            sync.atomic(self.project / config, originals[self.project / config])
        self.action("disable")
        for path in originals:
            self.assertIn("custom", path.read_text())
            self.assertNotIn("cro_agent_bridge", path.read_text())
        previous = path.read_bytes()
        path.write_bytes(previous + b"\n")
        self.action("enable", code=2)
        self.assertFalse(self.skill.exists())
        path.write_bytes(previous)
        self.action("enable")
        for path, content in originals.items():
            self.assertEqual(sync.data(path), content)
        self.action("uninstall")
        for path in originals:
            self.assertIn("custom", path.read_text())
            self.assertNotIn("cro_agent_bridge", path.read_text())
        self.assert_preserved()

    def test_explicit_scope_required(self):
        self.run_cli(self.cli, "uninstall", code=2)
        self.run_cli(self.cli, "--project", self.project, code=2)
        self.run_cli(self.cli, "disable", "--project", self.home, code=2)
        self.action("disable", "--adopt", code=2)
        self.action("enable", "--rollback", "unknown", code=2)
        self.assertTrue(self.skill.exists())

    def test_modes_only_build_keeps_global_entry_points_absent(self):
        bundle, _ = sync.stage_bundle(self.home)
        tools = self.home / ".codex/luna-router"
        sync.atomic(tools / "codex-route", (b"", 0o700))
        sync.atomic(tools / "effort_policy.py", (b"", 0o600))
        portable = self.home / "portable"
        for name in sync.MODES:
            sync.atomic(portable / "skills" / name / "SKILL.md", (b"mode", 0o644))
            sync.atomic(portable / "dist" / (name + ".skill"), (b"pack", 0o644))
        config = {"global_skills": "modes", "portable": str(portable), "archives": [],
                  "projects": [{"path": str(self.project)}]}
        stage = self.home / "stage"
        stage.mkdir()
        with patch.object(sync, "HOME", self.home), patch.object(sync, "ROOT", bundle), \
                patch.object(sync, "stage_portable", return_value=portable):
            _, groups = sync.build_targets(config, stage, {})
        global_names = {Path(key).parts[2] for key in groups if key.startswith(".codex/skills/")}
        self.assertEqual(global_names, set(sync.MODES))
        self.assertIn(".local/share/agent-bridge/release-manifest.json", groups)
        self.assertIn(str(self.skill.relative_to(self.home)), groups)

    def test_modes_only_diagnostics_still_detect_broken_services(self):
        report = dict(skill=False, controller=True, luna=True, levels=["high"], router=True,
                      catalog_ready=True, release="v", scope="global", drift=[], skill_drift=[])
        with patch.object(sync.subprocess, "run") as doctor, patch("builtins.print"):
            doctor.return_value = subprocess.CompletedProcess([], 1, json.dumps(report))
            self.assertEqual(sync.router_health("v", modes_only=True), 0)
            self.assertEqual(sync.router_health("v"), 3)
            for key, value in (("router", False), ("catalog_ready", False), ("drift", ["changed"]),
                               ("luna", False), ("release", "other"), ("check_error", "failed")):
                doctor.return_value = subprocess.CompletedProcess([], 1, json.dumps({**report, key: value}))
                self.assertEqual(sync.router_health("v", modes_only=True), 3)


if __name__ == "__main__":
    unittest.main()
