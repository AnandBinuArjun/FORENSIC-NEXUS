#!/usr/bin/env python3
"""
Phase 6 Task 7: Authorised Memory Forensics Investigation Runner (Case 03).
Executes Volatility 3 (`memory.volatility3`) against a caller-supplied authorised memory image.
Never fabricates process records or memory artefacts when Volatility 3 or an authorised image is absent.
"""

from __future__ import annotations

import argparse
import asyncio
import hashlib
import json
import shutil
import sys
import tempfile
from pathlib import Path

from httpx import ASGITransport, AsyncClient

ROOT = Path(__file__).resolve().parents[1]
for p in (ROOT / "services" / "api", ROOT / "services" / "worker", ROOT / "tools"):
    if str(p) not in sys.path:
        sys.path.insert(0, str(p))

from app.auth import get_dev_idp  # noqa: E402
from app.config import Settings  # noqa: E402
from app.crypto import KeyManager  # noqa: E402
from app.main import create_app  # noqa: E402
from verify_manifest import verify_manifest_dict  # noqa: E402
from worker import process_outbox_batch  # noqa: E402


async def run_memory_investigation(image_path: Path) -> dict[str, object]:
    vol_path = shutil.which("vol")
    if not vol_path:
        return {
            "case_title": "Case 03 — Memory Forensics Investigation",
            "status": "blocked",
            "reason": "Volatility 3 binary (`vol`) is not installed on PATH. Run inside infra/docker-compose.forensics.yml or a Linux lab host with Volatility 3 and symbol tables.",
            "vol_binary": None,
            "image_path": str(image_path),
            "human_investigator_signoff": "PENDING",
        }
    if not image_path.is_file():
        return {
            "case_title": "Case 03 — Memory Forensics Investigation",
            "status": "blocked",
            "reason": f"Authorised memory image not found at {image_path}. Supply a verified reference dump via --image.",
            "vol_binary": vol_path,
            "image_path": str(image_path),
            "human_investigator_signoff": "PENDING",
        }

    raw = image_path.read_bytes()
    sha = hashlib.sha256(raw).hexdigest()

    with tempfile.TemporaryDirectory(prefix="fn_case03_") as td:
        tmp = Path(td)
        settings = Settings(
            environment="test",
            database_url=f"sqlite:///{(tmp / 'case03.db').as_posix()}",
            auth_mode="dev_local_jwks",
            local_vault_dir=tmp / "vault",
            checkpoint_dir=tmp / "checkpoints",
            kms_key_id="lab-case03-ed25519-v1",
        )
        app = create_app(settings)
        idp = get_dev_idp()
        owner_tok = idp.issue_token("lab_owner", issuer=settings.oidc_issuer, audience=settings.oidc_audience)

        async with app.router.lifespan_context(app):
            async with AsyncClient(transport=ASGITransport(app=app), base_url="http://test") as client:
                c_id = (
                    await client.post(
                        "/api/v1/cases",
                        json={"title": "Case 03 — Memory Forensics Investigation", "authority": "LAB-CHARTER-03", "scope": f"Authorised memory image {image_path.name}"},
                        headers={"Authorization": f"Bearer {owner_tok}", "Idempotency-Key": "idem-c03-case"},
                    )
                ).json()["id"]
                ev = (
                    await client.post(
                        f"/api/v1/cases/{c_id}/evidence",
                        json={
                            "filename": image_path.name,
                            "expected_sha256": sha,
                            "expected_size_bytes": len(raw),
                            "source": {
                                "source_type": "memory_dump",
                                "source_identifier": image_path.name,
                                "acquisition_tool": "authorised-reference-dataset",
                                "acquisition_tool_version": "1.0.0",
                                "acquisition_authority": "LAB-CHARTER-03",
                            },
                        },
                        headers={"Authorization": f"Bearer {owner_tok}", "Idempotency-Key": "idem-c03-res"},
                    )
                ).json()
                await client.put(ev["upload_url"], content=raw, headers={"Authorization": f"Bearer {owner_tok}"})
                fin = (
                    await client.post(
                        f"/api/v1/cases/{c_id}/evidence/{ev['id']}/finalize",
                        json={"upload_session_id": ev["upload_session_id"]},
                        headers={"Authorization": f"Bearer {owner_tok}", "Idempotency-Key": "idem-c03-fin"},
                    )
                ).json()
                run = (
                    await client.post(
                        f"/api/v1/cases/{c_id}/runs",
                        json={"evidence_id": ev["id"], "method_id": "memory.volatility3", "method_version": "1.0.0", "parameters": {}},
                        headers={"Authorization": f"Bearer {owner_tok}", "Idempotency-Key": "idem-c03-run"},
                    )
                ).json()

                km = KeyManager(settings.kms_key_id)
                await process_outbox_batch(app.state.session_factory, app.state.vault, km, settings.checkpoint_dir, batch_size=20)
                arts = (await client.get(f"/api/v1/cases/{c_id}/artefacts", headers={"Authorization": f"Bearer {owner_tok}"})).json()
                runs = (await client.get(f"/api/v1/cases/{c_id}/runs", headers={"Authorization": f"Bearer {owner_tok}"})).json()
                m0 = (
                    await client.post(
                        f"/api/v1/cases/{c_id}/evidence/{ev['id']}/export-manifest",
                        headers={"Authorization": f"Bearer {owner_tok}", "Idempotency-Key": "idem-c03-exp"},
                    )
                ).json()
                custody_ok, _ = verify_manifest_dict(m0, settings.local_vault_dir / "vault" / fin["object_key"])
                return {
                    "case_title": "Case 03 — Memory Forensics Investigation",
                    "status": runs[0]["status"] if runs else run["status"],
                    "vol_binary": vol_path,
                    "evidence_sha256": sha,
                    "artefacts_extracted": len(arts),
                    "custody_manifest_verified_offline": custody_ok,
                    "human_investigator_signoff": "PENDING",
                }


def main() -> int:
    parser = argparse.ArgumentParser(description="ForensicNexus Case 03 Memory Forensics Runner")
    parser.add_argument("--image", type=Path, default=Path("datasets/memory_reference.raw"))
    args = parser.parse_args()
    result = asyncio.run(run_memory_investigation(args.image))
    print(json.dumps(result, indent=2))
    return 0 if result.get("status") != "failed" else 1


if __name__ == "__main__":
    raise SystemExit(main())
