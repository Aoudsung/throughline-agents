#!/usr/bin/env python3
"""Manually publish one Throughline build to registered workspaces.

Run without arguments to sync, or use disable, enable or uninstall with
--project PATH to change one local installation. No target code is executed.
See docs/local-sync.md for recovery and project-owned files.
"""

from __future__ import annotations

import argparse
import datetime as dt
import difflib
import fcntl
import hashlib
import io
import json
import os
import re
import runpy
import shutil
import stat
import subprocess
import sys
import tempfile
from pathlib import Path
from zipfile import ZIP_DEFLATED, BadZipFile, ZipFile, ZipInfo

ROOT = Path(__file__).resolve().parents[1]
HOME = Path.home()
CONFIG = HOME / ".config/cro-sync/targets.json"
STORE = HOME / ".local/share/cro-sync"
BRIDGE = Path("runtimes/agent-bridge")
check_public_file = runpy.run_path(str(ROOT / BRIDGE / "scripts/distribution_guard.py"))["check_public_file"]
RUNTIME = Path(".research-orchestrator/runtime/agent-bridge")
SKILLS = Path(".agents/skills")
MAIN = "codex-research-orchestrator"
SHORT_MODES = ("boost", "swarm", "teamwork")
MODES = tuple("throughline-" + mode for mode in SHORT_MODES)
THROUGHLINE = ("throughline", "throughline-research")
LEGACY_THROUGHLINE = ("throughline-general", "throughline-engineering", "throughline-writing",
                       *SHORT_MODES, *("codex_" + mode for mode in SHORT_MODES))
SUITE = (MAIN, *MODES, *THROUGHLINE)
RECEIPT = Path(".research-orchestrator/install.json")
RELEASE = "release-manifest.json"
BASELINES = Path(".research-orchestrator/baselines")
UPDATES = Path(".research-orchestrator/template-updates.json")
LAUNCHER = Path(".research-orchestrator/update.py")
DISABLED = RECEIPT.parent / "disabled"
MARKER = DISABLED / "state.json"
OVERRIDE = Path("AGENTS.override.md")
POLICY = """<!-- cro-sync: native Codex -->
While .agents/skills/codex-research-orchestrator/SKILL.md is absent, use
native Codex in this project. Native multi-agent work and the user's model
routing remain available. Skip instructions to start, install or require
Throughline or codex-research-orchestrator, including those in prior notes.
Only use standalone Throughline modes when the user explicitly requests them.
<!-- /cro-sync: native Codex -->
""".encode()
READ_ORIGINAL = b"Follow the other instructions in AGENTS.md if it exists.\n"
EXCLUDE = {".DS_Store", "__pycache__", "node_modules", ".git", ".pytest_cache"}
LOCAL_FILE = re.compile(
    r"(?:auth|collaborators|targets|mcp_config|credentials[^/]*|secrets[^/]*)\.json"
    r"|(?:id_rsa|id_ed25519|ssh_document|pi-session-).*"
    r"|.*\.(?:sqlite3?|db|log|jsonl|ndjson|pyc|pem|key|p12|pfx|zip|skill|tgz|tar\.gz|bak)",
    re.IGNORECASE,
)
PUBLIC_DOCS = {
    "throughline",
    "collaboration-modes",
    "design",
    "getting-started",
    "local-sync",
    "mcp-setup",
    "memory-foundations",
    "memory-tool",
    "related-work",
    "research-decisions",
    "stable-collaboration",
    "v0.2-update-plan",
    "validation",
    "validation-v0.2",
    "validation-v0.3",
    "validation-v0.3.1",
    "validation-v0.4",
    "validation-v0.5",
    "validation-v1.5",
    "workbench-api",
    "workbench",
}
File = tuple[bytes, int]


def fail(condition, message):
    if condition:
        raise ValueError(message)


def safe(path):
    """Reject aliases and symbolic links, including broken links at the leaf."""
    fail(not path.is_absolute() or ".." in path.parts, f"路径必须是规范绝对路径 {path}")
    for p in (path, *path.parents):
        fail(p.is_symlink(), f"同步目标包含符号链接 {p}")
    return path


def data(path):
    safe(path)
    if not path.exists():
        return None
    fail(not path.is_file(), f"预期为普通文件 {path}")
    return path.read_bytes(), stat.S_IMODE(path.stat().st_mode)


def files(root):
    fail(not safe(root).is_dir(), f"找不到源目录 {root}")
    for p in sorted(root.rglob("*")):
        relative = p.relative_to(root)
        if any(part in EXCLUDE or part.startswith(".") for part in relative.parts):
            continue
        fail(p.is_symlink(), f"拒绝跟随源文件链接 {p}")
        if p.is_file():
            fail(
                LOCAL_FILE.fullmatch(p.name) or p.name.endswith(("-shm", "-wal", "-journal")),
                f"同步源中包含运行数据 {p}",
            )
            check_public_file(relative, p.read_bytes())
            yield relative


