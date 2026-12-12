#!/usr/bin/env python3
"""Create a local, path-filtered review ZIP. Inspect the selected contents before sharing."""

import argparse
import fnmatch
import hashlib
import json
import subprocess
import sys
import zipfile
from pathlib import Path

BLOCKED_SECRET_PATTERNS = (
    ".env",
    ".env.*",
    "*secret*",
    "*credential*",
    "*token*",
    "*.pem",
    "*.key",
    "*.p12",
    "*.pfx",
    ".netrc",
    ".npmrc",
    ".mcp.json",
    "mcp_config.json",
    "auth.json",
    "collaborators.json",
    "targets.json",
    "pi-session-*.html",
    "id_rsa*",
    "id_ed25519*",
    "ssh_document*",
    "*ssh_config*",
)

BLOCKED_DIRS = {
    ".git",
    ".pi",
    ".codex",
    ".claude",
    ".ssh",
    ".aws",
    ".release-backups",
    ".config",
    ".local",
    ".agent-bridge",
    ".research-memory",
    ".research-orchestrator",
    ".throughline",
    "node_modules",
    "__pycache__",
    ".venv",
    "venv",
}

BLOCKED_SUFFIXES = (
    ".pyc", ".pt", ".ckpt", ".safetensors", ".db", ".db-shm", ".db-wal", ".db-journal",
    ".zip", ".skill", ".tar", ".tar.gz", ".tgz", ".bak", ".log", ".jsonl", ".ndjson",
)
DEFAULT_MAX_FILE_BYTES = 5 * 1024 * 1024


def _is_secret_name(rel_path: Path) -> bool:
    for part in rel_path.parts:
        low = part.lower()
        for pat in BLOCKED_SECRET_PATTERNS:
            if fnmatch.fnmatch(low, pat):
                return True
    return False


def _blocked_reason(rel_path: Path, size: int, max_file_bytes: int) -> str | None:
    if _is_secret_name(rel_path):
        return "blocked_secret"
    for part in rel_path.parts[:-1]:
        if part.lower() in BLOCKED_DIRS:
            return "blocked_dir"
    if rel_path.name.lower() in BLOCKED_DIRS:
        return "blocked_dir"
    low_name = rel_path.name.lower()
    if any(low_name.endswith(sfx) for sfx in BLOCKED_SUFFIXES) or ".sqlite" in low_name:
        return "blocked_artifact"
    if size > max_file_bytes:
        return "exceeds_max_file_bytes"
    return None


def _git_metadata(project: Path) -> dict:
    def _run(args):
        return subprocess.run(
            ["git", "-C", str(project), *args],
            capture_output=True,
            text=True,
            check=False,
        )

    head_res = _run(["rev-parse", "HEAD"])
    if head_res.returncode != 0:
        return {"branch": None, "commit_sha": None, "dirty_summary": "not a git repository"}
    branch_res = _run(["rev-parse", "--abbrev-ref", "HEAD"])
    status_res = _run(["status", "--porcelain"])
    # A path outside the selection can itself reveal a project or customer.
    dirty_summary = "unknown" if status_res.returncode else ("modified" if status_res.stdout else "clean")
    return {
        "branch": branch_res.stdout.strip() or None,
        "commit_sha": head_res.stdout.strip() or None,
        "dirty_summary": dirty_summary,
    }


def _resolve_in_project(project: Path, raw_rel: str) -> Path:
    p = Path(raw_rel)
    if not raw_rel or p.is_absolute():
        raise ValueError(f"Path must be project-relative: {raw_rel}")
    if ".." in p.parts or any((project / q).is_symlink() for q in (p, *p.parents)):
        raise ValueError("Include paths must stay in the project and cannot follow links.")
    resolved = (project / p).resolve()
    if not resolved.is_relative_to(project):
        raise ValueError(f"Path escapes project root: {raw_rel}")
    return resolved


def _line_count_label(data: bytes) -> str:
    if b"\x00" in data[:8192]:
        return "binary"
    try:
        text = data.decode("utf-8")
    except UnicodeDecodeError:
        return "binary"
    return str(len(text.splitlines()))


