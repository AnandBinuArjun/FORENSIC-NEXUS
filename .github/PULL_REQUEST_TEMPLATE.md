## Summary
Describe what changed and why.

- **Problem Solved:**
- **Related Issue(s):** `#`
- **Change Type:** `bugfix` | `feature` | `security-hardening` | `forensic-validation` | `documentation` | `infrastructure`
- **Affected Components:** `services/api` | `services/worker` | `apps/web` | `database/migrations` | `infra` | `docs` | `.github`

## Screenshots (if UI changed)
Attach genuine before/after screenshots (never attach sensitive data or confidential evidence).

## Tests Executed & Actual Results
Record **actual** commands executed and observed outcomes (never mark skipped or unexecuted tests as passed):
- [ ] `python -m pytest -q` — Result:
- [ ] `python tools/verify_readiness.py` — Result:
- [ ] `python scripts/documentation/validate_assets.py` — Result:
- [ ] `python scripts/repository/validate_repo_health.py` — Result:
- [ ] `cd apps/web && npm run typecheck && npm run build` — Result (if UI changed):

## Security, Privacy & Forensic Evidence Impact
- [ ] Does **NOT** introduce `shell=True`, `dangerouslySetInnerHTML`, hardcoded secrets, bearer tokens, or real/unauthorised forensic evidence
- [ ] Preserves read-only original evidence handling, PostgreSQL `FORCE ROW LEVEL SECURITY`, and fail-closed production defaults (`AI_ENABLED_IN_PRODUCTION=false`, `ALLOW_UNVALIDATED_METHODS_IN_PRODUCTION=false`)
- [ ] **Security-Sensitive Review Gate:** Changes to auth/OIDC, custody cryptography, RLS, vault retention/disposition, worker sandbox, AI egress, or CI/release workflows are explicitly highlighted for maintainer review
- [ ] Backward compatibility & database migration impact documented (if any):
- [ ] Documentation updated (`docs/METHOD_REGISTER.md`, `docs/PRODUCTION_SUPPORT_MATRIX.md`, `docs/TEST_TRACEABILITY.md`, `docs/ADRS.md`, or `docs/validation/validation-register.json` as applicable)
