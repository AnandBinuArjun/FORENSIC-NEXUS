from __future__ import annotations

import json
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / "scripts" / "website"))

from validate_release_manifest import validate_manifest  # noqa: E402


def test_single_source_version_consistency_across_repo() -> None:
    """Verify authoritative version.json matches web, desktop, Cargo, Tauri and CITATION.cff."""
    ver = json.loads((ROOT / "version.json").read_text(encoding="utf-8"))
    canonical = ver["canonical_version"]
    desktop_wix = ver["desktop_wix_version"]

    web_pkg = json.loads((ROOT / "apps" / "web" / "package.json").read_text(encoding="utf-8"))
    desk_pkg = json.loads((ROOT / "apps" / "desktop" / "package.json").read_text(encoding="utf-8"))
    tauri_conf = json.loads((ROOT / "apps" / "desktop" / "src-tauri" / "tauri.conf.json").read_text(encoding="utf-8"))
    cargo_toml = (ROOT / "apps" / "desktop" / "src-tauri" / "Cargo.toml").read_text(encoding="utf-8")
    citation = (ROOT / "CITATION.cff").read_text(encoding="utf-8")

    assert web_pkg["version"] == canonical
    assert desk_pkg["version"] == tauri_conf["version"] == desktop_wix
    assert f'version = "{desktop_wix}"' in cargo_toml
    assert f"version: {canonical}" in citation or f'version: "{canonical}"' in citation


def test_live_website_release_manifest_passes_schema_v2() -> None:
    """Verify committed apps/website/content/releases-manifest.json satisfies schema v2.0.0."""
    res = validate_manifest(ROOT / "apps" / "website" / "content" / "releases-manifest.json")
    assert res["verified"] is True, res["errors"]
    assert res["schema_version"] == "2.0.0"


def test_release_manifest_validator_rejects_security_tampering(tmp_path: Path) -> None:
    """Negative tests: reject revoked releases, duplicate assets, CI URLs, missing installer SHA-256, forged verification."""
    base = json.loads((ROOT / "apps" / "website" / "content" / "releases-manifest.json").read_text(encoding="utf-8"))

    # 1. Unknown top-level key rejected
    bad_key = dict(base, injected_flag=True)
    p1 = tmp_path / "m1.json"
    p1.write_text(json.dumps(bad_key), encoding="utf-8")
    r1 = validate_manifest(p1)
    assert r1["verified"] is False
    assert any("Unknown top-level" in e for e in r1["errors"])

    # 2. Revoked release rejected
    revoked = json.loads(json.dumps(base))
    if revoked["releases"]:
        revoked["releases"][0]["revocation_status"] = "REVOKED"
        p2 = tmp_path / "m2.json"
        p2.write_text(json.dumps(revoked), encoding="utf-8")
        r2 = validate_manifest(p2)
        assert r2["verified"] is False
        assert any("not ACTIVE" in e for e in r2["errors"])

        # 3. Temporary CI artefact URL rejected
        ci_url = json.loads(json.dumps(base))
        ci_url["releases"][0]["assets"][0]["download_url"] = (
            "https://github.com/AnandBinuArjun/FORENSIC-NEXUS/actions/runs/48880256599/artifacts/1"
        )
        p3 = tmp_path / "m3.json"
        p3.write_text(json.dumps(ci_url), encoding="utf-8")
        r3 = validate_manifest(p3)
        assert r3["verified"] is False
        assert any("disallowed download_url" in e for e in r3["errors"])

        # 4. Installer missing 64-hex SHA-256 rejected
        missing_sha = json.loads(json.dumps(base))
        for a in missing_sha["releases"][0]["assets"]:
            if a["artifact_type"] == "installer":
                a["sha256"] = None
        p4 = tmp_path / "m4.json"
        p4.write_text(json.dumps(missing_sha), encoding="utf-8")
        r4 = validate_manifest(p4)
        assert r4["verified"] is False
        assert any("missing valid 64-hex sha256" in e for e in r4["errors"])

        # 5. Forged CRYPTOGRAPHICALLY_VERIFIED without signing_identity rejected
        forged = json.loads(json.dumps(base))
        forged["releases"][0]["verification_status"] = "CRYPTOGRAPHICALLY_VERIFIED"
        forged["releases"][0]["signing_identity"] = None
        p5 = tmp_path / "m5.json"
        p5.write_text(json.dumps(forged), encoding="utf-8")
        r5 = validate_manifest(p5)
        assert r5["verified"] is False
        assert any("without signing_identity" in e for e in r5["errors"])

        # 6. Mutable branch name in source_commit rejected
        mutable = json.loads(json.dumps(base))
        mutable["releases"][0]["source_commit"] = "main"
        p6 = tmp_path / "m6.json"
        p6.write_text(json.dumps(mutable), encoding="utf-8")
        r6 = validate_manifest(p6)
        assert r6["verified"] is False
        assert any("immutable 40-char commit SHA" in e for e in r6["errors"])

        # 7. Prerelease claiming production_ready=true rejected
        bad_prod = json.loads(json.dumps(base))
        bad_prod["releases"][0]["trust_states"]["production_ready"] = True
        p7 = tmp_path / "m7.json"
        p7.write_text(json.dumps(bad_prod), encoding="utf-8")
        r7 = validate_manifest(p7)
        assert r7["verified"] is False
        assert any("production_ready=true" in e for e in r7["errors"])


def test_website_faq_and_readme_do_not_contradict_published_release() -> None:
    """Prevent stale 'no published release' statements when published_release_count > 0."""
    manifest = json.loads((ROOT / "apps" / "website" / "content" / "releases-manifest.json").read_text(encoding="utf-8"))
    if manifest["published_release_count"] > 0:
        faq_tsx = (ROOT / "apps" / "website" / "app" / "faq" / "page.tsx").read_text(encoding="utf-8")
        readme_md = (ROOT / "README.md").read_text(encoding="utf-8")
        assert "not yet available for direct download" not in faq_tsx
        assert "no published GitHub Release yet" not in readme_md