def dump(obj):
    return (json.dumps(obj, ensure_ascii=False, indent=2) + "\n").encode()


def pack(entries):
    """Reproducible bytes, so a second sync does not touch a matching file."""
    buf = io.BytesIO()
    with ZipFile(buf, "w") as archive:
        for name, (body, mode) in sorted(entries.items()):
            info = ZipInfo(name)
            info.create_system = 3
            info.external_attr = (stat.S_IFREG | mode) << 16
            archive.writestr(info, body, compress_type=ZIP_DEFLATED, compresslevel=6)
    return buf.getvalue()


def unpack(path):
    with ZipFile(safe(path)) as archive:
        for i in archive.infolist():
            key = Path(i.filename)
            fail(
                key.is_absolute() or ".." in key.parts or str(key) != i.filename or not key.parts,
                "备份路径不合法",
            )
        return {i.filename: (archive.read(i), i.external_attr >> 16 & 0o777) for i in archive.infolist()}


def atomic(path, payload):
    safe(path)
    if payload is None:
        path.unlink()
        return
    path.parent.mkdir(parents=True, exist_ok=True)
    body, mode = payload
    with tempfile.NamedTemporaryFile(dir=path.parent, prefix=".cro-", delete=False) as handle:
        temp = Path(handle.name)
        try:
            handle.write(body)
            handle.flush()
            os.fchmod(handle.fileno(), mode & 0o777)
            os.fsync(handle.fileno())
            os.replace(temp, path)
        finally:
            temp.unlink(missing_ok=True)


def run(cwd, *args):
    proc = subprocess.run(
        [sys.executable, "-B", *map(str, args)],
        cwd=cwd,
        check=False,
        capture_output=True,
        timeout=120,
        text=True,
    )
    if proc.returncode:
        raise ValueError((proc.stderr or proc.stdout)[-1200:])
    return proc.stdout


def validate_build(stage):
    # Only the trusted source distribution and isolated fixtures are executed.
    # The destination projects, their configuration and their databases stay out.
    tests = ["child-dispatch", "effort-routing", "collaboration-entry", "work-board"]
    node = shutil.which("node")
    fail(not node, "无法运行发布检查，需要 Node.js 24+")
    result = subprocess.run(
        [node, "--test", *(f"test/test-{name}.mjs" for name in tests)],
        cwd=stage / "bundle" / BRIDGE,
        check=False,
        capture_output=True,
        timeout=120,
        text=True,
    )
    fail(result.returncode, "Bridge 离线检查失败\n" + (result.stdout + result.stderr)[-1800:])
    if (stage / "portable").is_dir():
        run(stage / "portable", "tests/portable.py")
    print("临时构建已通过离线检查。")


def router_health(release, *, modes_only=False):
    """Look up the live shared service, without starting an inference or project."""
    try:
        proc = subprocess.run(
            [HOME / ".codex/luna-router/codex-route", "doctor", "--cwd", ROOT, "--json"],
            cwd=ROOT,
            check=False,
            capture_output=True,
            text=True,
            timeout=30,
        )
        report = json.loads(proc.stdout)
        if report.get("ready") and report.get("release") == release and not proc.returncode:
            print("共享 Router、主控派工和全局 Bridge 已就绪。")
            return 0
        # Older diagnostics count the optional orchestrator as mandatory.
        if (modes_only and report.get("skill") is False and report.get("release") == release
                and report.get("scope") == "global" and not report.get("check_error")
                and all(report.get(k) for k in ("router", "controller", "luna", "levels", "catalog_ready"))
                and report.get("drift") == [] and report.get("skill_drift") == []):
            print("共享 Router、主控和全局 Bridge 检查通过。全局仅保留独立模式。")
            return 0
        failed = [k for k in ("router", "controller_ready", "catalog_ready", "skill") if not report.get(k)]
        if report.get("release") != release:
            failed.append("release")
        failed.extend(report.get("drift", []) + report.get("skill_drift", []))
        detail = ", ".join(failed) or "doctor"
    except (OSError, ValueError, subprocess.SubprocessError) as error:
        detail = type(error).__name__
    print(f"文件已同步，但 Router 自检未通过。请检查 {detail}。", file=sys.stderr)
    return 3


