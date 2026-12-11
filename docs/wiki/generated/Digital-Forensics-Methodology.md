[Home](Home) &rsaquo; [Home](Home) &rsaquo; **Digital Forensics Methodology**

# Digital Forensics Methodology

> Evidence lifecycle, method register, error handling, and standards alignment.

| Document Information | Details |
| :--- | :--- |
| **Audience** | DFIR Investigators, Reviewers |
| **Implementation Status** | Active Standard |
| **Validation Level** | Aligned (Not Accredited) |
| **Last Verified** | 2026-12-11 |
| **Reference Commit** | `93ca66f` |

---

# Forensic Methodology & Validation

**Status:** Methodology Enforced in Platform Workflow; External Engine Validation Tracked in [docs/METHOD_REGISTER.md](https://github.com/AnandBinuArjun/FORENSIC-NEXUS/blob/main/docs/METHOD_REGISTER.md)

## 1. Investigation Lifecycle
ForensicNexus models the DFIR lifecycle in strict sequence:
`Authorisation & Scope` &rarr; `Identification` &rarr; `Preservation` &rarr; `Acquisition` &rarr; `Examination` &rarr; `Analysis` &rarr; `Reporting` &rarr; `Independent Review` &rarr; `Retention / Approved Disposition`.

Every case records written authority and scope. Every acquisition records operator, source identifier, acquisition tool/version, clock context, and expected/observed SHA-256 digests. Logical exports are never represented as complete physical disk images.

## 2. Timestamp Normalisation & Uncertainty (`FN-05`)
Implemented in `services/worker/adapters/base.py` (`parse_timestamp_strict`):
- Original timestamp strings are always preserved verbatim (`original_time`).
- Timestamps with explicit timezone offsets are normalised to UTC (`utc_time`) with the original offset recorded in `uncertainty`.
- **No Silent Timezone Assumptions:** Timestamps lacking a timezone offset keep `utc_time = null` and set `uncertainty = {"missing_timezone": true, "timezone_assumed": false}`.

## 3. Repeatability, Method Register & Validation Gates
Every forensic adapter declares `method_id`, `method_version`, `tool_name`, `tool_version`, `supported_formats`, `limitations`, and `validation_status`.
- Deterministic methods are verified with at least **3 repeat executions** comparing canonical artefact digests (verified for `windows.evtx` XML/JSONL in `tests/test_phases_2_to_5.py`).
- Unsupported formats (e.g., raw binary `ElfFile\0` EVTX without `python-evtx`) and absent host binaries (`fls`, `ewfinfo`, `vol`, `log2timeline.py`, `target-query`, `zeek`, `tshark`, `yara`, `capa`) fail visibly with explicit errors (`tool_unavailable`) and remain marked **Unvalidated** in [docs/METHOD_REGISTER.md](https://github.com/AnandBinuArjun/FORENSIC-NEXUS/blob/main/docs/METHOD_REGISTER.md).
- Independent human reviewer approval is required before any method is promoted to operational validation.

## 4. Findings, Alternative Explanations & Peer Review (`FN-06`, `FN-07`)
- Findings must cite at least one verified artefact within the same case (`finding_sources`), classify assertions (`observed_fact`, `inference`, `hypothesis`, `unknown`), and record rationale and competing explanations.
- Authors cannot approve their own findings (`409 Conflict` at API and `CHECK` constraint in PostgreSQL).
- Signed reports include only independently approved findings, methods used, and explicit limitations.

## 5. Standards References (Design Alignment Only)
Design informed by ISO/IEC 27037, ISO/IEC 27041, ISO/IEC 27042, ISO/IEC 27043, ISO/IEC 17025, NIST SP 800-86, and the UK Forensic Science Regulator (FSR) Code of Practice. Verify current editions and jurisdictional applicability before operational use; **design alignment does not constitute certification, accreditation, or legal admissibility**.
