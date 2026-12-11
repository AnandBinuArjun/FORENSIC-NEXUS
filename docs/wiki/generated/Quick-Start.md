[Home](Home) &rsaquo; [Home](Home) &rsaquo; **Quick Start**

# Quick Start

> Get ForensicNexus running locally in under five minutes.

| Document Information | Details |
| :--- | :--- |
| **Audience** | All users |
| **Implementation Status** | Implemented |
| **Validation Level** | Tested |
| **Last Verified** | 2026-12-11 |
| **Reference Commit** | `c69ac0d` |

---

# Quick Start & First Authorised Investigation

## 1. Local Development Setup (Tested)
```bash
pip install -r services/api/requirements.txt
python -m pytest tests -v
```

Start the API, worker, and web UI in separate terminals:
```bash
# Terminal 1: FastAPI Control Plane
uvicorn app.main:app --app-dir services/api --host 127.0.0.1 --port 8000

# Terminal 2: Isolated Outbox & Analysis Worker
python services/worker/worker.py

# Terminal 3: Next.js 16.5.1 Investigator UI
cd apps/web
npm install --no-audit --no-fund
npm run dev
```

## 2. First Investigation Walkthrough
1. Verify API health: `GET http://127.0.0.1:8000/healthz` &rarr; `{"status":"ok"}`.
2. In local `dev_local_jwks` mode, mint a dev RS256 token (or authenticate via Keycloak in Docker Compose) and paste it into the OIDC Session bar at `http://127.0.0.1:3000`.
3. Create a case with written authority, scope, and retention days.
4. Open the case, upload an authorised lab EVTX XML or JSONL fixture through the **Evidence Ingest Wizard**, and verify `verified` status and `CHAIN & SIGS VALID`.
5. Queue the `windows.evtx` method on the **Jobs & Runs** tab, inspect normalised events on the **Timeline** tab, draft a cited finding on **Findings & Reports**, and export the signed custody manifest to verify offline with `python tools/verify_manifest.py`.
