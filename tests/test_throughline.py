"""Throughline primary entry, project defaults and compatibility checks."""

import hashlib
import json
import shutil
import subprocess
import sys
import tempfile
import unittest
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
SKILLS = Path(".agents/skills")
LEGACY = "codex-research-orchestrator"
NEW = ("throughline", "throughline-research")
RETIRED = ("throughline-general", "throughline-engineering", "throughline-writing")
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
        self.assertEqual(set(installed["collaboration_skills"]), {"throughline-boost", "throughline-swarm", "throughline-teamwork"})
        for name in (*NEW, LEGACY, "throughline-boost", "throughline-swarm", "throughline-teamwork"):
            skill = self.project / SKILLS / name
            self.assertIn("name: " + name, (skill / "SKILL.md").read_text())
            self.assertTrue((skill / "LICENSE").is_file())
        entry = self.project / SKILLS / "throughline/scripts/throughline.py"
        self.assertTrue(self.cli("doctor", script=entry)["throughline_ready"])
        self.assertIn("$throughline", installed["next_action"])
        self.assertFalse((self.project / ".research-memory").exists())
        other = self.root / "another"
        self.cli("install", "--skill-only", project=other, script=entry)
        self.assertTrue((other / SKILLS / "throughline-research/SKILL.md").is_file())
        self.assertFalse((other / ".research-orchestrator/runtime").exists())

    def test_scientific_default_preserves_every_legacy_profile_and_project_notes(self):
        self.assertEqual(self.cli("domain")["domain"], "research")
        self.assertEqual(list(self.project.iterdir()), [])
        profile = self.project / PROFILE
        profile.parent.mkdir()
        (self.project / "controls.md").write_text("existing record")
        for name in ("general", "research", "engineering", "writing"):
            body = json.dumps({"domain": name})
            profile.write_text(body)
            status = self.cli("domain")
            self.assertEqual((status["domain"], status["domain_source"]), ("research", "legacy"))
            self.assertEqual(profile.read_text(), body)
        self.cli("install")
        self.assertEqual(self.cli("doctor")["checks"]["domain"]["domain"], "research")
        self.assertEqual(self.cli("install", "--upgrade")["changed"], [])
        self.assertEqual(profile.read_text(), body)
        self.assertEqual((self.project / "controls.md").read_text(), "existing record")
        self.assertFalse((self.project / ".research-memory").exists())

    @unittest.skipUnless(shutil.which("node"), "Node.js 24+ required for plan preview")
    def test_preview_is_local_and_survives_installation(self):
        question = "已有相似研究，什么假设还可以放宽？"
        preview = self.cli("discover", question)
        self.assertEqual(list(self.project.iterdir()), [])
        self.assertTrue(preview["preview"])
        self.assertEqual(preview["changed"], [])
        self.assertEqual((preview["route"], preview["mode"]), ("discovery", "teamwork"))
        self.assertEqual(preview["plan"]["collaboration"]["objective"], question)
        self.assertEqual(preview["plan"]["collaboration"]["requestedStrategy"]["maxParallel"], "auto")
        self.assertEqual(preview["plan"]["steps"][-1]["stepId"], "lead-check")
        self.assertTrue(all(not step["writeRoots"] for step in preview["plan"]["steps"]))
        self.cli("install")
        entry = self.project / SKILLS / "throughline/scripts/throughline.py"
        self.assertEqual(self.cli("discover", question, script=entry)["plan"], preview["plan"])
        for path in [".research-memory", ".agent-bridge", ".throughline"]:
            self.assertFalse((self.project / path).exists())

    def test_upgrade_retires_only_unchanged_managed_skills_with_backup(self):
        self.cli("install", "--skill-only")
        manifest = self.project / ".research-orchestrator/install.json"
        receipt = json.loads(manifest.read_text())
        receipt["version"] = "1.8.0"
        for name in RETIRED:
            rel = SKILLS / name
            skill = self.project / rel / "SKILL.md"
            skill.parent.mkdir()
            skill.write_text("old " + name)
            receipt["components"][str(rel)] = {
                "kind": "collaboration-skill", "files": ["SKILL.md"],
                "file_hashes": {"SKILL.md": hashlib.sha256(skill.read_bytes()).hexdigest()},
            }
        manifest.write_text(json.dumps(receipt))
        (self.project / SKILLS / RETIRED[1] / "SKILL.md").write_text("personal change")
        (self.project / SKILLS / RETIRED[2] / "extra.md").write_text("local file")
        old = SKILLS / RETIRED[0]
        args = ("install", "--upgrade", "--skill-only")
        preview = self.cli(*args, "--dry-run")
        self.assertIn(str(old), preview["planned_changes"])
        self.assertTrue((self.project / old / "SKILL.md").exists())
        applied = self.cli(*args)
        self.assertEqual(applied["retired_skills"], [RETIRED[0]])
        self.assertEqual(set(applied["preserved_legacy_skills"]), set(RETIRED[1:]))
        self.assertFalse((self.project / old).exists())
        self.assertNotIn(str(old), json.loads(manifest.read_text())["components"])
        self.assertEqual((self.project / applied["backup"] / old / "SKILL.md").read_text(), "old " + RETIRED[0])
        self.assertEqual((self.project / SKILLS / RETIRED[1] / "SKILL.md").read_text(), "personal change")
        self.assertEqual((self.project / SKILLS / RETIRED[2] / "extra.md").read_text(), "local file")
        self.assertEqual(self.cli(*args)["changed"], [])

    def test_invalid_legacy_profiles_are_preserved(self):
        file = self.project / PROFILE
        file.parent.mkdir()
        for body in (
            '{"domain":"wrong"}',
            '{"domain":"general","domain":"research"}',
            '{"domain":"writing","token":"unrelated"}',
            " " * 17000,
        ):
            file.write_text(body)
            self.cli("domain", code=2)
            self.assertEqual(file.read_text(), body)
        file.unlink()
        outside = self.root / "outside"
        outside.write_text('{"domain":"general"}')
        file.symlink_to(outside)
        self.cli("domain", code=2)
        self.assertEqual(outside.read_text(), '{"domain":"general"}')
        file.unlink()
        lock = file.with_suffix(".lock")
        lock.write_text("other writer")
        self.cli("domain")
        self.assertEqual(lock.read_text(), "other writer")
        self.assertFalse(file.exists())

    def test_private_workflows_are_not_overwritten(self):
        local = self.project / SKILLS / "throughline-research/SKILL.md"
        local.parent.mkdir(parents=True)
        local.write_text("independent workflow")
        self.assertEqual(self.cli("install")["throughline_skills"]["throughline-research"], "unmanaged")
        self.assertEqual(local.read_text(), "independent workflow")
        self.assertFalse(self.cli("doctor")["throughline_ready"])

    def test_memory_uses_project_controls_without_scientific_templates(self):
        (self.project / "brief.md").write_text("Observation protocol")
        init = self.cli("memory", "--", "init", "--control", "brief.md")
        self.assertEqual(init["controls"], ["brief.md"])
        entry = {
            "author": "researcher",
            "title": "Reference choice",
            "kind": "decision",
            "scope": "intro",
            "summary": "Compare matched observations",
            "body": "Pair sensors at the same time.",
        }
        result = self.cli("memory", "--", "api", "record", data=json.dumps(entry))
        row = self.cli("memory", "--", "api", "read", data=json.dumps({"id": result["id"]}))
        self.assertEqual(row["summary"], entry["summary"])
        self.assertEqual(self.cli("domain")["domain"], "research")
        self.assertFalse((self.project / "charter.md").exists())


if __name__ == "__main__":
    unittest.main()