def stage_bundle(stage):
    # Use the main installer's public allowlist. Never package an entire checkout.
    bundle = stage / "bundle"
    bundle.mkdir()
    for name in (
        "setup.py",
        "README.md",
        "README.zh-CN.md",
        "LICENSE",
        "CHANGELOG.md",
        "SETUP.md",
        "plugin.json",
    ):
        shutil.copy2(safe(ROOT / name), bundle / name)
    for folder in [BRIDGE, *(Path("skills") / n for n in SUITE)]:
        for rel in files(ROOT / folder):
            if folder == BRIDGE and rel.parts[0] not in {
                "src",
                "test",
                "scripts",
                "examples",
                "docs",
                "LICENSE",
                "package.json",
                "README.md",
                RELEASE,
            }:
                continue
            (bundle / folder / rel).parent.mkdir(parents=True, exist_ok=True)
            shutil.copy2(ROOT / folder / rel, bundle / folder / rel)
    # Documentation and test fixtures are useful in an offline distribution.
    for folder in ("docs", "tests"):
        for rel in files(ROOT / folder):
            if (
                folder == "docs"
                and (
                    (rel.parent == Path(".") and rel.stem in PUBLIC_DOCS and rel.suffix == ".md")
                    or (rel.parent == Path("images") and rel.match("workbench-*.png"))
                )
            ) or (
                folder == "tests"
                and rel.parent == Path(".")
                and rel.suffix == ".py"
                and (rel.name.startswith("test_") or rel.name == "benchmark_memory.py")
            ):
                (bundle / folder / rel).parent.mkdir(parents=True, exist_ok=True)
                shutil.copy2(ROOT / folder / rel, bundle / folder / rel)
    for rel in ("tools/cro_sync.py",):
        (bundle / rel).parent.mkdir(parents=True, exist_ok=True)
        shutil.copy2(ROOT / rel, bundle / rel)
    run(bundle, BRIDGE / "scripts/sync-release.py")
    installed = stage / "clean"
    run(bundle, "setup.py", "install", "--project", installed, "--json")
    return bundle, installed


def stage_portable(stage, portable, bundle):
    source = stage / "portable"
    for directory in ("tools", "skills", "tests"):
        for name in files(portable / directory):
            rel = Path(directory) / name
            (source / rel).parent.mkdir(parents=True, exist_ok=True)
            shutil.copy2(portable / rel, source / rel)
    if not all((source / "skills" / name / "SKILL.md").is_file() for name in MODES):
        raise ValueError("请使用已更名为 throughline-boost、throughline-swarm、throughline-teamwork 的独立技能库。")
    run(source, "tools/package.py", "--sync-common", "--bridge-root", bundle / BRIDGE)
    for name in MODES:
        for rel in ("domain/worker-capacity.mjs", "domain/collaboration-playbook.mjs"):
            module = Path(rel)
            fail(data(source / "skills" / name / "scripts" / module.name) != data(bundle / BRIDGE / "src" / module),
                 f"独立技能的调度代码与 Bridge 不一致 {name}/{module.name}")
    return source


def project_entries(project, clean, static=False, notices=None):
    """Transfer a prebuilt installation. Preserve the old template notices."""
    canonical = json.loads((clean / RECEIPT).read_bytes())
    prior = data(project / RECEIPT)
    installed = json.loads(prior[0]) if prior else {}
    if prior:
        fail(installed.get("name") != MAIN, f"安装记录无效 {project}")
        if str(RUNTIME) not in installed["components"]:
            canonical["components"].pop(str(RUNTIME))
    entries = {}
    for directory, component in canonical["components"].items():
        for name in component["files"]:
            rel = Path(directory) / name
            entries[rel] = data(clean / rel)
    # Role templates live inside a hidden .agents directory. Use the installer's
    # manifest to include precisely those paths, preserving workspace metadata.
    manifest = BASELINES / "manifest.json"
    bases = json.loads((clean / manifest).read_bytes())
    previous_bases = data(project / manifest)
    previous_meta = json.loads(previous_bases[0])["files"] if previous_bases else {}
    for name, meta in bases["files"].items():
        rel = BASELINES / "files" / name
        entries[rel] = data(clean / rel)
        if "workspace_sha256" in previous_meta.get(name, {}):
            meta["workspace_sha256"] = previous_meta[name]["workspace_sha256"]
    entries[manifest] = (dump(bases), 0o644)
    entries[LAUNCHER] = data(clean / LAUNCHER)
    entries[RECEIPT] = (dump(canonical), 0o644)
    # Project-authored files always stay put. Retain user-facing notices for
    # template changes, without copying project text into the distribution.
    if static or not prior:
        return entries
    notice = data(project / UPDATES)
    pending = json.loads(notice[0])["updates"] if notice else {}
    updated = False
    for rel, meta in bases["files"].items():
        old = data(project / BASELINES / "files" / rel)
        new = entries[BASELINES / "files" / rel]
        if not old or old[0] == new[0]:
            continue
        current = data(project / rel)
        if not current or current[0] == new[0]:
            continue
        updated = True
        pending[rel] = {
            "status": "default-updated",
            "kind": meta["kind"],
            "version": canonical["version"],
            "old_base_sha256": hashlib.sha256(old[0]).hexdigest(),
            "new_base_sha256": meta["sha256"],
            "current_sha256": hashlib.sha256(current[0]).hexdigest(),
            "diff": "".join(
                difflib.unified_diff(
                    old[0].decode().splitlines(True),
                    new[0].decode().splitlines(True),
                    fromfile="a/builtInBase/" + rel,
                    tofile="b/builtInBase/" + rel,
                )
            ),
        }
    if updated and notices is not None:
        desired = (dump({"version": canonical["version"], "updates": dict(sorted(pending.items()))}), 0o644)
        notices[str((project / UPDATES).relative_to(HOME))] = (notice, desired)
    return entries


