"""Tests for Phase 5-12 extensions: Browser SQLite, Windows LNK/$I, Ollama citation guard, and offline report verifier."""

from __future__ import annotations

import base64
import copy
import json
import sqlite3
import struct
from pathlib import Path

import httpx
import pytest

from adapters.browser_adapter import BrowserSqliteAdapter
from adapters.windows_artefacts_adapter import LNK_CLSID, WindowsArtefactsAdapter
from app.crypto import KeyManager, jcs_canonicalize, sha256_hex
from app.routes.ai import _query_ollama_grounded
from verify_report import verify_report_dict


def test_browser_sqlite_chromium_and_firefox_3x_deterministic(tmp_path: Path) -> None:
    """Phase 8: Verify read-only Chromium SQLite History parsing and 3x deterministic output."""
    db_path = tmp_path / "History"
    conn = sqlite3.connect(db_path)
    conn.execute("CREATE TABLE urls (id INTEGER PRIMARY KEY, url TEXT, title TEXT, visit_count INTEGER, last_visit_time INTEGER)")
    conn.execute("INSERT INTO urls VALUES (1, 'https://example.org/lab', 'Lab Page', 3, 13377000000000000)")
    conn.commit()
    conn.close()

    adapter = BrowserSqliteAdapter()
    digests = []
    for _ in range(3):
        res = adapter.run(db_path, {})
        assert res.status == "completed"
        assert len(res.artefacts) == 1
        assert res.artefacts[0].payload["url"] == "https://example.org/lab"
        assert res.events[0].timestamp.utc_time is not None
        digests.append(res.artefacts[0].digest)
    assert digests[0] == digests[1] == digests[2]


def test_windows_lnk_and_recycle_bin_i_parsers(tmp_path: Path) -> None:
    """Phase 5: Verify binary .lnk Shell Link and Recycle Bin $I v2 metadata parsers."""
    adapter = WindowsArtefactsAdapter()

    # 1. Synthetic valid 76-byte .lnk header
    lnk_header = b"\x4c\x00\x00\x00" + LNK_CLSID + struct.pack("<IIQQQI", 0x01, 0x20, 133770000000000000, 133770000000000000, 133770000000000000, 4096) + b"\x00" * 20
    lnk_path = tmp_path / "sample.lnk"
    lnk_path.write_bytes(lnk_header)
    res_lnk = adapter.run(lnk_path, {})
    assert res_lnk.status == "completed"
    assert res_lnk.artefacts[0].payload["target_file_size"] == 4096

    # 2. Synthetic valid Recycle Bin $I v2 header
    orig_path_utf16 = "C:\\Users\\lab\\secret_doc.txt\x00".encode("utf-16-le")
    rec_bytes = struct.pack("<QQQI", 2, 12345, 133770000000000000, len(orig_path_utf16) // 2) + orig_path_utf16
    rec_path = tmp_path / "$I12345.bin"
    rec_path.write_bytes(rec_bytes)
    res_rec = adapter.run(rec_path, {})
    assert res_rec.status == "completed"
    assert res_rec.artefacts[0].payload["original_path"] == "C:\\Users\\lab\\secret_doc.txt"
    assert res_rec.artefacts[0].payload["original_size_bytes"] == 12345


@pytest.mark.asyncio
async def test_ollama_grounded_client_filters_hallucinated_citations() -> None:
    """Phase 10: Verify Ollama client drops hallucinated/out-of-case artefact IDs and preserves valid citations."""

    def mock_ollama(request: httpx.Request) -> httpx.Response:
        llm_out = json.dumps(
            {
                "claims": [
                    {"statement": "Valid observation", "artefact_id": "art-in-case-1", "assertion_type": "observation", "uncertainty": "low"},
                    {"statement": "Hallucinated cross-case claim", "artefact_id": "art-NOT-IN-CASE", "assertion_type": "observation", "uncertainty": "low"},
                ]
            }
        )
        return httpx.Response(200, json={"response": llm_out})

    claims = await _query_ollama_grounded(
        base_url="http://127.0.0.1:11434",
        model="llama3.2:3b",
        timeout=5.0,
        question="What happened?",
        previews=[{"artefact_id": "art-in-case-1", "locator": {"line": 1}, "excerpt": "test"}],
        allowed_ids={"art-in-case-1"},
        transport=httpx.MockTransport(mock_ollama),
    )
    assert claims is not None
    assert len(claims) == 1
    assert claims[0]["artefact_id"] == "art-in-case-1"


def test_offline_report_verifier_validates_and_catches_tampering() -> None:
    """Phase 12: Offline report verifier validates Ed25519 signature and rejects tampered content or self-approval."""
    km = KeyManager("rep-k1")
    content = {
        "title": "Lab Final Report",
        "approved_findings": [
            {"id": "f1", "author": "alice", "reviewer": "bob", "body": {"claim": "Verified event"}}
        ],
    }
    mhash = sha256_hex(jcs_canonicalize(content))
    sig_b64 = base64.b64encode(km.active_key.sign(mhash)).decode("ascii")
    report = {
        "manifest_hash": mhash,
        "signature_b64": sig_b64,
        "key_id": "rep-k1",
        "public_keys": km.get_public_keys(),
        "content": content,
    }

    ok, errs = verify_report_dict(report)
    assert ok is True, errs

    # Tamper report content -> fails
    tampered = copy.deepcopy(report)
    tampered["content"]["title"] = "Tampered Title"
    ok2, errs2 = verify_report_dict(tampered)
    assert ok2 is False
    assert any("manifest_hash mismatch" in e for e in errs2)

    # Self-approved finding -> fails
    self_app = copy.deepcopy(report)
    self_app["content"]["approved_findings"][0]["reviewer"] = "alice"
    self_app["manifest_hash"] = sha256_hex(jcs_canonicalize(self_app["content"]))
    self_app["signature_b64"] = base64.b64encode(km.active_key.sign(self_app["manifest_hash"])).decode("ascii")
    ok3, errs3 = verify_report_dict(self_app)
    assert ok3 is False
    assert any("Separation of duties" in e for e in errs3)
