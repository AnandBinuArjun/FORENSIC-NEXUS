import manifestData from "@/content/releases-manifest.json";

export type ArtifactType =
  | "installer"
  | "checksum"
  | "signature"
  | "provenance"
  | "manifest"
  | "sbom"
  | "other";

export interface ReleaseAsset {
  name: string;
  platform: string;
  architecture: string;
  artifact_type: ArtifactType;
  size_bytes: number;
  sha256: string | null;
  download_url: string;
  os_code_signing_status: string;
  sigstore_verification_status: string;
  provenance_verification_status: string;
}

export interface PublishedRelease {
  release_id: number;
  release_tag: string;
  name: string;
  application_version: string;
  source_commit: string;
  release_channel: string;
  prerelease: boolean;
  published_at: string;
  verified_at: string;
  html_url: string;
  verification_status: string;
  approval_status: string;
  trust_states?: {
    github_release_published: boolean;
    maintainer_approved: boolean;
    sha256_integrity_verified: boolean;
    sigstore_signature_verified: boolean;
    provenance_verified: boolean;
    os_code_signed: boolean;
    clean_machine_tested: boolean;
    production_ready: boolean;
  };
  supported_platforms: string[];
  signing_identity: string | null;
  oidc_issuer: string | null;
  provenance_status: string;
  revocation_status: string;
  known_limitations: string[];
  assets: ReleaseAsset[];
}

export interface ReleasesManifest {
  schema_version: string;
  repository: string;
  synced_at_utc: string;
  published_release_count: number;
  latest_release: string | null;
  distribution_status: "PUBLISHED" | "NO_PUBLISHED_RELEASES" | string;
  status_note: string;
  releases: PublishedRelease[];
}

export function getReleasesManifest(): ReleasesManifest {
  return manifestData as ReleasesManifest;
}

export function getLatestRelease(): PublishedRelease | null {
  const manifest = getReleasesManifest();
  return manifest.releases.length > 0 ? manifest.releases[0] : null;
}

export function formatBytes(bytes: number): string {
  if (bytes <= 0) return "0 B";
  const units = ["B", "KB", "MB", "GB"];
  let value = bytes;
  let unit = 0;
  while (value >= 1024 && unit < units.length - 1) {
    value /= 1024;
    unit += 1;
  }
  return `${value.toFixed(unit === 0 ? 0 : 1)} ${units[unit]}`;
}