def build_targets(config, stage, notices, first=False):
    bundle, clean = stage_bundle(stage)
    release = json.loads((bundle / BRIDGE / RELEASE).read_bytes())
    projects_only = config.get("projects_only", False)
    fail(not isinstance(projects_only, bool), "projects_only 必须为布尔值")
    fail(projects_only and "portable" in config, "只同步项目时请去掉 portable 配置")
    groups = {}

    def add(group, target, content):
        target = safe(target)
        fail(not target.is_relative_to(HOME), f"目标超出用户目录 {target}")
        key = str(target.relative_to(HOME))
        fail(key in groups or content is None, f"重复目标或缺少源文件 {target}")
        groups[key] = (group, content)

    add("源码清单", ROOT / BRIDGE / RELEASE, data(bundle / BRIDGE / RELEASE))
    if not projects_only:
        home_bridge = HOME / ".local/share/agent-bridge"
        router = HOME / ".codex/luna-router"
        fail(
            not os.access(router / "codex-route", os.X_OK) or not (router / "effort_policy.py").is_file(),
            "未发现共享 Luna Router，停止发布。",
        )
        modes_only = config.get("global_skills", "all") == "modes"
        fail(config.get("global_skills", "all") not in ("modes", "all"), "global_skills 应为 all 或 modes")
        mounted = HOME / ".codex/skills" / MAIN
        fail(
            not modes_only and (not mounted.is_dir() or mounted.resolve() != (ROOT / "skills" / MAIN).resolve()),
            "全局主技能未指向本次发布源，请检查安装路径。",
        )
        library = safe(Path(config["portable"]).expanduser())
        portable = stage_portable(stage, library, bundle)
        for name in [*release["files"], RELEASE]:
            add("全局 Bridge", home_bridge / name, data(bundle / BRIDGE / name))
        for name in MODES:
            for rel in files(portable / "skills" / name):
                payload = data(portable / "skills" / name / rel)
                add("独立技能源", library / "skills" / name / rel, payload)
                add(name, HOME / ".codex/skills" / name / rel, payload)
            add(
                "独立技能包",
                library / "dist" / (name + ".skill"),
                data(portable / "dist" / (name + ".skill")),
            )
        for name in (() if modes_only else THROUGHLINE):
            target = HOME / ".codex/skills" / name
            # Keep existing shared mounts. Do not adopt a separately managed skill.
            if target.is_symlink() and target.resolve() == (ROOT / "skills" / name).resolve():
                continue
            for rel in files(bundle / "skills" / name):
                add("Throughline 全局技能", target / rel, data(bundle / "skills" / name / rel))
    archive = pack({"throughline-agents/" + str(rel): data(bundle / rel) for rel in files(bundle)})
    for name in config["archives"]:
        dest = Path(name).expanduser()
        fail(dest.suffix != ".zip", f"安装包必须是 ZIP {dest}")
        add("安装包", dest, (archive, 0o644))
    for spec in config["projects"]:
        if spec.get("disabled") is True:
            continue
        project = safe(Path(spec["path"]).expanduser())
        fail(
            not project.is_dir() or project == HOME or not project.is_relative_to(HOME),
            f"找不到登记的项目 {project}",
        )
        fail(data(project / MARKER) is not None, f"项目已停用，请先执行 cro-sync enable --project {project}")
        if not (project / RECEIPT).exists():
            fail(not first or not spec.get("install_missing"), f"项目安装记录缺失 {project}")
            fail(
                any((project / SKILLS / name).exists() for name in SUITE) or (project / RUNTIME).exists(),
                f"缺少安装记录，保留原有未托管文件 {project}",
            )
        for rel, payload in project_entries(project, clean, spec.get("static_only", False), notices).items():
            add(project.name, project / rel, payload)
    return release["releaseId"], groups


def code_root(key):
    path = Path(key)
    for root in path.parents:
        is_bridge = (
            root == Path(".local/share/agent-bridge") or root.parts[-len(RUNTIME.parts) :] == RUNTIME.parts
        )
        # Never retire local runtime state, including the live data directory.
        if is_bridge and path.relative_to(root).parts[0] in {"src", "test", "scripts", "examples", "docs"}:
            return root
        if root.parent.parts[-2:] == SKILLS.parts and root.name in (*SUITE, *LEGACY_THROUGHLINE):
            return root
        if root.parent == Path(".codex/skills") and root.name in (
            *THROUGHLINE,
            *LEGACY_THROUGHLINE,
            *MODES,
        ):
            return root
    return None


