# Windows 11 WSL2 Setup Guide

1. In an **Administrator PowerShell**, enable WSL2 with Ubuntu 24.04 LTS (requires reboot):
   ```powershell
   wsl --install -d Ubuntu-24.04
   ```
2. Ensure at least **40 GB free disk space** on the host drive before pulling Docker images, reference forensic datasets, or local Ollama models.
3. Inside Ubuntu 24.04, clone the repository into the Linux filesystem (`~/ForensicNexus`, not `/mnt/c`) for optimal Docker and PostgreSQL I/O, then follow [LINUX_LAB_SETUP.md](LINUX_LAB_SETUP.md).
