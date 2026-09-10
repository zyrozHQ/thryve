#!/usr/bin/env bash
# Syncs apps/ios/.env into apps/ios/Config/Debug.xcconfig — the file Xcode
# actually reads. `.env` is the source of truth developers edit (mirroring
# the backend's `.env` convention); Debug.xcconfig is a generated artifact,
# gitignored, never hand-edited.
#
# Run automatically by run-device.sh and `pnpm run ios:generate`. If you're
# opening Xcode directly instead of using either of those, run
# `pnpm run ios:generate` once after editing .env — xcconfig values are read
# by Xcode/xcodebuild before any build-phase script could re-sync them
# within that same build, so this can't be done fully automatically from
# inside a single Xcode invocation.
set -euo pipefail

cd "$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"

ENV_FILE=".env"
if [ ! -f "${ENV_FILE}" ]; then
  echo "warning: apps/ios/.env not found — copying .env.example as a starting point." >&2
  cp .env.example "${ENV_FILE}"
fi

mkdir -p Config
{
  echo "// GENERATED from apps/ios/.env by scripts/sync-env.sh — do not hand-edit."
  echo "// Edit .env instead, then re-run \`pnpm run ios:generate\` (or ios:run)."
  echo

  while IFS='=' read -r key value; do
    [ -z "${key}" ] && continue
    case "${key}" in
      \#*) continue ;;
    esac
    # xcconfig treats an unescaped "//" as a comment — escape it as "/$()/"
    # (dotenv files have no such rule, so this stays a plain URL in .env).
    escaped_value=$(printf '%s' "${value}" | sed 's#//#/$()/#g')
    echo "${key} = ${escaped_value}"
  done < "${ENV_FILE}"
} > Config/Debug.xcconfig

echo "==> Synced .env -> Config/Debug.xcconfig"