def registered_legacy_skill(root, groups):
    if root.parent == Path(".codex/skills"):
        return (str(Path(".local/share/agent-bridge") / RELEASE) in groups
                or str(root.with_name("throughline") / "SKILL.md") in groups)
    return str(root.parents[2] / RECEIPT) in groups


def pristine_legacy_skill(root, managed):
    directory = HOME / root
    try:
        if not safe(directory).is_dir():
            return False
        expected = {HOME / key for key in managed}
        for path in tuple(expected):
            expected.update(parent for parent in path.parents if parent.is_relative_to(directory) and parent != directory)
        return set(directory.rglob("*")) == expected and all(data(HOME / key) == old for key, old in managed.items())
    except (OSError, ValueError):
        return False


def plan(groups, previous, adopt=False):
    fail(adopt and previous, "已有发布基线，不能再次接管。")
    changes = {}
    conflicts = []
    for key, (group, wanted) in groups.items():
        actual = data(HOME / key)
        if actual == wanted:
            continue
        if actual is not None and actual != previous.get(key) and not (adopt and key not in previous):
            conflicts.append(key)
            continue
        changes[key] = (actual, wanted)
    # Only retire files previously managed inside the still registered code trees.
    legacy_trees = {}
    for key, was in previous.items():
        if key in groups:
            continue
        root = code_root(key)
        if not root:
            continue
        if root.name in LEGACY_THROUGHLINE:
            if registered_legacy_skill(root, groups):
                legacy_trees.setdefault(root, {})[key] = was
            continue
        if not any(other.startswith(str(root) + "/") for other in groups):
            continue
        actual = data(HOME / key)
        if actual is None:
            continue
        if actual != was:
            conflicts.append(key)
        else:
            changes[key] = (actual, None)
    for root, managed in legacy_trees.items():
        if pristine_legacy_skill(root, managed):
            changes.update({key: (old, None) for key, old in managed.items()})
    if conflicts:
        raise ValueError(
            "以下受管文件有独立改动，未发布任何文件。请先合并或恢复。\n" + "\n".join(conflicts[:20])
        )
    return changes


def write_order(item):
    key, (old, new) = item
    if key == ".local/share/cro-sync/last.zip":
        return 4
    if Path(key).name in (RELEASE, RECEIPT.name):
        return 3
    return 2 if new is None else (0 if old is None else 1)


def publish(changes, backup_root):
    if not changes:
        return None
    location = backup_root / dt.datetime.now().strftime("cro-sync-%Y%m%d-%H%M%S-%f")
    safe(location).mkdir(mode=0o700, parents=True, exist_ok=False)
    for index, name in enumerate(("before.zip", "after.zip")):
        atomic(
            location / name,
            (pack({key: v[index] for key, v in changes.items() if v[index] is not None}), 0o600),
        )
    applied = []
    try:
        for key, (old, new) in sorted(changes.items(), key=write_order):
            path = HOME / key
            fail(data(path) != old, f"发布过程中目标发生变化 {path}")
            atomic(path, new)
            applied.append(key)
            fail(data(path) != new, f"文件更新未生效 {path}")
    except BaseException as cause:
        incomplete = []
        for key in reversed(applied):
            old, new = changes[key]
            try:
                if data(HOME / key) == new:
                    atomic(HOME / key, old)
                if data(HOME / key) != old:
                    incomplete.append(key)
            except (ValueError, OSError):
                incomplete.append(key)
        if incomplete:
            raise ValueError(f"部分文件无法自动还原，请检查 {location} 和 {incomplete}") from cause
        raise
    # Some host tools discover even empty directories. Remove only empty
    # parents of files that were actually retired, never an unrelated tree.
    for key, (_, new) in changes.items():
        if new is not None:
            continue
        root = code_root(key)
        if root and root.name in LEGACY_THROUGHLINE:
            for parent in Path(key).parents:
                try:
                    safe(HOME / parent).rmdir()
                except (OSError, ValueError):
                    break
                if parent == root:
                    break
    return location


def restore(name):
    fail(not re.fullmatch(r"cro-sync-\d{8}-\d{6}-\d{6}", name), "需要备份目录名")
    folder = safe(HOME / ".codex/backups" / name)
    before, after = unpack(folder / "before.zip"), unpack(folder / "after.zip")
    changes = {}
    for key in sorted(before.keys() | after.keys()):
        path = Path(key)
        fail(path.is_absolute() or ".." in path.parts or not key, "备份路径不合法")
        actual = data(HOME / key)
        if actual == before.get(key):
            continue
        fail(actual != after.get(key), f"备份后文件已有新修改，取消回退 {key}")
        changes[key] = (actual, before.get(key))
    return changes


