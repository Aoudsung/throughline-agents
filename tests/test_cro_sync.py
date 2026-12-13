"""Exercise publishing and recovery only against a disposable home directory."""

import importlib.util
import json
import os
import shutil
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
OLD = (b"installed", 0o644)
NEW = (b"current", 0o755)
LOCAL = (b"local decision", 0o600)


class SyncTests(unittest.TestCase):
    def setUp(self):
        scratch = tempfile.TemporaryDirectory()
        self.addCleanup(scratch.cleanup)
        self.home = Path(scratch.name).resolve()
        home = patch.object(sync, "HOME", self.home)
        home.start()
        self.addCleanup(home.stop)
        self.backups = self.home / ".codex/backups"

    def test_first_adoption_repeat_and_changed_local_copy(self):
        sync.atomic(self.home / "skill", OLD)
        groups = {"skill": ("local", NEW)}
        with self.assertRaises(ValueError):
            sync.plan(groups, {})
        sync.publish(sync.plan(groups, {}, adopt=True), self.backups)
        self.assertEqual(sync.plan(groups, {"skill": NEW}), {})
        self.assertIsNone(sync.publish({}, self.backups))
        sync.atomic(self.home / "skill", LOCAL)
        for adopt in (False, True):
            with self.assertRaises(ValueError):
                sync.plan(groups, {"skill": NEW}, adopt=adopt)
        self.assertEqual(sync.data(self.home / "skill"), LOCAL)

    def test_recovery_restores_modes_and_protects_new_edits(self):
        sync.atomic(self.home / "a", OLD)
        sync.atomic(self.home / "c", NEW)
        saved = sync.publish({"a": (OLD, NEW), "b": (None, LOCAL), "c": (NEW, None)}, self.backups)
        sync.atomic(self.home / "a", LOCAL)
        with self.assertRaises(ValueError):
            sync.restore(saved.name)
        self.assertEqual(sync.data(self.home / "b"), LOCAL)
        sync.atomic(self.home / "a", NEW)
        sync.publish(sync.restore(saved.name), self.backups)
        self.assertEqual(sync.data(self.home / "a"), OLD)
        self.assertIsNone(sync.data(self.home / "b"))
        self.assertEqual(sync.data(self.home / "c"), NEW)
        self.assertEqual(sync.restore(saved.name), {})

    def test_failure_during_batch_reverts_any_prior_writes(self):
        sync.atomic(self.home / "a", OLD)
        sync.atomic(self.home / "b", OLD)
        original = sync.atomic

        def interrupt(path, content):
            if path == self.home / "b":
                raise OSError("simulated disk failure")
            original(path, content)

        with patch.object(sync, "atomic", side_effect=interrupt), self.assertRaises(OSError):
            sync.publish({"new": (None, NEW), "a": (OLD, NEW), "b": (OLD, NEW)}, self.backups)
        self.assertEqual(sync.data(self.home / "a"), OLD)
        self.assertEqual(sync.data(self.home / "b"), OLD)
        self.assertIsNone(sync.data(self.home / "new"))

    def test_concurrent_edit_is_preserved_and_aborts_publication(self):
        sync.atomic(self.home / "a", OLD)
        sync.atomic(self.home / "b", LOCAL)
        with self.assertRaises(ValueError):
            sync.publish({"a": (OLD, NEW), "b": (OLD, NEW)}, self.backups)
        self.assertEqual(sync.data(self.home / "a"), OLD)
        self.assertEqual(sync.data(self.home / "b"), LOCAL)

    def test_retire_only_registered_previous_program_sources(self):
        root = ".local/share/agent-bridge/"
        prior = {
            root + "src/obsolete.mjs": OLD,
            root + "data/bridge.sqlite": LOCAL,
            "archived/.agents/skills/swarm/SKILL.md": OLD,
            "p/project.md": LOCAL,
        }
        for key, payload in prior.items():
            sync.atomic(self.home / key, payload)
        groups = {root + "src/new.mjs": ("bridge", NEW)}
        changes = sync.plan(groups, prior)
        self.assertEqual(set(changes), {root + "src/obsolete.mjs", root + "src/new.mjs"})
        sync.atomic(self.home / (root + "src/obsolete.mjs"), LOCAL)
        with self.assertRaises(ValueError):
            sync.plan(groups, prior)

    def test_migrate_legacy_skills_only_in_registered_unmodified_trees(self):
        keys = [
            "p/.agents/skills/throughline-general/SKILL.md",
            ".codex/skills/throughline-writing/SKILL.md",
            "archived/.agents/skills/throughline-general/SKILL.md",
            "p/.agents/skills/throughline-engineering/SKILL.md",
            "p/.agents/skills/throughline-writing/SKILL.md",
        ]
        prior = dict.fromkeys(keys, OLD)
        for key in keys:
            sync.atomic(self.home / key, OLD)
        sync.atomic(self.home / keys[3], LOCAL)
        sync.atomic((self.home / keys[4]).with_name("notes"), LOCAL)
        groups = {"p/.research-orchestrator/install.json": ("p", NEW),
                  ".codex/skills/throughline/SKILL.md": ("global", NEW)}
        changes = sync.plan(groups, prior)
        self.assertEqual(set(changes), set(keys[:2]) | groups.keys())
        saved = sync.publish(changes, self.backups)
        self.assertFalse((self.home / keys[0]).exists())
        self.assertEqual(sync.data(self.home / keys[3]), LOCAL)
        sync.publish(sync.restore(saved.name), self.backups)
        for key in keys[:2]:
            self.assertEqual(sync.data(self.home / key), OLD)

    def test_renamed_modes_retire_clean_copies_and_preserve_private_variants(self):
        previous = {}
        desired = {}
        for folder, prefix in (("p/.agents/skills/", ""), (".codex/skills/", "codex_")):
            for mode in sync.SHORT_MODES:
                key = folder + prefix + mode + "/SKILL.md"
                previous[key] = OLD
                sync.atomic(self.home / key, OLD)
                desired[folder+"throughline-"+mode+"/SKILL.md"] = ("skills", NEW)
        desired["p/.research-orchestrator/install.json"] = ("p", NEW)
        desired[".local/share/agent-bridge/release-manifest.json"] = ("global", NEW)
        custom = ".codex/skills/codex_swarm/SKILL.md"
        sync.atomic(self.home / custom, LOCAL)
        saved = sync.publish(sync.plan(desired, previous), self.backups)
        for key in previous:
            if key != custom:
                self.assertFalse((self.home / key).parent.exists())
        self.assertEqual(sync.data(self.home / custom), LOCAL)
        sync.publish(sync.restore(saved.name), self.backups)
        self.assertEqual(sync.data(self.home / "p/.agents/skills/teamwork/SKILL.md"), OLD)

    def test_archive_is_stable_and_unsafe_entries_are_refused(self):
        self.assertEqual(sync.pack({"b": NEW, "a": OLD}), sync.pack({"a": OLD, "b": NEW}))
        for key in ("../other", "/etc/outside"):
            archive = self.home / "sample.zip"
            archive.write_bytes(sync.pack({key: OLD}))
            with self.assertRaises(ValueError):
                sync.unpack(archive)
        (self.home / "link").symlink_to(self.home / "missing")
        with self.assertRaises(ValueError):
            sync.atomic(self.home / "link" / "file", NEW)

    def test_local_secrets_and_archives_never_enter_a_distribution(self):
        for name in (
            "credentials.json",
            "mcp_config.json",
            "targets.json",
            "secrets-local.json",
            "events.jsonl",
            "pi-session-1.html",
            "previous.zip",
            "id_ed25519",
            "key.P12",
            "codex-route",
            "effort_policy.py",
            "route-spawn",
            "desktop_proxy.py",
            "desktop-models.before-update.json",
            "desktop-settings.json",
        ):
            candidate = self.home / name
            sync.atomic(candidate, LOCAL)
            with self.assertRaises(ValueError):
                list(sync.files(self.home))
            candidate.unlink()

    def test_router_distribution_guard_checks_paths_and_content(self):
        for name, body in (
            ("src/Luna-Router/other", b"binary"),
            ("scripts/renamed", b"from effort_policy import example"),
            ("lib/file.dat", b"PK\x03\x04test"),
            ("desktop-runs/notes", b"test"),
        ):
            with self.subTest(name=name), self.assertRaises(ValueError):
                sync.check_public_file(name, body)
        for name in ("core/router-client.mjs", "domain/router-eval.mjs", "runtime/router-service.mjs"):
            sync.check_public_file(name, (ROOT / sync.BRIDGE / "src" / name).read_bytes())

    def test_guard_reads_the_index_and_blocks_renamed_staged_bytes(self):
        git = shutil.which("git")
        if not git:
            self.skipTest("Git not installed")
        env = {k: v for k, v in os.environ.items() if not k.startswith("GIT_")}
        def run(*cmd):
            return subprocess.run(cmd, cwd=self.home, capture_output=True, env=env)
        self.assertEqual(run(git, "init", "-q").returncode, 0)
        hook = self.home / ".git/hooks/pre-commit"
        hook.parent.mkdir(exist_ok=True)
        shutil.copyfile(ROOT / sync.BRIDGE / "scripts/distribution_guard.py", hook)
        hook.chmod(0o755)
        commit = (git, "-c", "user.name=Test", "-c", "user.email=test@example.com",
                  "-c", "core.hooksPath=.git/hooks", "-c", "commit.gpgsign=false", "commit", "-qm", "test")
        candidate = self.home / "renamed.txt"
        candidate.write_bytes(b"from effort_policy import example")
        self.assertEqual(run(git, "add", "-f", candidate.name).returncode, 0)
        candidate.write_bytes(b"documentation only")
        blocked = run(*commit)
        self.assertNotEqual(blocked.returncode, 0)
        self.assertIn(b"Router implementation excluded", blocked.stderr)
        self.assertEqual(run(git, "add", "-f", candidate.name).returncode, 0)
        self.assertEqual(run(*commit).returncode, 0)

    def test_bridge_release_refuses_private_tree_before_writing_manifest(self):
        scripts = self.home / "scripts"
        scripts.mkdir()
        for name in ("sync-release.py", "distribution_guard.py"):
            shutil.copyfile(ROOT / sync.BRIDGE / "scripts" / name, scripts / name)
        (self.home / "package.json").write_text('{"version":"1.0.0"}')
        sync.atomic(self.home / "src/luna-router/private", LOCAL)
        result = subprocess.run([sys.executable, "-IB", scripts / "sync-release.py"],
                                cwd=self.home, capture_output=True)
        self.assertNotEqual(result.returncode, 0)
        self.assertIn(b"Local Router file excluded", result.stderr)
        self.assertFalse((self.home / sync.RELEASE).exists())

    def test_projects_only_needs_no_global_install_or_private_library(self):
        source, clean = sync.stage_bundle(self.home)
        project = self.home / "project"
        project.mkdir()
        sync.atomic(project / "state.md", LOCAL)
        config = {
            "projects_only": True,
            "archives": [str(self.home / "release.zip")],
            "projects": [{"path": str(project), "install_missing": True}],
        }
        with patch.object(sync, "ROOT", source):
            for i in range(2):
                stage = self.home / f"stage-{i}"
                stage.mkdir()
                _, groups = sync.build_targets(config, stage, {}, first=(i == 0))
                self.assertFalse(any(name.startswith((".local/", ".codex/")) for name in groups))
                changes = sync.plan(groups, {})
                if i == 0:
                    sync.publish(changes, self.backups)
                else:
                    self.assertFalse(changes)
        self.assertEqual(sync.data(project / sync.RECEIPT), sync.data(clean / sync.RECEIPT))
        self.assertEqual(sync.data(project / "state.md"), LOCAL)
        self.assertFalse((project / ".research-memory").exists())

    def test_real_bundle_preserves_documents_and_does_not_initialize_research(self):
        bundle, clean = sync.stage_bundle(self.home)
        project = self.home / "research"
        for name in ("project.md", "AGENTS.md", "state.md", ".agents/roles/implementer.md"):
            sync.atomic(project / name, LOCAL)
        notices = {}
        entries = sync.project_entries(project, clean, notices=notices)
        self.assertFalse(notices)
        self.assertIn(sync.BASELINES / "files/.agents/roles/implementer.md", entries)
        self.assertIn(sync.RUNTIME / "src/core/router-client.mjs", entries)
        self.assertNotIn(Path("project.md"), entries)
        self.assertNotIn(Path(".agents/roles/implementer.md"), entries)
        for key, value in entries.items():
            sync.atomic(project / key, value)
        self.assertFalse((project / ".research-memory").exists())
        self.assertFalse((project / ".agent-bridge").exists())
        self.assertEqual(sync.data(project / "state.md"), LOCAL)
        self.assertEqual(sync.project_entries(project, clean), entries)
        self.assertFalse((bundle / "benchmarks").exists())
        self.assertFalse((bundle / "docs/antigravity-orchestration.md").exists())
        self.assertIn("throughline-boost", {Path(p).name for p in json.loads(entries[sync.RECEIPT][0])["components"]})
        sync.atomic(project / sync.BASELINES / "files/project.md", OLD)
        sync.project_entries(project, clean, static=True, notices=notices)
        self.assertFalse(notices)
        sync.project_entries(project, clean, notices=notices)
        self.assertIn("project.md", json.loads(next(iter(notices.values()))[1][0])["updates"])
        self.assertEqual(sync.data(project / "project.md"), LOCAL)


if __name__ == "__main__":
    unittest.main()
