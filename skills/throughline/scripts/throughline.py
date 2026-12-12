#!/usr/bin/env python3
"""Run the shared Throughline CLI from the installed skills, without a checkout."""
import runpy
import sys
from pathlib import Path

if __name__ == "__main__":
    sys.dont_write_bytecode = True
    helper = Path(__file__).resolve().parents[2] / "codex-research-orchestrator/scripts/research_setup.py"
    if not helper.is_file():
        sys.exit("Install the complete Throughline skill suite to use the local CLI.")
    runpy.run_path(str(helper), run_name="__main__")