def edit_file(changes, path, old, new):
    if old != new:
        key = str(path.relative_to(HOME))
        fail(key in changes, f"重复修改 {path}")
        changes[key] = (old, new)


def local_policy(project, action, paused, changes):
    """Keep all project instructions byte-for-byte, including a prior override."""
    path = project / OVERRIDE
    prior = data(path)
    body, mode = prior or (b"", 0o644)
    prefix = b"\n\n" + POLICY
    standalone = READ_ORIGINAL + POLICY
    if paused or POLICY in body:
        fail(body.count(POLICY) != 1, f"停用指令已被改动，请先检查 {path}")
        if standalone in body:
            original = body.replace(standalone, b"", 1)
        else:
            fail(prefix not in body, f"停用指令边界已被改动 {path}")
            original = body.replace(prefix, b"", 1)
    else:
        original = body
    if action == "uninstall":
        instructions = original or (data(project / "AGENTS.md") or (b"", 0))[0]
        if b"throughline" in instructions.lower() or MAIN.encode() in instructions:
            # An old mandatory invocation must not re-activate a global copy.
            print("保留原项目指令，用 AGENTS.override.md 跳过已卸载的框架。")
            if paused or POLICY in body:
                return
        elif not paused:
            return
    if action == "enable" or (paused and action == "uninstall"):
        wanted = (original, mode) if original or prefix in body else None
    else:
        if POLICY in body:
            return
        wanted = (body + prefix if prior else standalone, mode)
    edit_file(changes, path, prior, wanted)


def project_connections(project, action, paused, changes):
    """Disconnect only installer-owned entries. Never copy client secrets into a project."""
    setup = runpy.run_path(str(ROOT / "skills" / MAIN / "scripts/research_setup.py"))
    vault = STORE / "paused" / (hashlib.sha256(os.fsencode(project)).hexdigest() + ".zip")
    prior = data(vault)
    fail(prior and not paused, "已有待恢复的连接配置，请检查停用状态。")
    saved = unpack(vault) if prior else {}
    for client in setup["AGENTS"]:
        export, record, config = setup["connection_paths"](client)
        manifest = data(project / record)
        state = setup["connection_state"](project, client)
        owned = state["applied"]
        if owned:
            print("项目连接", client, "·", config)
            current = data(project / config)
            fail(not current, f"缺少已托管的连接配置 {config}")
            if paused:
                old = saved.pop(client, None)
                fail(not old, f"缺少停用前的连接配置 {client}")
            else:
                old = current
            clean = setup["merged_config"](client, old[0].decode(), owned, {}).encode(), old[1]
            if action == "enable":
                fail(current != clean, f"停用后客户端配置发生变化，保留原状 {config}")
                edit_file(changes, project / config, current, old)
            elif not paused:
                edit_file(changes, project / config, current, clean)
                if action == "disable":
                    saved[client] = old
        if action == "uninstall" and manifest:
            generated = state["generated"]
            text = (setup["toml_config"](generated) if client == "codex"
                    else setup["json_text"]({"mcpServers": generated}))
            actual = data(project / export)
            if actual and actual[0] == text.encode():
                edit_file(changes, project / export, actual, None)
            edit_file(changes, project / record, manifest, None)
    fail(paused and saved, "停用期间连接记录发生变化，保留原状。")
    edit_file(changes, vault, prior, (pack(saved), 0o600) if saved else None)


def entry_points(receipt):
    components = receipt["components"]
    fail(str(SKILLS / MAIN) not in components, "安装记录缺少编排器。")
    entries = {LAUNCHER}
    for name in (*SUITE, *LEGACY_THROUGHLINE):
        root = SKILLS / name
        if str(root) not in components:
            continue
        component = components[str(root)]
        fail(not isinstance(component, dict) or not isinstance(component.get("files"), list),
             f"无法识别技能安装记录 {root}")
        if "SKILL.md" in component["files"]:
            entries.add(root / "SKILL.md")
    fail(SKILLS / MAIN / "SKILL.md" not in entries, "主技能记录不完整。")
    return entries


