"""Phase 7 / Final Validation Tasks 10-11: Security hardening, malformed evidence, timeout, and custody tampering regressions."""

from __future__ import annotations

import copy
import hashlib
import io
import sys
import zipfile
from pathlib import Path

import pytest
from httpx import ASGITransport, AsyncClient

ROOT = Path(__file__).resolve().parents[1]
for p in (ROOT / "services" / "api", ROOT / "services" / "worker", ROOT / "tools"):
    if str(p) not in sys.path:
        sys.path.insert(0, str(p))

from adapters.base import run_allowlisted_command, validate_zip_archive  # noqa: E402
from adapters.browser_adapter import BrowserSqliteAdapter  # noqa: E402
from adapters.cloud_network_malware_mobile_adapters import CloudAuditAdapter, NetworkEmailAdapter  # noqa: E402
from adapters.evtx_adapter import EvtxAdapter  # noqa: E402
from app.auth import get_dev_idp  # noqa: E402
from app.config import Settings  # noqa: E402
from app.main import create_app  # noqa: E402
from verify_manifest import verify_manifest_dict  # noqa: E402


def test_malformed_evidence_fails_gracefully_across_adapters(tmp_path: Path) -> None:
    """Verify truncated/corrupted evidence never crashes forensic adapters."""
    trunc_pcap = tmp_path / "trunc.pcap"
    trunc_pcap.write_bytes(b"\xd4\xc3\xb2\xa1\x02\x00")
    res_pcap = NetworkEmailAdapter().run(trunc_pcap, {})
    assert res_pcap.status == "failed"

    bad_cloud = tmp_path / "bad_cloud.json"
    bad_cloud.write_text("{not valid json", encoding="utf-8")
    res_cloud = CloudAuditAdapter().run(bad_cloud, {})
    assert res_cloud.status == "failed"

    bad_evtx = tmp_path / "bad.jsonl"
    bad_evtx.write_text("not-json-at-all\n", encoding="utf-8")
    res_evtx = EvtxAdapter().run(bad_evtx, {})
    assert res_evtx.status == "failed"

    bad_sqlite = tmp_path / "not_a_db.sqlite"
    bad_sqlite.write_bytes(b"definitely not sqlite format")
    res_browser = BrowserSqliteAdapter().run(bad_sqlite, {})
    assert res_browser.status == "failed"


def test_zip_symlink_and_zip_bomb_ratio_rejected(tmp_path: Path) -> None:
    """Verify validate_zip_archive blocks Unix symlink members and high-ratio zip bombs."""
    sym_zip = tmp_path / "symlink.zip"
    with zipfile.ZipFile(sym_zip, "w") as zf:
        zi = zipfile.ZipInfo("evil_link")
        zi.external_attr = (0o120777 << 16)
        zf.writestr(zi, "/etc/passwd")
    with pytest.raises(ValueError, match="Symlink archive member rejected"):
        validate_zip_archive(sym_zip)

    bomb_zip = tmp_path / "bomb.zip"
    with zipfile.ZipFile(bomb_zip, "w", compression=zipfile.ZIP_DEFLATED) as zf:
        zf.writestr("zeros.bin", b"\x00" * 500_000)
    with pytest.raises(ValueError, match="compression ratio rejected"):
        validate_zip_archive(bomb_zip, max_ratio=50.0)


def test_allowlisted_command_enforces_timeout() -> None:
    """Verify run_allowlisted_command terminates slow subprocesses on timeout."""
    avail, code, _out, err = run_allowlisted_command(
        sys.executable,
        ["-c", "import time; time.sleep(5)"],
        timeout_seconds=1,
    )
    assert avail is True
    assert code == -1
    assert "timed out" in err.lower()


