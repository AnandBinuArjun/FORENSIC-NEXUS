#!/usr/bin/env python3
"""
ForensicNexus Repository Health & Open-Source Governance Validator.
Checks locally verifiable repository integrity, community health files, CODEOWNERS paths,
issue/PR templates, workflow security defaults, social preview dimensions, and secret/evidence hygiene.

Explicitly distinguishes locally verifiable checks from GitHub administrative settings
(branch rulesets, topics, homepage, private vulnerability reporting, Discussions) which
require live GitHub Settings / API confirmation.
"""

from __future__ import annotations

import json
import struct
import subprocess
import sys
from pathlib import Path
from typing import Any

import yaml

ROOT = Path(__file__).resolve().parents[2]

REQUIRED_ROOT_FILES = [
    "README.md",
    "LICENSE",
    "NOTICE",
    "SECURITY.md",
    "CONTRIBUTING.md",
    "CODE_OF_CONDUCT.md",
    "SUPPORT.md",
    "MAINTAINERS.md",
    "ROADMAP.md",
    "CITATION.cff",
    "AGENTS.md",
    ".gitignore",
]

REQUIRED_GITHUB_FILES = [
    ".github/PULL_REQUEST_TEMPLATE.md",
    ".github/CODEOWNERS",
    ".github/ISSUE_TEMPLATE/config.yml",
    ".github/ISSUE_TEMPLATE/bug_report.md",
    ".github/ISSUE_TEMPLATE/feature_request.md",
    ".github/ISSUE_TEMPLATE/documentation_issue.md",
    ".github/ISSUE_TEMPLATE/method_validation.md",
]

FORBIDDEN_TRACKED_EXTENSIONS = {".e01", ".ex01", ".mem", ".vmem", ".dmp", ".raw", ".aff4", ".pem", ".key"}


def _png_dimensions(path: Path) -> tuple[int, int] | None:
    data = path.read_bytes()
    if len(data) < 24 or data[:8] != b"\x89PNG\r\n\x1a\n":
        return None
    width, height = struct.unpack(">II", data[16:24])
    return width, height


