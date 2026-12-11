# ForensicNexus v0.1.0-alpha (Unsigned Alpha)

**Classification:** Pre-Release Alpha — *Not Production-Ready*  
**Licence:** Apache-2.0  
**Creator & Maintainer:** Anand Binu Arjun ([abarjun.online](https://abarjun.online) · `anandbinuarjun@zohomail.eu`)  
**Source Repository:** https://github.com/AnandBinuArjun/FORENSIC-NEXUS

---

## Release Overview
First public pre-release alpha of **ForensicNexus — NEXUS Evidence Intelligence Studio**, providing Windows 11 x64 unsigned alpha desktop installers (NSIS `.exe` and WiX `.msi`) with a hash-verified bundled Python FastAPI local workstation runtime, accompanied by SHA-256 checksums, a Sigstore Cosign signature bundle, and a GitHub SLSA Build Provenance attestation.

## Included Windows x64 Release Artefacts & SHA-256 Checksums

| File | SHA-256 |
| :--- | :--- |
| `ForensicNexus_0.1.0-1_x64-setup.exe` | `0d58046a54b4f5dd09d2fbb4b4c1bdf138fd713ad8a5c654b9cfd522837db4d1` |
| `ForensicNexus_0.1.0-1_x64_en-US.msi` | `6033aef17fc642b7a8f5dfd0722bf205089a453f88cb8cc50e21ef91a4c53981` |
| `backend-manifest.json` | `4a2625a9b7817c449930f1e32b956e12de56e341022c56d4dd5ce36e514930e2` |

Additional verification artefacts attached to this release:
- `SHA256SUMS-windows.txt`
- `SHA256SUMS-windows.txt.sigstore.json` (Sigstore Cosign OIDC bundle)
- `AnandBinuArjun-FORENSIC-NEXUS-attestation-80044805.sigstore.json` (GitHub Build Provenance attestation)

## Verification Instructions

```powershell
# 1. Verify SHA-256 digest (Windows PowerShell)
Get-FileHash .\ForensicNexus_0.1.0-1_x64-setup.exe -Algorithm SHA256
Get-FileHash .\ForensicNexus_0.1.0-1_x64_en-US.msi -Algorithm SHA256
Get-Content .\SHA256SUMS-windows.txt

# 2. Verify GitHub SLSA Build Provenance via GitHub CLI
gh attestation verify .\ForensicNexus_0.1.0-1_x64-setup.exe --repo AnandBinuArjun/FORENSIC-NEXUS
gh attestation verify .\ForensicNexus_0.1.0-1_x64_en-US.msi --repo AnandBinuArjun/FORENSIC-NEXUS
gh attestation verify .\SHA256SUMS-windows.txt --repo AnandBinuArjun/FORENSIC-NEXUS
```

## Supported Platforms
- **Windows 11 x64:** Unsigned alpha NSIS `.exe` and WiX `.msi` installers attached above.
- **Linux x64 & macOS:** Source-level and Docker Compose evaluation only (native `.deb`, `.AppImage`, and notarised `.dmg` packages are not yet published).

## Known Limitations
- **Unsigned OS Installers:** Windows Authenticode code-signing certificate is not yet configured; Windows SmartScreen warnings are expected. Sigstore Cosign and GitHub Attestations verify workflow provenance, not OS Authenticode identity.
- **Alpha Maturity:** Not Production-Ready. Independent third-party forensic, security, and accessibility review (`G-11`, `G-14`), Volatility 3 external reference memory validation (`G-09`), full 100-scenario live AI evaluation (`G-10`), and full-platform Linux staging DR (`G-15`, `G-16`) remain pending.
- **Local Workstation Profile:** Uses single-user local storage and does not provide multi-tenant PostgreSQL RLS or compliance-mode S3 Object Lock WORM guarantees.