def build_pro_bundle(
    project: Path,
    output: Path,
    includes: list[str],
    prompt_file: str | None = None,
    max_file_bytes: int = DEFAULT_MAX_FILE_BYTES,
    include_sha256: bool = False,
) -> dict:
    project = project.resolve()
    if not project.is_dir():
        raise ValueError(f"Project directory does not exist: {project}")
    if not includes:
        raise ValueError("At least one --include path or glob is required.")

    output_resolved = output.resolve()
    selected: dict[str, Path] = {}
    skipped: dict[str, int] = {
        "blocked_secret": 0,
        "blocked_dir": 0,
        "blocked_artifact": 0,
        "exceeds_max_file_bytes": 0,
    }

    def select(candidate: Path, explicit: bool = False):
        rel = candidate.relative_to(project)
        if any((project / part).is_symlink() for part in (rel, *rel.parents)):
            if explicit:
                raise ValueError("Cannot include a symbolic link.")
            return
        if candidate == output_resolved or not candidate.is_file():
            return
        reason = _blocked_reason(rel, candidate.stat().st_size, max_file_bytes)
        if reason:
            if explicit:
                raise ValueError(f"Explicitly included file rejected ({reason}): {rel.as_posix()}")
            skipped[reason] += 1
            return
        selected[rel.as_posix()] = candidate

    for pattern in includes:
        if any(ch in pattern for ch in "*?["):
            if Path(pattern).is_absolute() or ".." in Path(pattern).parts:
                raise ValueError("Glob --include must stay in the project.")
            matches = sorted(project.glob(pattern))
            if not matches:
                raise ValueError(f"Include glob matched no paths: {pattern}")
            explicit = False
        else:
            target = _resolve_in_project(project, pattern)
            if not target.exists():
                raise ValueError(f"Included path does not exist: {pattern}")
            matches = [target]
            explicit = True
        for match in matches:
            if match.is_symlink():
                continue
            if match.is_dir():
                if any((project / part).is_symlink() for part in match.relative_to(project).parents):
                    continue
                for candidate in match.rglob("*"):
                    if candidate.is_file():
                        select(candidate)
            else:
                select(match, explicit)

    prompt_bytes = None
    if prompt_file:
        resolved_prompt = _resolve_in_project(project, prompt_file)
        if not resolved_prompt.is_file():
            raise ValueError(f"--prompt-file does not exist: {prompt_file}")
        rel_prompt = resolved_prompt.relative_to(project)
        reason = _blocked_reason(rel_prompt, resolved_prompt.stat().st_size, max_file_bytes)
        if reason:
            raise ValueError(f"--prompt-file rejected ({reason})")
        prompt_bytes = resolved_prompt.read_bytes()

    git_meta = _git_metadata(project)
    manifest_rows = []
    total_bytes = 0
    output_resolved.parent.mkdir(parents=True, exist_ok=True)

    with zipfile.ZipFile(output_resolved, "w", compression=zipfile.ZIP_DEFLATED) as zf:
        for rel_posix in sorted(selected):
            data = selected[rel_posix].read_bytes()
            sha = hashlib.sha256(data).hexdigest() if include_sha256 else None
            lines = _line_count_label(data)
            total_bytes += len(data)
            manifest_rows.append((rel_posix, lines, len(data), sha))
            zf.writestr(rel_posix, data)

        if prompt_bytes is not None:
            zf.writestr("PRO_PROMPT.md", prompt_bytes)

        manifest_lines = [
            "# ChatGPT Web Pro Grounding Bundle Manifest",
            "",
            f"- Git Commit: `{git_meta['commit_sha'] or 'UNOBSERVED'}`",
            f"- Working Tree: {git_meta['dirty_summary']}",
            f"- Included Files: {len(manifest_rows)} ({total_bytes} bytes)",
            f"- Skipped Counts: {json.dumps(skipped, sort_keys=True)}",
        ]
        if prompt_bytes is not None:
            manifest_lines.append("- Included Prompt: `PRO_PROMPT.md`")
        if include_sha256:
            manifest_lines.extend(
                [
                    "",
                    "| Path | Lines | Bytes | SHA256 |",
                    "|---|---|---|---|",
                ]
            )
            for rel_posix, lines, size, sha in manifest_rows:
                manifest_lines.append(f"| `{rel_posix}` | {lines} | {size} | `{sha[:16]}` |")
        else:
            manifest_lines.extend(
                [
                    "",
                    "| Path | Lines | Bytes |",
                    "|---|---|---|",
                ]
            )
            for rel_posix, lines, size, _sha in manifest_rows:
                manifest_lines.append(f"| `{rel_posix}` | {lines} | {size} |")
        zf.writestr("BUNDLE_MANIFEST.md", "\n".join(manifest_lines) + "\n")

    return {
        "ok": True,
        "output": str(output_resolved),
        "commit_sha": git_meta["commit_sha"],
        "branch": git_meta["branch"],
        "file_count": len(manifest_rows),
        "total_bytes": total_bytes,
        "skipped": skipped,
    }


def main(argv=None):
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--project", type=Path, required=True)
    parser.add_argument("--output", type=Path, required=True)
    parser.add_argument("--include", action="append", default=[])
    parser.add_argument("--prompt-file", default=None)
    parser.add_argument("--max-file-bytes", type=int, default=DEFAULT_MAX_FILE_BYTES)
    parser.add_argument("--include-sha256", action="store_true", help="Include truncated SHA-256 column in BUNDLE_MANIFEST.md")
    args = parser.parse_args(argv)

    try:
        receipt = build_pro_bundle(
            project=args.project,
            output=args.output,
            includes=args.include,
            prompt_file=args.prompt_file,
            max_file_bytes=args.max_file_bytes,
            include_sha256=args.include_sha256,
        )
    except Exception as exc:
        print(json.dumps({"ok": False, "error": str(exc)}), file=sys.stderr)
        return 2
    print(json.dumps(receipt, ensure_ascii=False))
    return 0


if __name__ == "__main__":
    sys.exit(main())
