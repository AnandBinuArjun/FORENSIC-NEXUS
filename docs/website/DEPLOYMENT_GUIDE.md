# ForensicNexus Official Website — Deployment Guide

**Target Domain:** `https://forensicnexus.abarjun.online`  
**Source Directory:** `apps/website/`  
**Framework:** Next.js 16.5.1 (App Router · 75 Static/SSG Routes · `images.unoptimized: true`)  
**Security Headers:** Defined in `apps/website/next.config.ts` (`CSP frame-ancestors 'none'`, `HSTS`, `X-Frame-Options: DENY`, `X-Content-Type-Options: nosniff`, `Referrer-Policy: no-referrer`, `Permissions-Policy`)

---

## Option A — Vercel (Recommended for Next.js Headers & Automatic HTTPS)

1. Import `AnandBinuArjun/FORENSIC-NEXUS` in Vercel.
2. Configure **Project Settings**:
   - **Root Directory:** `apps/website`
   - **Framework Preset:** Next.js
   - **Install Command:** `npm ci`
   - **Build Command:** `npm run typecheck && npm run build`
   - **Node.js Version:** `22.x`
3. Add Custom Domain: `forensicnexus.abarjun.online` and configure the DNS `CNAME` record at your DNS registrar (`abarjun.online`) pointing to `cname.vercel-dns.com`.
4. Verify TLS certificate provisioning and automatic HTTP → HTTPS redirection.

---

## Option B — Cloudflare Pages

1. Connect `AnandBinuArjun/FORENSIC-NEXUS` in Cloudflare Pages.
2. Configure **Build Settings**:
   - **Root directory:** `apps/website`
   - **Build command:** `npm ci && npm run build`
   - **Node version:** `NODE_VERSION=22`
3. Bind custom domain `forensicnexus.abarjun.online` via Cloudflare DNS and enforce **Full (Strict)** SSL/TLS.
4. Mirror the security headers from `apps/website/next.config.ts` in Cloudflare Transform Rules if serving purely static output.

---

## Post-Deployment Verification Checklist

Run after DNS propagation to verify live security posture and routes:

```powershell
# 1. Verify HTTPS + security headers
curl.exe -fsSI https://forensicnexus.abarjun.online/

# 2. Verify core routes return HTTP 200
foreach ($path in "/", "/download", "/download/verify", "/demo", "/docs", "/docs/api", "/trust", "/compare", "/contribute", "/changelog", "/sitemap.xml", "/robots.txt", "/llms.txt") {
  $code = curl.exe -s -o NUL -w "%{http_code}" "https://forensicnexus.abarjun.online$path"
  Write-Host "$code $path"
}
```
