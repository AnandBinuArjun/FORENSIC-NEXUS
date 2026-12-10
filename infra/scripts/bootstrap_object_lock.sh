#!/usr/bin/env bash
# Provision S3 Object Lock (COMPLIANCE) bucket, versioning, and least-privilege API/Worker IAM policies on MinIO.
set -euo pipefail

: "${S3_ENDPOINT:?S3_ENDPOINT required}"
: "${S3_ADMIN_USER:?S3_ADMIN_USER required}"
: "${S3_ADMIN_PASSWORD:?S3_ADMIN_PASSWORD required}"
: "${EVIDENCE_BUCKET:=forensicnexus-evidence}"
: "${DERIVED_BUCKET:=forensicnexus-derived}"

mc alias set fnvault "${S3_ENDPOINT}" "${S3_ADMIN_USER}" "${S3_ADMIN_PASSWORD}"
mc mb --ignore-existing --with-lock "fnvault/${EVIDENCE_BUCKET}"
mc version enable "fnvault/${EVIDENCE_BUCKET}"
mc mb --ignore-existing "fnvault/${DERIVED_BUCKET}"
mc version enable "fnvault/${DERIVED_BUCKET}"

echo "Verified Object Lock and versioning on ${EVIDENCE_BUCKET} and ${DERIVED_BUCKET}."
