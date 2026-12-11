# GitHub Branch Protection & Repository Ruleset Guide (`main`)

**Status:** Recommended Configuration — **Awaiting Maintainer Application in GitHub Settings**  
**Target Branch:** `main`  
**Verified Required Status Checks (from CI Run `48836411759` & Docs QA Run `48834950791`):**

## 1. Recommended `main` Branch Ruleset Settings

Apply via **GitHub Repository Settings &rarr; Rules &rarr; Rulesets &rarr; New branch ruleset**:

| Control | Recommended Setting | Rationale |
| :--- | :--- | :--- |
| **Ruleset Name** | `protect-main` | Clear identifier for default branch governance |
| **Target Branch** | Default branch (`main`) | Protects canonical source of truth |
| **Restrict Deletions** | **Enabled** | Prevents accidental deletion of `main` |
| **Block Force Pushes** | **Enabled** | Preserves linear, auditable Git history |
| **Require a Pull Request Before Merging** | **Enabled** (0 required approving reviews while solo maintainer; increase to `1` once a second trusted reviewer joins) | Enforces PR template, CI status checks, and audit trail without deadlocking a single maintainer |
| **Require Code Owner Review** | **Enabled once >= 2 maintainers exist** (`.github/CODEOWNERS` is ready) | Guards auth, crypto, RLS, vault, worker, AI, and CI workflows |
| **Require Conversation Resolution Before Merging** | **Enabled** | Ensures all review comments are addressed |
| **Require Status Checks to Pass** | **Enabled** (Require branches to be up to date: optional) | Blocks merges when CI, RLS, Object Lock, sandbox, or docs checks fail |
| **Bypass List** | Repository Admin (`@AnandBinuArjun`) — **Pull Request only / Emergency** | Allows emergency security hotfixes without disabling the ruleset |

## 2. Verified Required Status Checks

Add these exact job check names (verified against GitHub Actions runs on `05b21ac`):
1. `backend-tests`
2. `web-build`
3. `object-lock-validation`
4. `forensics-sandbox-validation`
5. `e2e-playwright (chromium)`
6. `e2e-playwright (firefox)`
7. `e2e-playwright (webkit)`
8. `Validate Docs, Repo Health & MkDocs Build` (from `.github/workflows/documentation.yml`)

> **Note on Live Lab Validation:** `ForensicNexus Live Lab Validation` downloads Ollama (`qwen2.5:3b`) and runs live LLM inference. Keep it as an automated workflow check on `main`/PRs rather than a merge-blocking check if runner download latency causes transient timeouts, while strictly requiring it to pass prior to any release tag.

## 3. Emergency Hotfix Procedure
If a critical security vulnerability requires an immediate fix on `main`:
1. Open a PR from a private fork/branch or apply via admin bypass only if CI is unavailable.
2. Document the emergency reason and post-merge CI verification run ID in the commit message and `docs/audits/`.
3. Never weaken `FORCE RLS`, `shell=False`, or fail-closed production defaults during an emergency fix.
