import manifestData from "@/content/releases-manifest.json";

export interface ReleaseAsset {
  name: string;
  size_bytes: number;
  content_type: string;
  download_url: string;
}

export interface PublishedRelease {
  tag_name: string;
  name: string;
  classification: string;
  prerelease: boolean;
  published_at: string;
  html_url: string;
  has_checksums: boolean;
  has_sigstore_signature: boolean;
  os_code_signed: boolean;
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
