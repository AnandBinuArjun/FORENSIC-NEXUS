[Home](Home) &rsaquo; [Home](Home) &rsaquo; **Temporal Intelligence**

# Temporal Intelligence

> Multi-source timeline reconstruction preserving verbatim timestamps and timezone uncertainty.

| Document Information | Details |
| :--- | :--- |
| **Audience** | Investigators |
| **Implementation Status** | Implemented |
| **Validation Level** | Laboratory & Browser Validated |
| **Last Verified** | 2026-12-11 |
| **Reference Commit** | `05b21ac` |

---

![Temporal Intelligence Explorer](https://raw.githubusercontent.com/AnandBinuArjun/FORENSIC-NEXUS/main/docs/assets/screenshots/05-investigation-timeline.png)

*Chronological event spine with Original vs Normalised UTC toggle, bookmarking, and accessible table view.*

## Timezone Integrity Rule (`FN-05`)

ForensicNexus preserves `original_time` verbatim. When a source timestamp lacks an explicit timezone offset, `utc_time` remains `null` and `uncertainty.missing_timezone` is flagged (`Missing TZ (Not Assumed)`). Ambiguous timestamps are never silently coerced to UTC.
