# ForensicNexus — Accessibility &amp; Usability Compliance (WCAG 2.2 AA Target)

**Creator &amp; Lead Developer:** Anand Binu Arjun ([abarjun.online](https://abarjun.online))

## Implemented Controls (`apps/web`)
- **Theme &amp; Contrast Modes:** Built-in `Obsidian Dark`, `Light`, and `High-Contrast` (`#000000` / `#FFFFFF` / `#2DD4BF`) modes persisted in `localStorage` and switchable from the top Command Bar or `Ctrl+K` Command Palette.
- **Keyboard Navigation:** Skip-to-main-content link, visible `2px solid var(--evidence)` `:focus-visible` outlines, `Ctrl+K` / `Cmd+K` global Command Palette, `Escape` modal dismissal, and native `<button>` / `<a>` controls throughout.
- **Reduced Motion:** Global `@media (prefers-reduced-motion: reduce)` rule disables transitions and animations.
- **Non-Colour Status Indicators:** Every status pill (`verified`, `open`, `approved`, `CHAIN &amp; SIGS VALID`, `Explicit TZ`, `Blocked`, `CLOUD AI DISABLED`) pairs colour with explicit text labels.
- **Accessible Graph Alternative:** The SVG Entity Intelligence Graph (`EntityGraphCanvas.tsx`) is always accompanied by a full semantic HTML provenance table (`<table>`, `<thead>`, `<th>`).
- **Untrusted Evidence Safety:** Zero `dangerouslySetInnerHTML` anywhere in `apps/web/src` (enforced statically by `tools/verify_readiness.py`).
