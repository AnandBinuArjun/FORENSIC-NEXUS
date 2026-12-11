[Home](Home) &rsaquo; [Home](Home) &rsaquo; **Product Overview**

# Product Overview

> Purpose, evidence-first philosophy, and target users of ForensicNexus.

| Document Information | Details |
| :--- | :--- |
| **Audience** | All users |
| **Implementation Status** | Implemented (v0.1.0-alpha) |
| **Validation Level** | Unit, CI & Laboratory Validated |
| **Last Verified** | 2026-12-11 |
| **Reference Commit** | `3d7220a` |

---

## Why ForensicNexus Exists

Conventional incident response dashboards frequently blend mutable logs, unverified alerts, and opaque AI summaries. ForensicNexus separates four immutable layers:

1. **Original Evidence:** Read-only raw bytes verified by SHA-256 and protected by S3 Object Lock (`COMPLIANCE`) or development `LocalDevVault` (`0444`).
2. **Extracted Artefacts:** Append-only structured records linked to exact source locators, adapter versions, and run IDs.
3. **Timeline Observations:** Verbatim `original_time` preserved alongside nullable `utc_time` and explicit missing-timezone flags.
4. **Verified Findings & Signed Reports:** Human-authored assertions with mandatory artefact citations, independent peer review (`reviewer != author`), Ed25519 signatures, and offline CLI verification.

## Core Engineering Principles

- **Evidence Before Intelligence.**
- **Verification Before Conclusion.**
- **Security Before Convenience.**
- **Zero Telemetry by Default.**

## Related Documentation

- [Application Showcase](Application-Showcase)
- [Features & Capabilities](Features-and-Capabilities)
- [Project Maturity](Project-Maturity)
