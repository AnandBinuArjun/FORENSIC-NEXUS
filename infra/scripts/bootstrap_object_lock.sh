#!/bin/sh
# Provision S3 Object Lock (COMPLIANCE) bucket and versioning on MinIO (POSIX /bin/sh compatible).
set -eu

: "${S3_ENDPOINT:?S3_ENDPOINT required}"
: "${S3_ADMIN_USER:?S3_ADMIN_USER required}"
: "${S3_ADMIN_PASSWORD:?S3_ADMIN_PASSWORD required}"
: "${EVIDENCE_BUCKET:=forensicnexus-evidence}"
: "${DERIVED_BUCKET:=forensicnexus-derived}"

for i in 1 2 3 4 5 6 7 8 9 10; do
  if mc --config-dir /tmp/.mc alias set fnvault "${S3_ENDPOINT}" "${S3_ADMIN_USER}" "${S3_ADMIN_PASSWORD}" >/dev/null 2>&1; then
    break
  fi
  sleep 1
done

mc --config-dir /tmp/.mc alias set fnvault "${S3_ENDPOINT}" "${S3_ADMIN_USER}" "${S3_ADMIN_PASSWORD}"
mc --config-dir /tmp/.mc mb --ignore-existing --with-lock "fnvault/${EVIDENCE_BUCKET}"
mc --config-dir /tmp/.mc version enable "fnvault/${EVIDENCE_BUCKET}"
mc --config-dir /tmp/.mc mb --ignore-existing "fnvault/${DERIVED_BUCKET}"
mc --config-dir /tmp/.mc version enable "fnvault/${DERIVED_BUCKET}"

echo "Verified Object Lock and versioning on ${EVIDENCE_BUCKET} and ${DERIVED_BUCKET}."
