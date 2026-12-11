# ForensicNexus Official Public Website (`apps/website`)

Public product website, download centre, technical SEO/GEO/AEO platform, and trust portal for **ForensicNexus — NEXUS Evidence Intelligence Studio** (`https://forensicnexus.abarjun.online`).

## Separation of Concerns
- `apps/website/` — Public static/App Router product website (zero authentication state, zero evidence data).
- `apps/web/` — Authenticated NEXUS investigation web application.
- `apps/desktop/` — Tauri 2 + Rust native desktop application.

## Local Development & Verification

```bash
# 1. Synchronise published GitHub Releases (excludes drafts & temporary CI artefacts)
python ../../scripts/website/sync_releases.py
python ../../scripts/website/validate_release_manifest.py

# 2. Install locked dependencies, audit, typecheck & build
npm ci
npm audit --audit-level=high
npm run typecheck
npm run build
```

## Security & Integrity Guarantees
- Strict HTTP headers in `next.config.ts`: CSP (`default-src 'self'`), HSTS, `X-Frame-Options: DENY`, `X-Content-Type-Options: nosniff`, `Referrer-Policy: no-referrer`, `poweredByHeader: false`.
- Zero tracking cookies and zero third-party ad/analytics scripts.
- All download links are validated against allowlisted HTTPS GitHub Releases hosts by `scripts/website/validate_release_manifest.py`.
- All screenshots under `public/screenshots/` are copied from verified repository captures in `docs/assets/screenshots/`.
