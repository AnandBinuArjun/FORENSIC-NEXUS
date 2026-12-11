[Home](Home) &rsaquo; [Home](Home) &rsaquo; **Specialist Forensic Studios**

# Specialist Forensic Studios

> Live Method Validation Register and allowlisted sandboxed execution across 9 forensic disciplines.

| Document Information | Details |
| :--- | :--- |
| **Audience** | Examiners, DFIR Specialists |
| **Implementation Status** | Implemented (with honest Blocked disclosures) |
| **Validation Level** | CI & Browser Validated |
| **Last Verified** | 2026-12-11 |
| **Reference Commit** | `3d7220a` |

---

![Specialist Forensic Studios and Method Register](https://raw.githubusercontent.com/AnandBinuArjun/FORENSIC-NEXUS/main/docs/assets/screenshots/14-forensic-studios.png)

*Live GET /api/v1/methods register explicitly separating validated, unvalidated, and blocked engines.*

![Forensic Jobs Console](https://raw.githubusercontent.com/AnandBinuArjun/FORENSIC-NEXUS/main/docs/assets/screenshots/04-jobs-runs.png)

*Allowlisted method execution queue and extracted artefacts payload inspector.*

All adapters execute with `shell=False` and read-only evidence mounts. Blocked methods (such as `memory.volatility3`) are never disguised as operational.
