# ForensicNexus Website Deployment & Domain Operations Guide

- **Proposed Production URL:** `https://forensicnexus.abarjun.online`
- **Application Directory:** `apps/website/`
- **Maintainer:** Anand Binu Arjun (`anandbinuarjun@zohomail.eu`)

## 1. Release Manifest Synchronisation
Before every production website deployment, synchronise and validate published GitHub Releases:

```bash
python scripts/website/sync_releases.py
python scripts/website/validate_release_manifest.py
```

The validator fails closed if any entry references a draft release, a non-HTTPS URL, a non-allowlisted host, or a temporary GitHub Actions CI artefact (`/actions/runs/`, `/actions/artifacts/`).

## 2. Hosting & DNS Configuration (Requires Maintainer Action)
No DNS records or external hosting deployments are modified automatically by CI. To deploy `apps/website/` to `https://forensicnexus.abarjun.online`:

1. Point the `forensicnexus` CNAME/A record under `abarjun.online` to your chosen HTTPS hosting provider (Vercel, Cloudflare Pages, or self-hosted Next.js behind Nginx/Caddy).
2. Set the project root directory to `apps/website`.
3. Configure build command: `npm ci && npm run build`.
4. Verify TLS 1.2+/1.3 enforcement and confirm HTTP response headers match `apps/website/next.config.ts` (`Content-Security-Policy`, `Strict-Transport-Security`, `X-Frame-Options: DENY`, `X-Content-Type-Options: nosniff`, `Referrer-Policy: no-referrer`).
5. After launch, verify `https://forensicnexus.abarjun.online/robots.txt`, `/sitemap.xml`, `/llms.txt`, and `/download`.
