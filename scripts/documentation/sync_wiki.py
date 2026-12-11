#!/usr/bin/env python3
"""
Safe GitHub Wiki Synchronisation Utility for ForensicNexus.
Defaults to --dry-run (preview only). Never embeds credentials or force-pushes.
Requires the GitHub Wiki to be initialised on GitHub (first Home page created)
before cloning and publishing.
"""

from __future__ import annotations

import argparse
import shutil
import subprocess
import sys
import tempfile
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
GENERATED_DIR = ROOT / "docs" / "wiki" / "generated"
DEFAULT_WIKI_URL = "https://github.com/AnandBinuArjun/FORENSIC-NEXUS.wiki.git"


def main() -> int:
    parser = argparse.ArgumentParser(description="Safely preview or publish ForensicNexus GitHub Wiki")
    parser.add_argument("--wiki-url", default=DEFAULT_WIKI_URL)
    parser.add_argument("--publish", action="store_true", help="Actually commit and push to the Wiki repository (default is dry-run)")
    parser.add_argument("--message", default="docs(wiki): publish comprehensive ForensicNexus knowledge base")
    args = parser.parse_args()

    if not GENERATED_DIR.is_dir() or not list(GENERATED_DIR.glob("*.md")):
        print("No generated Wiki pages found. Run: python scripts/documentation/generate_wiki.py", file=sys.stderr)
        return 1

    probe = subprocess.run(["git", "ls-remote", args.wiki_url], capture_output=True, text=True)
    if probe.returncode != 0:
        print(
            f"GitHub Wiki repository not reachable or not initialised: {args.wiki_url}\n"
            "Action required: Open https://github.com/AnandBinuArjun/FORENSIC-NEXUS/wiki, "
            "click 'Create the first page', save an initial Home page, and re-run this script.",
            file=sys.stderr,
        )
        return 2

    with tempfile.TemporaryDirectory(prefix="fn_wiki_sync_") as td:
        wiki_dir = Path(td) / "wiki"
        subprocess.run(["git", "clone", args.wiki_url, str(wiki_dir)], check=True)
        for src in GENERATED_DIR.glob("*.md"):
            shutil.copy2(src, wiki_dir / src.name)

        status = subprocess.run(["git", "status", "-s"], cwd=str(wiki_dir), capture_output=True, text=True, check=True)
        print("=== Wiki Diff Summary ===")
        print(status.stdout.strip() or "(No changes)")

        if not args.publish:
            print("DRY-RUN COMPLETE: Re-run with --publish after maintainer review to push to GitHub Wiki.")
            return 0

        if not status.stdout.strip():
            print("Wiki is already up to date.")
            return 0

        subprocess.run(["git", "add", "."], cwd=str(wiki_dir), check=True)
        subprocess.run(["git", "commit", "-m", args.message], cwd=str(wiki_dir), check=True)
        subprocess.run(["git", "push"], cwd=str(wiki_dir), check=True)
        print("WIKI PUBLISHED SUCCESSFULLY.")
        return 0


if __name__ == "__main__":
    raise SystemExit(main())
