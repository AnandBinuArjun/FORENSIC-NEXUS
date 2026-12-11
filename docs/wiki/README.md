# ForensicNexus GitHub Wiki Automation

This directory holds the deterministic GitHub Wiki build output (`generated/`) and provenance manifest (`wiki-manifest.json`).

- **Generate Wiki pages:** `python scripts/documentation/generate_wiki.py`
- **Validate Wiki integrity:** `python scripts/documentation/validate_wiki.py`
- **Dry-run sync to GitHub Wiki:** `python scripts/documentation/sync_wiki.py`
- **Publish (after maintainer approval & GitHub Wiki initialisation):** `python scripts/documentation/sync_wiki.py --publish`
