# Project Governance

ForensicNexus operates as an open-source DFIR engineering project governed by transparent technical review and mandatory security/integrity release gates:
- **Maintainers** review pull requests, enforce [AGENTS.md](AGENTS.md) and [SECURITY.md](SECURITY.md), and approve releases.
- **Independent Reviewers** are required to approve changes to custody cryptography, PostgreSQL RLS, authorisation, disposition, AI egress controls, and promotions in [docs/METHOD_REGISTER.md](docs/METHOD_REGISTER.md).
- **Licence Decision:** Original ForensicNexus code is proposed under **Apache-2.0** pending formal maintainer approval to commit the root `LICENSE` file.
