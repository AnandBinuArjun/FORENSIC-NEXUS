[Home](Home) &rsaquo; [Home](Home) &rsaquo; **Installation Guide**

# Installation Guide

> Verified local development and Docker laboratory installation procedures.

| Document Information | Details |
| :--- | :--- |
| **Audience** | Developers, Investigators, Administrators |
| **Implementation Status** | Implemented |
| **Validation Level** | Tested locally & in CI |
| **Last Verified** | 2026-12-11 |
| **Reference Commit** | `0085a49` |

---

# Authorised Forensic Laboratory Setup

**Status:** Operational Guide for Isolated DFIR Validation Labs

## 1. Authorised Scope & Isolation
All testing, method validation, and case-study exercises must run inside an isolated virtual network with no route to production corporate systems. **Never use real employee data, live customer data, or unauthorised public targets.**

## 2. Reference Hardware & Software
- **Recommended Lab Host:** 8 CPU cores, 32 GB RAM, 200 GB free SSD storage, Docker Engine + Compose v2, Python 3.12+, Node.js 22+.
- **Guest VMs (Optional for Dataset Generation):** Lawfully licensed Windows 11 and Ubuntu Linux VMs snapshotted prior to benign event generation (logon, file creation, USB simulation, benign network capture).
- **Public Reference Datasets:** Use lawfully licensed datasets (e.g., NIST CFReDS, Digital Corpora) and record dataset URL, SHA-256 digest, and independent ground truth before running any parser.

## 3. Lab Validation Workflow
1. Start the stack (`docker compose -f infra/docker-compose.yml up --build`) or run `bash infra/scripts/run_live_verification.sh`.
2. Create an authorised lab case recording scope and retention.
3. Ingest reference evidence through the UI or API; verify `verified` status, SHA-256, WORM lock, and external custody checkpoint.
4. Execute negative tests: 1-byte tampered upload (`409` quarantined), cross-case UUID access (`404`), ZIP path traversal (`failed`), and self-approval of finding (`409`).
5. Export signed manifest and verify offline with `python tools/verify_manifest.py`.
6. Execute restore drill (`tools/restore_drill.py`) and record observed outputs in [docs/METHOD_REGISTER.md](https://github.com/AnandBinuArjun/FORENSIC-NEXUS/blob/main/docs/METHOD_REGISTER.md).

## 4. Reset & Teardown
Tear down lab containers and volumes (`docker compose -f infra/docker-compose.yml down -v`) after validation; retain only licensed fixtures and anonymised validation logs.
