[Home](Home) &rsaquo; [Home](Home) &rsaquo; **Known Limitations & Remaining Blockers**

# Known Limitations & Remaining Blockers

> Transparent register of infrastructure, dataset, and independent-review blockers.

| Document Information | Details |
| :--- | :--- |
| **Audience** | All users |
| **Implementation Status** | Active Register |
| **Validation Level** | Honest Disclosure |
| **Last Verified** | 2026-12-11 |
| **Reference Commit** | `3d7220a` |

---

# Remaining Blockers & Open Release Gates

**Date:** 2026-12-10  
**Status:** Development / Hardened Alpha (**NOT Production-Ready**)

1. **Docker & PostgreSQL on Local Windows Host:** `docker` and `psql` are not installed on this Windows machine. Live PostgreSQL 16 RLS and `--network=none` `Dockerfile.forensics` container isolation are automated in `.github/workflows/ci.yml` and `infra/scripts/verify_production.sh` for Linux Docker/CI execution.
2. **External DFIR Engine Ground-Truth Validation:** Sleuth Kit (`fls`), `libewf` (`ewfinfo`), Volatility 3 (`vol`), Plaso, Dissect, Zeek, TShark, YARA, and `capa` remain **Unvalidated** in [METHOD_REGISTER.md](../METHOD_REGISTER.md) until validated against licensed NIST CFReDS / Digital Corpora datasets with 3x repeatability and independent human review.
3. **Live Ollama Model Evaluation:** Local Ollama HTTP client and server-side citation guard are implemented and unit-tested (`tests/test_hardening_extensions.py`), but live evaluation against an actual local Ollama model daemon remains pending a host running Ollama.
4. **Playwright Screenshots & Reference Case Studies:** `playwright` is not installed locally; **0 screenshots and 0 completed case studies were fabricated**.
5. **Independent Human Sign-Offs:** Security architecture review, DPO/GDPR retention review, Apache-2.0 root `LICENSE` approval, and independent DFIR investigator UAT remain pending human sign-off.
