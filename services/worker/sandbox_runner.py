"""
Trusted Orchestrator -> Isolated Sandbox Runner (Task 4).
Executes untrusted forensic parsers inside an ephemeral --network=none --read-only container
with ZERO DB credentials, ZERO signing keys, and read-only single-file evidence mount.
"""

from __future__ import annotations

import json
import os
import subprocess
from datetime import datetime
from pathlib import Path
from typing import Any

from adapters.base import AdapterResult, ExtractedArtefact, ExtractedEdge, ExtractedEvent, NormalizedTimestamp
from adapters.registry import get_adapter

MAX_SANDBOX_OUTPUT_BYTES = 10 * 1024 * 1024  # 10 MiB structured JSON cap


def build_docker_sandbox_command(
    *,
    image: str,
    evidence_host_path: Path,
    method_id: str,
    expected_sha256: str,
    parameters: dict[str, Any],
) -> list[str]:
    """Construct strict allowlisted Docker argument array (never shell=True)."""
    return [
        "docker",
        "run",
        "--rm",
        "--network=none",
        "--read-only",
        "--cap-drop=ALL",
        "--security-opt=no-new-privileges:true",
        "--pids-limit=128",
        "--memory=4g",
        "--cpus=2",
        "--tmpfs",
        "/tmp:noexec,nosuid,size=512m",
        "-v",
        f"{evidence_host_path.resolve()}:/evidence/input.bin:ro",
        image,
        "python",
        "sandbox_entrypoint.py",
        "--method-id",
        method_id,
        "--evidence-path",
        "/evidence/input.bin",
        "--expected-sha256",
        expected_sha256,
        "--parameters-json",
        json.dumps(parameters),
    ]


def execute_adapter_isolated(
    *,
    method_id: str,
    evidence_path: Path,
    expected_sha256: str,
    parameters: dict[str, Any],
    timeout_seconds: int = 120,
) -> tuple[AdapterResult, str]:
    """
    Execute an allowlisted forensic adapter via Docker sandbox (SANDBOX_MODE=docker)
    or in-process dev mode (SANDBOX_MODE=inprocess). Returns (AdapterResult, sandbox_mode_label).
    """
    mode = os.environ.get("SANDBOX_MODE", "inprocess")
    if mode != "docker":
        adapter = get_adapter(method_id)
        if adapter is None:
            return AdapterResult(status="failed", tool_name="unknown", tool_version="0", error=f"Method {method_id!r} not allowlisted"), "inprocess_dev"
        return adapter.run(evidence_path, parameters), "inprocess_dev"

    image = os.environ.get("FORENSICS_SANDBOX_IMAGE", "forensicnexus-worker-forensics:pinned")
    cmd = build_docker_sandbox_command(
        image=image,
        evidence_host_path=evidence_path,
        method_id=method_id,
        expected_sha256=expected_sha256,
        parameters=parameters,
    )
    proc = subprocess.run(cmd, shell=False, capture_output=True, timeout=timeout_seconds, check=False)
    if len(proc.stdout) > MAX_SANDBOX_OUTPUT_BYTES:
        return (
            AdapterResult(status="failed", tool_name="sandbox", tool_version="1.0", error="Sandbox output exceeded 10 MiB safety limit"),
            "docker_isolated",
        )
    try:
        data = json.loads(proc.stdout.decode("utf-8"))
    except Exception as exc:
        return (
            AdapterResult(
                status="failed",
                tool_name="sandbox",
                tool_version="1.0",
                error=f"Invalid sandbox JSON output (exit={proc.returncode}): {exc}; stderr={proc.stderr.decode('utf-8', errors='replace')[:300]}",
            ),
            "docker_isolated",
        )

    artefacts = [ExtractedArtefact(locator=a["locator"], payload=a["payload"], digest=a["digest"]) for a in data.get("artefacts", [])]
    events = [
        ExtractedEvent(
            artefact_index=int(e["artefact_index"]),
            event_type=str(e["event_type"]),
            timestamp=NormalizedTimestamp(
                original_time=e.get("original_time"),
                utc_time=datetime.fromisoformat(e["utc_time"]) if e.get("utc_time") else None,
                uncertainty=e.get("uncertainty", {}),
            ),
        )
        for e in data.get("events", [])
    ]
    edges = [
        ExtractedEdge(
            artefact_index=int(ed["artefact_index"]),
            source_type=str(ed["source_type"]),
            source_label=str(ed["source_label"]),
            relation=str(ed["relation"]),
            target_type=str(ed["target_type"]),
            target_label=str(ed["target_label"]),
            assertion_type=str(ed.get("assertion_type", "observed")),
            confidence=float(ed.get("confidence", 1.0)),
        )
        for ed in data.get("edges", [])
    ]
    return (
        AdapterResult(
            status=str(data.get("status", "failed")),
            tool_name=str(data.get("tool_name", method_id)),
            tool_version=str(data.get("tool_version", "unknown")),
            artefacts=artefacts,
            events=events,
            edges=edges,
            warnings=list(data.get("warnings", [])),
            error=data.get("error"),
        ),
        "docker_isolated",
    )
