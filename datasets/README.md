# Reference Forensic Datasets (Task 9)

**Policy:** Never commit large disk/memory images, confidential data, or live malware to this public repository. Reference datasets are downloaded externally to `.evidence/` (git-ignored) and verified against `datasets/dataset_manifest.json` using `python tools/verify_dataset_hashes.py`.

## Usage
```bash
python tools/verify_dataset_hashes.py --manifest datasets/dataset_manifest.json --dir .evidence/datasets
```
