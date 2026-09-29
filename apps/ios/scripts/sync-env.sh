#!/usr/bin/env bash
# Syncs apps/ios/.env into apps/ios/Config/Debug-Dev.xcconfig and
# Config/Debug-CLI.xcconfig — the files Xcode actually reads for the
# Thryve-Dev (manual Xcode run) and Thryve-CLI (`pnpm run ios:run`) schemes.
# `.env` is the single source of truth developers edit (mirroring the
# backend's `.env` convention); both xcconfigs are generated artifacts,
# gitignored, never hand-edited, and identical to each other — only the
# schemes' bundle ids differ, not their API_BASE_URL.
#
# Release-Prod.xcconfig itself is NOT touched here — it's checked into git
# (its API_BASE_URL is set there). Only its gitignored companion,
# Release-Prod.secrets.xcconfig, is written: the API_KEY from .env, so the
# one key in .env is used by every build without ever entering git.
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

    # "|| [ -n ... ]" keeps a last line that has no trailing newline —
    # plain `read` returns non-zero for it and would silently drop it.
    while IFS='=' read -r key value || [ -n "${key}" ]; do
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

# Release builds get the same API_KEY (and nothing else from .env).
api_key=$(grep -E '^API_KEY=' "${ENV_FILE}" | tail -1 | cut -d= -f2- || true)
{
  echo "// GENERATED from apps/ios/.env's API_KEY by scripts/sync-env.sh — do not hand-edit."
  echo "// Gitignored: holds the backend's API key for Release-Prod builds."
  echo "API_KEY = ${api_key}"
} > Config/Release-Prod.secrets.xcconfig

echo "==> Synced .env -> Config/Debug-Dev.xcconfig, Config/Debug-CLI.xcconfig, Config/Release-Prod.secrets.xcconfig (API_KEY)"