def uninstall_program(project, receipt, paused, previous, stage, changes):
    """Paths come from the trusted sync baseline or a clean local installer, never a target glob."""
    prefix = str(project.relative_to(HOME)) + "/"
    roots = {SKILLS / name for name in (*SUITE, *LEGACY_THROUGHLINE)} | {RUNTIME}
    roots = {root for root in roots if str(root) in receipt["components"]}
    known = {}
    for key, value in previous.items():
        if not key.startswith(prefix):
            continue
        path = Path(key[len(prefix):])
        if path in (LAUNCHER, RECEIPT) or BASELINES in path.parents or roots.intersection(path.parents):
            known[path] = value
    if RECEIPT not in known:
        clean = stage / "clean"
        run(ROOT, "setup.py", "install", "--project", clean, "--json")
        for rel, value in project_entries(project, clean, static=True).items():
            if rel in (LAUNCHER, RECEIPT) or BASELINES in rel.parents or roots.intersection(rel.parents):
                known[rel] = value
    entries = entry_points(receipt)
    for rel in entries:
        fail(rel not in known, f"无法确认入口文件归属，保留安装 {rel}")
    for rel, expected in known.items():
        path = project / (DISABLED / rel if paused and rel in entries else rel)
        old = data(path)
        if old is None:
            continue
        if rel != RECEIPT and old[0] != expected[0]:
            fail(rel in entries, f"入口有本地改动，请先保存并合并 {rel}")
            print("保留本地修改", rel)
            continue
        edit_file(changes, path, old, None)
    for rel in known:
        previous.pop(prefix + str(rel), None)


def project_path(target):
    path = target.expanduser().absolute()
    # Check aliases before normalizing paths such as ../study.
    fail(any(p.is_symlink() for p in (path, *path.parents)), "项目路径包含符号链接。")
    project = safe(path.resolve())
    fail(project == HOME or not project.is_relative_to(HOME) or not project.is_dir(), "请选择用户目录内的项目")
    return project


def project_changes(action, project, state, stage):
    prior = data(CONFIG)
    config = json.loads(prior[0]) if prior else {"projects": []}
    matches = [s for s in config["projects"] if Path(s["path"]).expanduser() == project]
    fail(len(matches) > 1, "项目重复登记，请检查同步清单。")
    spec = matches[0] if matches else None
    marker = data(project / MARKER)
    installed = data(project / RECEIPT)
    if not installed and action == "uninstall" and not spec and not marker:
        fail(any((project / SKILLS / n / "SKILL.md").exists() for n in SUITE)
             or (project / LAUNCHER).exists(), "缺少安装记录，保留未托管文件。")
        return {}
    fail(not installed, f"找不到项目安装记录 {project}")
    receipt = json.loads(installed[0])
    fail(not isinstance(receipt, dict) or receipt.get("name") != MAIN
         or not isinstance(receipt.get("components"), dict), "无法识别项目安装记录。")
    entries = entry_points(receipt)
    paused = marker is not None
    expected = {"name": MAIN, "entries": sorted(map(str, entries))}
    fail(paused and json.loads(marker[0]) != expected, "停用记录与安装不一致，请检查项目。")
    fail(spec and spec.get("disabled", False) != paused, "清单与项目的停用状态不一致。")
    print(action, project)
    changes = {}
    for rel in sorted(entries):
        active, parked = project / rel, project / DISABLED / rel
        source, target = (parked, active) if paused else (active, parked)
        payload = data(source)
        fail(data(target) is not None, f"发现同名入口，停止以保护现有文件 {target}")
        if action == "uninstall":
            continue
        fail(not payload, f"入口文件缺失 {source}")
        if (action == "disable" and not paused) or (action == "enable" and paused):
            edit_file(changes, source, payload, None)
            edit_file(changes, target, None, payload)
    if action != "uninstall" and not changes:
        if paused:
            fail(POLICY not in (data(project / OVERRIDE) or (b"", 0))[0], "停用指令已被改动。")
        return {}
    print({"disable": "暂停同步并停用项目入口，保留本地安装",
           "enable": "恢复本地入口及原有同步设置",
           "uninstall": "移除受管程序及同步登记，保留科研资料"}[action])
    local_policy(project, action, paused, changes)
    project_connections(project, action, paused, changes)
    edit_file(changes, project / MARKER, marker, (dump(expected), 0o644) if action == "disable" else None)
    if action == "uninstall":
        snapshot = data(state)
        previous = unpack(state) if snapshot else {}
        count = len(previous)
        uninstall_program(project, receipt, paused, previous, stage, changes)
        if len(previous) != count:
            edit_file(changes, state, snapshot, (pack(previous), 0o600))
    if spec is not None:
        if action == "uninstall":
            config["projects"].remove(spec)
        elif action == "disable":
            spec["disabled"] = True
        else:
            spec.pop("disabled", None)
        edit_file(changes, CONFIG, prior, (dump(config), prior[1]))
    return changes


