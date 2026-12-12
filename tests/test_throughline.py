"""Throughline primary entry, project defaults and compatibility checks."""

import json
import subprocess
import sys
import tempfile
import unittest
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
SKILLS = Path(".agents/skills")
LEGACY = "codex-research-orchestrator"
NEW = (
    "throughline",
    "throughline-general",
    "throughline-engineering",
    "throughline-writing",
    "throughline-research",
)
PROFILE = Path(".throughline/domain.json")


class ThroughlineTests(unittest.TestCase):
    def setUp(self):
        tmp = tempfile.TemporaryDirectory()
        self.addCleanup(tmp.cleanup)
        self.root = Path(tmp.name).resolve()
        self.project = self.root / "project with spaces"
        self.project.mkdir()

    def cli(self, *args, script=None, code=0, project=None, data=None):
        p = subprocess.run(
            [
                sys.executable,
                "-B",
                script or ROOT / "setup.py",
                "--project",
                project or self.project,
                "--json",
                *args,
            ],
            input=data,
            capture_output=True,
            text=True,
            check=False,
        )
        self.assertEqual(p.returncode, code, p.stdout + p.stderr)
        return json.loads(p.stdout)

    def test_new_and_legacy_entries_survive_copy_without_repository(self):
        installed = self.cli("install", "--skill-only")
        self.assertEqual(set(installed["throughline_skills"]), set(NEW))
        self.assertEqual(set(installed["collaboration_skills"]), {"boost", "swarm", "teamwork"})
        for name in (*NEW, LEGACY, "boost", "swarm", "teamwork"):
            skill = self.project / SKILLS / name
            self.assertIn("name: " + name, (skill / "SKILL.md").read_text())
            self.assertTrue((skill / "LICENSE").is_file())
        entry = self.project / SKILLS / "throughline/scripts/throughline.py"
        self.assertTrue(self.cli("doctor", script=entry)["throughline_ready"])
        self.assertIn("$throughline", installed["next_action"])
        self.assertFalse((self.project / ".research-memory").exists())
        other = self.root / "another"
        self.cli("install", "--skill-only", project=other, script=entry)
        self.assertTrue((other / SKILLS / "throughline-writing/SKILL.md").is_file())
        self.assertFalse((other / ".research-orchestrator/runtime").exists())

    def test_domain_is_explicit_idempotent_and_preserved(self):
        self.assertEqual(self.cli("domain")["domain"], "general")
        self.assertEqual(list(self.project.iterdir()), [])
        (self.project / "controls.md").write_text("existing record")
        self.assertEqual(self.cli("domain")["domain"], "research")
        saved = self.cli("domain", "--set", "engineering")
        self.assertEqual(saved["changed"], [str(PROFILE)])
        self.assertEqual(self.cli("domain", "--set", "engineering")["changed"], [])
        older = self.cli("domain", "--set", "writing")["backup"]
        self.assertEqual(json.loads((self.project / older / PROFILE).read_text())["domain"], "engineering")
        self.cli("install")
        self.assertEqual(self.cli("doctor")["checks"]["domain"]["domain"], "writing")
        self.assertEqual(self.cli("install", "--upgrade")["changed"], [])
        self.assertEqual((self.project / "controls.md").read_text(), "existing record")
        self.assertFalse((self.project / ".research-memory").exists())

    def test_domain_invalid_files_and_races_are_preserved(self):
        file = self.project / PROFILE
        file.parent.mkdir()
        for body in (
            '{"domain":"wrong"}',
            '{"domain":"general","domain":"research"}',
            '{"domain":"writing","token":"unrelated"}',
            " " * 17000,
        ):
            file.write_text(body)
            self.cli("domain", "--set", "writing", code=2)
            self.assertEqual(file.read_text(), body)
        file.unlink()
        outside = self.root / "outside"
        outside.write_text('{"domain":"general"}')
        file.symlink_to(outside)
        self.cli("domain", "--set", "engineering", code=2)
        self.assertEqual(outside.read_text(), '{"domain":"general"}')
        file.unlink()
        lock = file.with_suffix(".lock")
        lock.write_text("other writer")
        self.cli("domain", "--set", "general", code=2)
        self.assertEqual(lock.read_text(), "other writer")
        self.assertFalse(file.exists())

    def test_private_workflows_are_not_overwritten(self):
        local = self.project / SKILLS / "throughline-writing/SKILL.md"
        local.parent.mkdir(parents=True)
        local.write_text("independent workflow")
        self.assertEqual(self.cli("install")["throughline_skills"]["throughline-writing"], "unmanaged")
        self.assertEqual(local.read_text(), "independent workflow")
        self.assertFalse(self.cli("doctor")["throughline_ready"])

    def test_memory_uses_project_controls_without_scientific_templates(self):
        self.cli("domain", "--set", "writing")
        (self.project / "brief.md").write_text("A short announcement")
        init = self.cli("memory", "--", "init", "--control", "brief.md")
        self.assertEqual(init["controls"], ["brief.md"])
        entry = {
            "author": "editor",
            "title": "Style choice",
            "kind": "decision",
            "scope": "intro",
            "summary": "Open with the date",
            "body": "Put the date in the first sentence.",
        }
        result = self.cli("memory", "--", "api", "record", data=json.dumps(entry))
        row = self.cli("memory", "--", "api", "read", data=json.dumps({"id": result["id"]}))
        self.assertEqual(row["summary"], entry["summary"])
        self.assertEqual(self.cli("domain")["domain"], "writing")
        self.assertFalse((self.project / "charter.md").exists())


if __name__ == "__main__":
    unittest.main()