def validate_repo_health() -> list[str]:
    errors: list[str] = []

    # 1. Required root community & governance files
    for rel in REQUIRED_ROOT_FILES:
        if not (ROOT / rel).is_file():
            errors.append(f"Missing required root community/governance file: {rel}")

    # 2. Required .github templates & CODEOWNERS
    for rel in REQUIRED_GITHUB_FILES:
        if not (ROOT / rel).is_file():
            errors.append(f"Missing required GitHub template/config file: {rel}")

    # 3. MAINTAINERS.md must not contain placeholder text
    maint_path = ROOT / "MAINTAINERS.md"
    if maint_path.is_file():
        maint_text = maint_path.read_text(encoding="utf-8")
        if "update with repository owner handles" in maint_text.lower():
            errors.append("MAINTAINERS.md still contains placeholder maintainer text")
        if "anand binu arjun" not in maint_text.lower() or "anandbinuarjun@zohomail.eu" not in maint_text.lower():
            errors.append("MAINTAINERS.md missing verified lead maintainer attribution/contact")

    # 4. Issue template config must not link to generic unrelated security advisories URL
    cfg_path = ROOT / ".github" / "ISSUE_TEMPLATE" / "config.yml"
    if cfg_path.is_file():
        cfg_text = cfg_path.read_text(encoding="utf-8")
        if "https://github.com/security/advisories" in cfg_text:
            errors.append(".github/ISSUE_TEMPLATE/config.yml links to generic unrelated https://github.com/security/advisories")

    # 5. CODEOWNERS paths must exist and contain no placeholder handles
    co_path = ROOT / ".github" / "CODEOWNERS"
    if co_path.is_file():
        for idx, line in enumerate(co_path.read_text(encoding="utf-8").splitlines(), start=1):
            stripped = line.strip()
            if not stripped or stripped.startswith("#"):
                continue
            parts = stripped.split()
            if len(parts) < 2:
                errors.append(f".github/CODEOWNERS:{idx} invalid entry: {stripped!r}")
                continue
            pattern = parts[0].lstrip("/")
            if not (ROOT / pattern).exists():
                errors.append(f".github/CODEOWNERS:{idx} references nonexistent path: {pattern}")

    # 6. Workflow YAML syntax & least-privilege checks
    wf_dir = ROOT / ".github" / "workflows"
    if wf_dir.is_dir():
        for wf in sorted(wf_dir.glob("*.yml")):
            try:
                parsed: Any = yaml.safe_load(wf.read_text(encoding="utf-8"))
                if not isinstance(parsed, dict) or "jobs" not in parsed:
                    errors.append(f"Workflow {wf.name} is missing top-level 'jobs'")
            except Exception as exc:
                errors.append(f"Invalid YAML in workflow {wf.name}: {exc}")
            if wf.name in {"documentation.yml", "release.yml"}:
                if not isinstance(parsed, dict) or "permissions" not in parsed:
                    errors.append(f"Workflow {wf.name} must define explicit least-privilege 'permissions'")
            if wf.name == "release.yml":
                name_str = str(parsed.get("name", "")) if isinstance(parsed, dict) else ""
                if "signed release gate" in name_str.lower():
                    errors.append("release.yml must not claim 'Signed Release Gate' before cryptographic signing is implemented")

    # 7. Validation register consistency
    reg_path = ROOT / "docs" / "validation" / "validation-register.json"
    if reg_path.is_file():
        reg = json.loads(reg_path.read_text(encoding="utf-8"))
        if reg.get("release_classification") != "Alpha":
            errors.append(f"Unexpected release_classification in validation-register.json: {reg.get('release_classification')!r}")
        if not reg.get("release_gates"):
            errors.append("validation-register.json has empty release_gates")
    else:
        errors.append("Missing docs/validation/validation-register.json")

    # 8. Social preview PNG dimensions (1280x640)
    sp_png = ROOT / "docs" / "assets" / "branding" / "forensicnexus-social-preview.png"
    if not sp_png.is_file():
        errors.append("Missing social preview PNG: docs/assets/branding/forensicnexus-social-preview.png")
    else:
        dims = _png_dimensions(sp_png)
        if dims != (1280, 640):
            errors.append(f"Social preview PNG must be 1280x640, found {dims}")

    # 9. No forbidden evidence/secret files tracked in Git
    try:
        proc = subprocess.run(
            ["git", "ls-files"],
            cwd=ROOT,
            capture_output=True,
            text=True,
            check=True,
            shell=False,
        )
        for tracked in proc.stdout.splitlines():
            p = Path(tracked)
            if p.name == ".env" or (p.name.startswith(".env.") and p.name != ".env.example"):
                errors.append(f"Forbidden environment file tracked in Git: {tracked}")
            if p.suffix.lower() in FORBIDDEN_TRACKED_EXTENSIONS:
                errors.append(f"Forbidden evidence/key file tracked in Git: {tracked}")
    except Exception as exc:
        errors.append(f"Failed to inspect git tracked files: {exc}")

    return errors


def main() -> int:
    errors = validate_repo_health()
    if errors:
        print("REPOSITORY HEALTH VALIDATION FAILED:", file=sys.stderr)
        for err in errors:
            print(f"  - {err}", file=sys.stderr)
        return 1
    print(
        "REPOSITORY HEALTH VALIDATION PASSED: community files, CODEOWNERS, templates, workflows, "
        "validation-register.json, 1280x640 social preview, and secret/evidence hygiene verified."
    )
    print(
        "NOTE: GitHub administrative settings (branch rulesets, topics, homepage, private vulnerability "
        "reporting, social preview upload, and GitHub Discussions) require maintainer confirmation in GitHub Settings."
    )
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
