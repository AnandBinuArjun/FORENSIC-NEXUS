# Maintainers & Governance Authority

## Creator, Lead Developer & Maintainer

- **Name:** Anand Binu Arjun
- **GitHub:** [@AnandBinuArjun](https://github.com/AnandBinuArjun)
- **Website:** [https://abarjun.online](https://abarjun.online)
- **Security & Maintainer Contact:** [anandbinuarjun@zohomail.eu](mailto:anandbinuarjun@zohomail.eu)

## Maintainer Responsibilities

1. **Architectural & Forensic Integrity:** Enforce evidence-first design principles (`AGENTS.md`), zero `shell=True` execution, read-only original evidence handling, and honest maturity labelling across code and documentation.
2. **Security-Sensitive Review Authority:** Review and approve any changes touching authentication/OIDC, PostgreSQL `FORCE ROW LEVEL SECURITY`, custody cryptography, evidence retention/disposition, worker sandbox boundaries, CI/CD workflows, or AI egress policies.
3. **Security Escalation:** Receive, triage, and coordinate responsible disclosure of private vulnerability reports per [SECURITY.md](SECURITY.md).
4. **Release Authority:** Verify release acceptance gates ([docs/RELEASE_ACCEPTANCE_CRITERIA.md](docs/RELEASE_ACCEPTANCE_CRITERIA.md)), approve version tags and GitHub Releases, and maintain accurate release limitations.

> **Independent Review Note:** ForensicNexus is currently maintained by a single lead developer (`v0.1.0-alpha`). Independent external human reviews (Application Security, DFIR Practitioner, Data Protection Officer, and UAT) are tracked explicitly under Gate `G-11` ([docs/audits/INDEPENDENT_REVIEW_PACK.md](docs/audits/INDEPENDENT_REVIEW_PACK.md)) and have not yet been completed.
