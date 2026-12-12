"use client";

import { useState } from "react";
import { getReleasesManifest } from "@/lib/releases";

const MAX_BROWSER_HASH_BYTES = 100 * 1024 * 1024; // 100 MiB safety bound

export function ChecksumVerifier() {
  const manifest = getReleasesManifest();
  const approvedAssets = (manifest.releases[0]?.assets ?? []).filter((a) => a.sha256);

  const [selectedName, setSelectedName] = useState<string>(approvedAssets[0]?.name ?? "");
  const [status, setStatus] = useState<"idle" | "hashing" | "match" | "mismatch" | "error">("idle");
  const [computedHash, setComputedHash] = useState<string>("");
  const [message, setMessage] = useState<string>("Select a downloaded installer file to compute its SHA-256 locally in your browser.");

  const expectedAsset = approvedAssets.find((a) => a.name === selectedName);

  async function handleFileChange(event: React.ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    if (!file) return;
    if (file.size > MAX_BROWSER_HASH_BYTES) {
      setStatus("error");
      setComputedHash("");
      setMessage("File exceeds the 100 MiB in-browser verification limit. Use PowerShell Get-FileHash or sha256sum instead.");
      return;
    }
    if (!globalThis.crypto?.subtle) {
      setStatus("error");
      setComputedHash("");
      setMessage("Web Crypto API is unavailable in this browser context. Use PowerShell Get-FileHash or sha256sum.");
      return;
    }
    setStatus("hashing");
    setMessage(`Computing SHA-256 locally for ${file.name} (${file.size.toLocaleString()} bytes)...`);
    try {
      const buf = await file.arrayBuffer();
      const digestBuf = await globalThis.crypto.subtle.digest("SHA-256", buf);
      const hex = Array.from(new Uint8Array(digestBuf))
        .map((b) => b.toString(16).padStart(2, "0"))
        .join("");
      setComputedHash(hex);
      if (expectedAsset?.sha256 && hex.toLowerCase() === expectedAsset.sha256.toLowerCase()) {
        setStatus("match");
        setMessage(`SHA-256 MATCH for ${expectedAsset.name}. File bytes match the approved release manifest digest.`);
      } else {
        setStatus("mismatch");
        setMessage(`SHA-256 MISMATCH! Computed hash does not match expected digest for ${expectedAsset?.name ?? "selected asset"}. Do NOT run this file.`);
      }
    } catch (err) {
      setStatus("error");
      setMessage(`Local hashing failed: ${String(err)}`);
    }
  }

  return (
    <div className="editorial-box" style={{ marginTop: "2rem" }}>
      <p className="eyebrow" style={{ marginBottom: "0.35rem" }}>Optional Local Utility · Zero Network Upload</p>
      <h2 style={{ margin: "0 0 0.5rem 0", fontSize: "1.35rem" }}>In-Browser SHA-256 Checksum Verifier</h2>
      <p style={{ color: "var(--text-secondary)", fontSize: "0.92rem", margin: "0 0 1rem 0" }}>
        Your file stays 100% local in your browser memory (up to 100 MiB) and is never uploaded to any server.
        Checksum matching verifies byte integrity against the committed manifest only — it does{" "}
        <strong>not</strong> replace Sigstore Cosign, SLSA provenance, or OS Authenticode publisher verification.
      </p>

      <div style={{ display: "grid", gap: "0.9rem", maxWidth: "560px" }}>
        <div>
          <label htmlFor="expected-asset-select" style={{ display: "block", fontSize: "0.84rem", fontWeight: 600, marginBottom: "0.35rem" }}>
            1. Select Approved Release Artefact
          </label>
          <select
            id="expected-asset-select"
            value={selectedName}
            onChange={(e) => {
              setSelectedName(e.target.value);
              setStatus("idle");
              setComputedHash("");
            }}
            style={{
              width: "100%",
              padding: "0.55rem 0.75rem",
              borderRadius: "8px",
              border: "1px solid var(--border-strong)",
              background: "#ffffff",
              color: "var(--text-primary)",
              fontSize: "0.9rem",
            }}
          >
            {approvedAssets.map((a) => (
              <option key={a.name} value={a.name}>
                {a.name}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label htmlFor="local-checksum-file" style={{ display: "block", fontSize: "0.84rem", fontWeight: 600, marginBottom: "0.35rem" }}>
            2. Choose Local Downloaded File
          </label>
          <input
            id="local-checksum-file"
            type="file"
            onChange={(e) => void handleFileChange(e)}
            style={{ fontSize: "0.9rem" }}
          />
        </div>
      </div>

      <div
        aria-live="polite"
        style={{
          marginTop: "1.1rem",
          padding: "0.9rem 1rem",
          borderRadius: "8px",
          border: "1px solid var(--border)",
          background:
            status === "match"
              ? "var(--status-success-bg)"
              : status === "mismatch" || status === "error"
                ? "var(--status-error-bg)"
                : "var(--background-secondary)",
          color:
            status === "match"
              ? "var(--status-success-text)"
              : status === "mismatch" || status === "error"
                ? "var(--status-error-text)"
                : "var(--text-secondary)",
          fontSize: "0.88rem",
        }}
      >
        <div><strong>{message}</strong></div>
        {computedHash && (
          <div className="mono" style={{ marginTop: "0.45rem", fontSize: "0.78rem", wordBreak: "break-all" }}>
            Computed: {computedHash}
            <br />
            Expected: {expectedAsset?.sha256 ?? "N/A"}
          </div>
        )}
      </div>
    </div>
  );
}
