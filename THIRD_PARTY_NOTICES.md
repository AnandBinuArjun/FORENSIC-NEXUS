# Third-Party Notices & Licence Boundaries

Original ForensicNexus code is proposed under the **Apache License 2.0**.

Core Python and TypeScript dependencies (FastAPI, Pydantic, SQLAlchemy, Cryptography, Next.js, React, PostgreSQL) are permissive Apache-2.0/MIT/BSD/PostgreSQL licences tracked in [docs/DEPENDENCY_LICENCE_MATRIX.md](docs/DEPENDENCY_LICENCE_MATRIX.md) and [docs/sbom.cdx.json](docs/sbom.cdx.json).

### Copyleft & Special-Licence Isolation Boundaries
- **MinIO (`AGPL-3.0`)**: Runs as a separate development service over HTTP S3 API; never linked into ForensicNexus source code.
- **TShark (`GPL-2.0-or-later`)**, **Sleuth Kit (`IPL-1.0`/`CPL-1.0`)**, **libewf (`LGPL-3.0`)**, **Volatility 3 (`VSL-1.0`)**: Executed strictly as separate isolated CLI subprocesses inside `services/worker/Dockerfile.forensics`; never statically or dynamically linked into Apache-2.0 core code.
