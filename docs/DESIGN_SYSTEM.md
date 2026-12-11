# ForensicNexus — NEXUS Evidence Intelligence Studio Design System

**Design Language:** NEXUS — Evidence Intelligence Studio  
**Creator &amp; Lead Developer:** Anand Binu Arjun ([abarjun.online](https://abarjun.online))  
**Implementation:** `apps/web/src/app/globals.css`, `apps/web/src/components/ui/Primitives.tsx`, `apps/web/src/components/ui/Icons.tsx`

## 1. Semantic Colour Tokens
ForensicNexus supports **Carbon Dark (`dark`)**, **Platinum Light (`light`)**, and **High Contrast (`high-contrast`)** themes via `document.documentElement.dataset.theme` (`Theme` switcher in Command Bar and `Ctrl+K` Command Palette) plus **Comfortable / Compact** density via `dataset.density`.

| Role | CSS Variable | Carbon Dark | Platinum Light | High Contrast |
| :--- | :--- | :--- | :--- | :--- |
| Canvas | `--bg` | `#090B10` | `#F4F6F9` | `#000000` |
| Surface | `--surface` | `#11161E` | `#FFFFFF` | `#0A0A0A` |
| Elevated Surface | `--elevated` | `#1B2430` | `#EEF2F6` | `#141414` |
| Structural Border | `--border` | `#303B47` | `#CBD5E1` | `#FFFFFF` |
| Evidence Accent | `--evidence` | `#76E6CF` | `#0F766E` | `#76E6CF` |
| Intelligence Accent | `--analysis` | `#7096F8` | `#1D4ED8` | `#93C5FD` |
| AI Amethyst Accent | `--ai` | `#B5A0F5` | `#6D28D9` | `#D8B4FE` |
| Warning / Unverified / Blocked | `--status-unverified` / `--status-blocked` | `#E8B66D` | `#92400E` / `#9A3412` | `#FDE047` |
| Critical / Failed | `--status-failed` | `#F07878` | `#B91C1C` | `#FCA5A5` |
| Primary / Secondary / Muted Text | `--text` / `--text-secondary` / `--text-muted` | `#F2F4F8` / `#AAB6C5` / `#8492A5` | `#0F172A` / `#334155` / `#475569` | `#FFFFFF` / `#F5F5F5` / `#E5E5E5` |

## 2. Status Communication (Never Colour-Only)
All semantic states (`verified`, `unverified`, `pending`, `blocked`, `failed`, `experimental`, `readonly`, `info`, `ai`) are rendered through `<StatusBadge>` in `apps/web/src/components/ui/Primitives.tsx`, pairing an explicit SVG icon with descriptive text so colour is never the sole indicator (WCAG 2.2 AA).

## 3. Typography &amp; Motion Discipline
- **Display / Identity:** `Space Grotesk` (`--font-display`) for product identity and editorial headers.
- **Interface:** `Geist` / `Inter` (`--font-sans`, `14px` base, `1.5` line-height).
- **Technical / Forensic Data:** `Geist Mono` / `JetBrains Mono` (`--font-mono`, `font-variant-numeric: tabular-nums`) for SHA-256 digests, UUIDs, ISO-8601 timestamps, Ed25519 signatures, and hexadecimal dumps.
- **Motion:** Purposeful `140ms–200ms` transitions respecting `@media (prefers-reduced-motion: reduce)`.
- **Security Hygiene:** Zero `dangerouslySetInnerHTML`, zero fabricated metrics, and full 64-character SHA-256 digests always accessible with one-click copy.
