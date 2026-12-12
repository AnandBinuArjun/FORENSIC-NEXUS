"use client";

import { useRef, useState } from "react";
import { getReleasesManifest } from "@/lib/releases";

// Web Crypto subtle.digest() is one-shot (no incremental API), so the whole file must be in memory.
// The bound below keeps that safe; larger files must use PowerShell Get-FileHash / sha256sum.
const MAX_BROWSER_HASH_BYTES = 100 * 1024 * 1024;

type Status = "idle" | "hashing" | "match" | "mismatch" | "error";

export function ChecksumVerifier() {
  const manifest = getReleasesManifest();
  const approvedAssets = (manifest.releases[0]?.assets ?? []).filter((a) => a.sha256 && a.artifact_type === "installer");

  const [selectedName, setSelectedName] = useState<string>(approvedAssets[0]?.name ?? "");
  const [status, setStatus] = useState<Status>("idle");
  const [computedHash, setComputedHash] = useState("");
  const [message, setMessage] = useState("Select a downloaded installer to compute its SHA-256 locally in your browser.");
  const runId = useRef(0);
  const inputRef = useRef<HTMLInputElement>(null);

  const expectedAsset = approvedAssets.find((a) => a.name === selectedName);

  function reset(msg?: string) {
    runId.current += 1; // invalidate any in-flight hash
    setStatus("idle");
    setComputedHash("");
    if (inputRef.current) inputRef.current.value = "";
    setMessage(msg ?? "Select a downloaded installer to compute its SHA-256 locally in your browser.");
  }

  async function handleFileChange(event: React.ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    const myRun = ++runId.current;
    if (!file) {
      reset();
      return;
    }
    if (!expectedAsset?.sha256) {
      setStatus("error");
      setMessage("No approved release digest is available to compare against. Use the PowerShell or sha256sum instructions above.");
      return;
    }
    if (file.size > MAX_BROWSER_HASH_BYTES) {
      setStatus("error");
      setComputedHash("");
      setMessage("File exceeds the 100 MiB in-browser limit. Use PowerShell Get-FileHash or sha256sum instead.");
      return;
    }
    if (typeof expectedAsset.size_bytes === "number" && expectedAsset.size_bytes > 0 && file.size !== expectedAsset.size_bytes) {
      setStatus("mismatch");
      setComputedHash("");
      setMessage(`Size mismatch: selected file is ${file.size.toLocaleString()} bytes but ${expectedAsset.name} is ${expectedAsset.size_bytes.toLocaleString()} bytes. Check you selected the right asset. Do NOT run this file until verified.`);
      return;
    }
    if (!globalThis.crypto?.subtle) {
      setStatus("error");
      setMessage("Web Crypto is unavailable (requires a secure HTTPS context). Use PowerShell Get-FileHash or sha256sum.");
      return;
    }

    const snapshot = { size: file.size, modified: file.lastModified };
    setStatus("hashing");
    setComputedHash("");
    setMessage(`Computing SHA-256 locally for ${file.name} (${file.size.toLocaleString()} bytes)…`);
    try {
      const buf = await file.arrayBuffer();
      const digest = await globalThis.crypto.subtle.digest("SHA-256", buf);
      if (myRun !== runId.current) return; // superseded or cancelled
      if (file.size !== snapshot.size || file.lastModified !== snapshot.modified) {
        setStatus("error");
        setMessage("The file changed while it was being read. Re-select the file and try again.");
        return;
      }
      const hex = Array.from(new Uint8Array(digest)).map((b) => b.toString(16).padStart(2, "0")).join("");
      setComputedHash(hex);
      if (hex === expectedAsset.sha256.toLowerCase()) {
        setStatus("match");
        setMessage(`SHA-256 MATCH for ${expectedAsset.name}. This confirms byte integrity against the approved manifest only; it does not verify the publisher (see Sigstore, SLSA and Authenticode notes).`);
      } else {
        setStatus("mismatch");
        setMessage(`SHA-256 MISMATCH for ${expectedAsset.name}. Do NOT run this file. Re-download it from the official GitHub release.`);
      }
    } catch (err) {
      if (myRun !== runId.current) return;
      setStatus("error");
      setMessage(`Local hashing failed: ${String(err)}`);
    }
  }

  if (approvedAssets.length === 0) {
    return (
      <div className="callout callout-warn" style={{ marginTop: "2rem" }}>
        No approved installer digests are published in the release manifest, so the local verifier is unavailable.
        Use the PowerShell or sha256sum instructions with the official release checksum file.
      </div>
    );
  }

  const tone = status === "match" ? "success" : status === "mismatch" || status === "error" ? "error" : "info";

  return (
    <div className="editorial-box" style={{ marginTop: "2rem" }}>
      <p className="eyebrow" style={{ marginBottom: "0.35rem" }}>Optional local utility · no network upload</p>
      <h2 style={{ margin: "0 0 0.5rem 0", fontSize: "1.35rem" }}>In-Browser SHA-256 Checksum Verifier</h2>
      <p style={{ color: "var(--text-secondary)", fontSize: "0.92rem", margin: "0 0 1rem 0" }}>
        Your file is read locally in browser memory (up to 100 MiB) and never uploaded. A matching checksum is{" "}
        <strong>not</strong> a substitute for Sigstore Cosign, SLSA provenance or Windows Authenticode publisher
        verification, and you should never bypass operating-system warnings.
      </p>

      <div style={{ display: "grid", gap: "0.9rem", maxWidth: 560 }}>
        <div>
          <label htmlFor="expected-asset-select" style={{ display: "block", fontSize: "0.84rem", fontWeight: 600, marginBottom: "0.35rem" }}>
            1. Approved release artefact
          </label>
          <select
            id="expected-asset-select"
            value={selectedName}
            onChange={(e) => {
              setSelectedName(e.target.value);
              reset();
            }}
            style={{ width: "100%", padding: "0.55rem 0.75rem", borderRadius: 8, border: "1px solid var(--border-strong)", background: "#fff", color: "var(--text-primary)", fontSize: "0.9rem" }}
          >
            {approvedAssets.map((a) => (
              <option key={a.name} value={a.name}>{a.name}</option>
            ))}
          </select>
        </div>
        <div>
          <label htmlFor="local-checksum-file" style={{ display: "block", fontSize: "0.84rem", fontWeight: 600, marginBottom: "0.35rem" }}>
            2. Downloaded file
          </label>
          <input ref={inputRef} id="local-checksum-file" type="file" onChange={(e) => void handleFileChange(e)} style={{ fontSize: "0.9rem" }} />
          {status === "hashing" && (
            <button type="button" className="btn btn-secondary" style={{ marginLeft: "0.75rem", minHeight: 34, padding: "0.3rem 0.7rem" }} onClick={() => reset("Hashing cancelled.")}>
              Cancel
            </button>
          )}
        </div>
      </div>

      <div
        role="status"
        aria-live="polite"
        style={{
          marginTop: "1.1rem",
          padding: "0.9rem 1rem",
          borderRadius: 8,
          border: "1px solid var(--border)",
          background: tone === "success" ? "var(--status-success-bg)" : tone === "error" ? "var(--status-error-bg)" : "var(--background-secondary)",
          color: tone === "success" ? "var(--status-success-text)" : tone === "error" ? "var(--status-error-text)" : "var(--text-secondary)",
          fontSize: "0.88rem",
        }}
      >
        <strong>{status === "match" ? "✓ " : status === "mismatch" || status === "error" ? "✕ " : ""}{message}</strong>
        {computedHash && (
          <div className="mono" style={{ marginTop: "0.45rem", fontSize: "0.78rem", wordBreak: "break-all" }}>
            Computed: {computedHash}
            <br />
            Expected: {expectedAsset?.sha256}
          </div>
        )}
      </div>
    </div>
  );
}
