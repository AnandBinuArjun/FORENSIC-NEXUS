# services/api — ForensicNexus FastAPI Control Plane

Typed Python 3.12 + FastAPI modular monolith implementing OIDC JWT auth, RBAC & cross-case 404 masking, `Idempotency-Key`, WORM Vault Gateway, RFC 8785 + Ed25519 custody ledger, analysis runs, timeline, findings/peer-review, signed reports, entity graph, and local-first AI governance.

Run locally: `uvicorn app.main:app --app-dir services/api --host 127.0.0.1 --port 8000`.
