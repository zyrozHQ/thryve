#!/usr/bin/env bash
# Syncs apps/ios/.env into apps/ios/Config/Debug-Dev.xcconfig and
# Config/Debug-CLI.xcconfig — the files Xcode actually reads for the
# Thryve-Dev (manual Xcode run) and Thryve-CLI (`pnpm run ios:run`) schemes.
# `.env` is the single source of truth developers edit (mirroring the
# backend's `.env` convention); both xcconfigs are generated artifacts,
# gitignored, never hand-edited, and identical to each other — only the
# schemes' bundle ids differ, not their API_BASE_URL.
#
# Release-Prod.xcconfig is NOT touched here — it's checked into git with its
# own placeholder value until a real production backend exists (see
# README's Tech Stack).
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

render_xcconfig() {
  local out_file="$1"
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
  } > "${out_file}"
}

render_xcconfig Config/Debug-Dev.xcconfig
render_xcconfig Config/Debug-CLI.xcconfig

echo "==> Synced .env -> Config/Debug-Dev.xcconfig, Config/Debug-CLI.xcconfig"