@pytest.mark.asyncio
async def test_custody_tamper_modes_and_cross_case_404_and_legal_hold(tmp_path: Path) -> None:
    """Verify custody sequence/hash/signature tampering rejection, cross-case 404 masking, and legal-hold enforcement."""
    settings = Settings(
        environment="test",
        database_url=f"sqlite:///{(tmp_path / 'sec.db').as_posix()}",
        auth_mode="dev_local_jwks",
        local_vault_dir=tmp_path / "vault",
        checkpoint_dir=tmp_path / "checkpoints",
        kms_key_id="sec-reg-ed25519-v1",
    )
    app = create_app(settings)
    idp = get_dev_idp()
    owner_tok = idp.issue_token("sec_owner", issuer=settings.oidc_issuer, audience=settings.oidc_audience)
    outsider_tok = idp.issue_token("sec_outsider", issuer=settings.oidc_issuer, audience=settings.oidc_audience)

    raw = b"Authorised security regression fixture bytes"
    sha = hashlib.sha256(raw).hexdigest()

    async with app.router.lifespan_context(app):
        async with AsyncClient(transport=ASGITransport(app=app), base_url="http://test") as client:
            c_id = (
                await client.post(
                    "/api/v1/cases",
                    json={"title": "Sec Reg Case", "authority": "AUTH-SEC", "scope": "Lab"},
                    headers={"Authorization": f"Bearer {owner_tok}", "Idempotency-Key": "sec-reg-case-01"},
                )
            ).json()["id"]

            ev = (
                await client.post(
                    f"/api/v1/cases/{c_id}/evidence",
                    json={
                        "filename": "fixture.bin",
                        "expected_sha256": sha,
                        "expected_size_bytes": len(raw),
                        "legal_hold": True,
                        "source": {
                            "source_type": "binary",
                            "source_identifier": "SEC-LAB-01",
                            "acquisition_tool": "lab",
                            "acquisition_tool_version": "1.0",
                            "acquisition_authority": "AUTH-SEC",
                        },
                    },
                    headers={"Authorization": f"Bearer {owner_tok}", "Idempotency-Key": "sec-reg-res-01"},
                )
            ).json()
            await client.put(ev["upload_url"], content=raw, headers={"Authorization": f"Bearer {owner_tok}"})
            fin = (
                await client.post(
                    f"/api/v1/cases/{c_id}/evidence/{ev['id']}/finalize",
                    json={"upload_session_id": ev["upload_session_id"]},
                    headers={"Authorization": f"Bearer {owner_tok}", "Idempotency-Key": "sec-reg-fin-01"},
                )
            ).json()

            # 1. Cross-case / non-member MUST receive 404 (not 403) even with valid UUID
            r_out = await client.get(f"/api/v1/cases/{c_id}/evidence/{ev['id']}/custody", headers={"Authorization": f"Bearer {outsider_tok}"})
            assert r_out.status_code == 404

            # 2. Export clean manifest and verify offline tamper modes
            manifest = (
                await client.post(
                    f"/api/v1/cases/{c_id}/evidence/{ev['id']}/export-manifest",
                    headers={"Authorization": f"Bearer {owner_tok}", "Idempotency-Key": "sec-reg-exp-01"},
                )
            ).json()
            ev_file = settings.local_vault_dir / "vault" / fin["object_key"]
            ok_clean, errs_clean = verify_manifest_dict(manifest, ev_file)
            assert ok_clean is True, errs_clean

            # 2a. Sequence gap tampering
            m_seq = copy.deepcopy(manifest)
            m_seq["custody_events"][-1]["seq"] = 99
            ok_seq, _ = verify_manifest_dict(m_seq, ev_file)
            assert ok_seq is False

            # 2b. Signature substitution tampering (swap event 1 signature onto event 2)
            m_sig = copy.deepcopy(manifest)
            m_sig["custody_events"][1]["signature_b64"] = m_sig["custody_events"][0]["signature_b64"]
            ok_sig, _ = verify_manifest_dict(m_sig, ev_file)
            assert ok_sig is False
