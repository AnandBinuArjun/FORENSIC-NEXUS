# GitHub Container Registry (GHCR) & Container Security

**Status:** Dockerfiles Hardened & Staged in `.github/workflows/release.yml` (`publish_ghcr=false` by default — **no images published without explicit maintainer approval**)

## 1. Planned GHCR Image Naming & Architecture

| Service | GHCR Image Name | Dockerfile | Runtime User | Security Posture |
| :--- | :--- | :--- | :--- | :--- |
| **Control Plane API** | `ghcr.io/anandbinuarjun/forensic-nexus-api` | `services/api/Dockerfile` | `fnuser` (UID `10001`) | Non-root, `HEALTHCHECK /healthz`, `read_only: true`, `cap_drop: [ALL]` |
| **NEXUS Web UI** | `ghcr.io/anandbinuarjun/forensic-nexus-web` | `apps/web/Dockerfile` | `fnweb` (UID `10003`) | Multi-stage Alpine, `npm ci` lockfile build, non-root, `HEALTHCHECK` |
| **Trusted Worker** | `ghcr.io/anandbinuarjun/forensic-nexus-worker` | `services/worker/Dockerfile` | `fnworker` (UID `10002`) | Non-root, `read_only: true`, `cap_drop: [ALL]`, internal networks only |
| **Isolated Forensics Sandbox** | `ghcr.io/anandbinuarjun/forensic-nexus-forensics` | `services/worker/Dockerfile.forensics` | `fnworker` (UID `10002`) | **`--network=none`**, read-only rootfs, `:ro` evidence mounts, `pids: 128`, `cap_drop: [ALL]` |

## 2. Tagging, Digests & Attestations
- Every staged build tags both the semantic version (`:<version_tag>`) and immutable source commit (`:sha-<commit_sha>`).
- Production deployments should reference **immutable SHA-256 image digests** (`@sha256:...`) rather than mutable tags.
- When `publish_ghcr=true` is explicitly approved in `release-approval`, `.github/workflows/release.yml` pushes images to GHCR and attaches GitHub Build Provenance Attestations (`actions/attest-build-provenance@v2`).
- Multi-platform (`linux/arm64`) builds are **not** advertised until every bundled DFIR engine (`sleuthkit`, `ewf-tools`, `yara`, `volatility3`) is verified on `arm64`.