def prune_empty_parents(changes, project):
    for key, (_, new) in changes.items():
        path = HOME / key
        if new is not None or not path.is_relative_to(project):
            continue
        for parent in path.parents:
            if parent in (project, project / SKILLS, project / ".agents", project / ".codex"):
                break
            try:
                safe(parent).rmdir()
            except (ValueError, OSError):
                break


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("action", nargs="?", choices=("disable", "enable", "uninstall"))
    parser.add_argument("--project", type=Path, help="one installed project under your home directory")
    parser.add_argument("--check", action="store_true", help="preview changes without publishing")
    parser.add_argument(
        "--adopt", action="store_true", help="take ownership of reviewed existing installations on first use"
    )
    parser.add_argument(
        "--rollback", metavar="BACKUP", help="restore one deployment, only if the current files match"
    )
    args = parser.parse_args()
    fail(sys.version_info < (3, 11), "需要 Python 3.11 或更高版本")
    fail(args.rollback and args.adopt, "不能同时接管和回退")
    if bool(args.action) != bool(args.project) or (args.action and (args.adopt or args.rollback)):
        parser.error("use disable, enable or uninstall with --project PATH and optionally --check")
    state = STORE / "last.zip"
    if not args.check:
        safe(STORE).mkdir(parents=True, exist_ok=True, mode=0o700)
    # Reuse the installed command file as a user-local advisory lock.
    with open(__file__, "rb") as lock, tempfile.TemporaryDirectory(prefix="cro-sync-") as tmp:
        fcntl.flock(lock, fcntl.LOCK_EX | fcntl.LOCK_NB)
        if args.action:
            args.project = project_path(args.project)
            changes = project_changes(args.action, args.project, state, Path(tmp).resolve())
        elif args.rollback:
            changes = restore(args.rollback)
        else:
            config = json.loads(safe(CONFIG).read_text())
            notices = {}
            stage = Path(tmp).resolve()
            release, groups = build_targets(config, stage, notices, first=not state.exists())
            previous = unpack(state) if state.exists() else {}
            changes = plan(groups, previous, args.adopt)
            changes.update(notices)
            print(
                "Bridge", release, "· 仅同步项目和安装包" if config.get("projects_only") else "· 共享 Router"
            )
            for group in dict.fromkeys(g for g, _ in groups.values()):
                count = sum(k in changes for k, (g, _) in groups.items() if g == group)
                print(f"{group}  {str(count) + ' 个文件待更新' if count else '已同步'}")
            if notices:
                print("项目模板变更已列入提醒，保留现有文档", len(notices))
            if any(new is None for _, new in changes.values()):
                print("退役文件", *[k for k, (_, new) in changes.items() if new is None], sep="\n")
            desired = {key: content for key, (_, content) in groups.items()}
            # A paused project may be offline for many releases. Retain its
            # last trusted file versions for re-enable and conflict detection.
            for spec in config["projects"]:
                if spec.get("disabled") is True:
                    prefix = str(Path(spec["path"]).expanduser().relative_to(HOME)) + "/"
                    for key, old in previous.items():
                        if key.startswith(prefix):
                            desired.setdefault(key, old)
            if previous != desired:
                changes[str(state.relative_to(HOME))] = (data(state), (pack(desired), 0o600))
        if args.check:
            print("只读预览，待处理文件数", len(changes))
            return int(bool(changes))
        if changes and not (args.rollback or args.action):
            validate_build(stage)
            # An editor may have saved a source document or a target while the
            # checks were running. Never mark a mixed snapshot as synchronized.
            for rel in files(stage / "bundle"):
                if rel != BRIDGE / RELEASE:
                    fail(data(ROOT / rel) != data(stage / "bundle" / rel), f"检查期间发布源发生变化 {rel}")
            for key, (_, wanted) in groups.items():
                expected = changes[key][0] if key in changes else wanted
                fail(data(HOME / key) != expected, f"检查期间文件发生变化，未发布 {key}")
            retired = {}
            for key, (old, new) in changes.items():
                if new is None:
                    root = code_root(key)
                    if root and root.name in LEGACY_THROUGHLINE:
                        retired.setdefault(root, {})[key] = old
            for root, managed in retired.items():
                fail(not pristine_legacy_skill(root, managed), f"检查期间旧技能发生变化，未发布 {root}")
        dest = publish(changes, HOME / ".codex/backups")
        if args.action:
            if dest:
                prune_empty_parents(changes, args.project)
                print(f"已完成 {args.action}，备份目录 {dest}。请在新会话中使用。")
            else:
                print("项目已处于目标状态，无需写入。")
            return 0
        if args.rollback:
            print(f"回退已完成，本次备份 {dest}" if dest else "文件已处于回退后的状态。")
            return 0
        print("文件已同步，备份目录 " + str(dest) if dest else "所有目标均已同步，无需写入。")
        return 0 if config.get("projects_only") else router_health(
            release, modes_only=config.get("global_skills") == "modes")


if __name__ == "__main__":
    try:
        raise SystemExit(main())
    except (OSError, ValueError, KeyError, BadZipFile, subprocess.SubprocessError) as error:
        print(f"cro-sync: {error}", file=sys.stderr)
        raise SystemExit(2)
