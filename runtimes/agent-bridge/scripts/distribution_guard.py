#!/usr/bin/env python3
"""Check the actual Git index or a release input without opening any host files."""
import os
import re
import subprocess
import sys

# Match complete path components. The public Bridge client, research event
# router, test fixtures and documentation are intentionally distributable.
PRIVATE = re.compile(
    r"(?:\.?luna[-_]router|codex-route|route-spawn|effort_policy\.py|desktop_proxy\.py|"
    r"test_router\.py|desktop-(?:models|settings)[^/]*\.json|desktop-runs|spawn-runs)"
    r"(?:[._~-].*)?", re.IGNORECASE)
SERVICE_IMPORT = re.compile(rb"(?m)^[ \t]*(?:from[ \t]+\.?effort_policy[ \t]+import|import[ \t]+effort_policy\b)")


def check_public_file(name, body):
    parts = str(name).replace("\\", "/").split("/")
    if any(PRIVATE.fullmatch(part) for part in parts):
        raise ValueError(f"Local Router file excluded: {name!r}")
    # Unpacked sources only. A renamed archive must not bypass path checks.
    if (body.startswith((b"PK\x03\x04", b"\x1f\x8b")) or body[257:262] == b"ustar"
            or parts[-1].lower().endswith((".skill", ".zip", ".tar", ".tgz", ".tar.gz"))):
        raise ValueError(f"Archive excluded from source distribution: {name!r}")
    # Distinguish Python service implementations from documentation and the
    # JavaScript client. These checks also cover copied scripts renamed locally.
    if SERVICE_IMPORT.search(body) or (
        re.search(rb"(?m)^def \w+\(", body)
        and re.search(rb"(?m)^from concurrent\.futures import ", body)
        and all(marker in body for marker in (b"codex-route", b"app-server", b"--task-json"))
    ):
        raise ValueError(f"Local Router implementation excluded: {name!r}")


def check_index():
    """Inspect staged bytes even when the working copy has changed since add."""
    entries = subprocess.check_output(["git", "ls-files", "--stage", "-z"]).split(b"\0")
    with subprocess.Popen(["git", "cat-file", "--batch"], stdin=subprocess.PIPE,
                          stdout=subprocess.PIPE) as reader:
        try:
            for entry in filter(None, entries):
                header, path = entry.split(b"\t", 1)
                mode, oid, stage = header.split()
                if stage != b"0" or mode not in (b"100644", b"100755"):
                    raise ValueError(f"Expected a resolved regular file: {os.fsdecode(path)!r}")
                reader.stdin.write(oid + b"\n")
                reader.stdin.flush()
                info = reader.stdout.readline().split()
                if len(info) != 3 or info[:2] != [oid, b"blob"]:
                    raise ValueError("Unable to read staged object")
                body = reader.stdout.read(int(info[2]))
                if len(body) != int(info[2]) or reader.stdout.read(1) != b"\n":
                    raise ValueError("Incomplete staged object")
                check_public_file(os.fsdecode(path), body)
        finally:
            reader.stdin.close()
    if reader.returncode:
        raise ValueError("Git failed to read the index")


if __name__ == "__main__":
    try:
        check_index()
    except (ValueError, OSError, subprocess.CalledProcessError) as exc:
        sys.exit(str(exc))
