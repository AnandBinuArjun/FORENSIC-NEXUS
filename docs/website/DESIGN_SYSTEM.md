# NEXUS — Evidence Editorial Design System (`apps/website`)

- **Product:** ForensicNexus (`https://forensicnexus.abarjun.online`)
- **Design System Name:** NEXUS — Evidence Editorial
- **Scope:** Public product website (`apps/website/`). The authenticated investigation application (`apps/web/`) retains its dark NEXUS Evidence Intelligence Studio workstation theme.

## 1. Colour System & Contrast Posture

| Token | Value | Role | Contrast Notes |
| :--- | :--- | :--- | :--- |
| `--bg-canvas` | `#FAFAF7` | Primary Warm Canvas | Editorial light background |
| `--bg-surface` | `#FFFFFF` | Pure White Surface | Elevated panels, header mega-menus, tables |
| `--bg-sage` | `#E8F3ED` | Soft Sage Surface | Evidence Management & final CTA sections |
| `--bg-dark` | `#090B10` | Carbon Black | NEXUS Copilot section, code blocks, screenshot frames, footer |
| `--text-primary` | `#14251F` | Forest Ink | Primary body & headings (>14:1 on `#FAFAF7`) |
| `--text-secondary` | `#43534D` | Deep Slate | Secondary prose (>7.5:1 on `#FAFAF7` & `#E8F3ED`) |
| `--text-muted` | `#52615B` | Slate Text | Eyebrows, captions, metadata (>5.9:1 AA on `#FAFAF7`) |
| `--brand` | `#087F65` | Nexus Emerald | Primary buttons & links (>4.8:1 AA on `#FFFFFF`) |
| `--evidence-mint` | `#76E6CF` | Evidence Mint | High-contrast accent on `#090B10` dark surfaces (>13:1) |
| `--border` | `#E0E5E2` | Structural Border | 1px section & table rules |

## 2. Typography
- **Display:** `Manrope` (600, 700, 800) self-hosted via `next/font/google`.
- **Interface & Body:** `Geist Sans` self-hosted via `next/font/google`.
- **Technical / Hashes / CLI:** `Geist Mono` self-hosted via `next/font/google`.
- **Fluid Scale:** Hero `clamp(2.35rem, 5.4vw, 4.75rem)`, Section `clamp(1.75rem, 3.2vw, 2.75rem)`, Body `16–18px`.

## 3. Component Library (`apps/website/components/`)
- `SiteHeader.tsx` — AnnouncementBar, sticky editorial header, accessible click/Escape/outside-click MegaMenus (`Product`, `Solutions`, `Resources`), and `MobileNavigation` drawer.
- `ProductShowcase.tsx` — Accessible ARIA `tablist`/`tab`/`tabpanel` with keyboard Left/Right navigation and genuine dark NEXUS Studio screenshots.
- `UseCaseTabs.tsx` — 6-role DFIR interactive Solutions selector with honest limitations.
- `ChecksumCopy.tsx` — Copyable SHA-256 & CLI verification command blocks.
- `EditorialPrimitives.tsx` — `Breadcrumbs`, `WorkflowDiagram`, `FinalCTA`.
- `SiteFooter.tsx` — 5-column dark footer (Product, Resources, Developers, Trust, Project).
- `JsonLd.tsx` — Safe JSON-LD structured data (`WebSite`, `SoftwareApplication`, `SoftwareSourceCode`, `Person`, `BreadcrumbList`, `FAQPage`).

## 4. Accessibility & Motion
- Targets **WCAG 2.2 AA** (automated checks + contrast-checked tokens + skip-to-content link + visible focus rings + 44px minimum interactive touch targets + `prefers-reduced-motion` support). Independent manual screen-reader assessment remains tracked under Gate `G-14`.
