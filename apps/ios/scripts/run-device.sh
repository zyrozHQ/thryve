#!/usr/bin/env bash
# Builds, installs, and launches the iOS app on a connected physical iPhone.
#
# This project's policy is real-device-only local development (see AGENTS.md's
# iOS gotchas) - this script NEVER falls back to the simulator. If no
# physical device is found/reachable, it fails loudly instead.
#
# Usage:
#   pnpm run ios:run                               # auto-detects the connected device
#   IOS_DEVICE_NAME="My iPhone" pnpm run ios:run    # target a specific device by name
set -euo pipefail

# Capture this script's own directory BEFORE cd'ing anywhere — ${BASH_SOURCE[0]}
# is whatever (possibly relative) path the caller invoked us with, so deriving
# paths from it again after a cd would resolve against the wrong directory.
SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"

# This script lives at ios/scripts/run-device.sh — one level up is ios/.
cd "$(cd "${SCRIPT_DIR}/.." && pwd)"

# Kept in sync with the Thryve-CLI scheme/config's PRODUCT_BUNDLE_IDENTIFIER
# in apps/ios/project.yml — this script always builds/launches that scheme,
# never Thryve-Dev or Thryve-Prod, so its own install never fights a
# manually-run Xcode debug build over the same bundle id/device trust.
BUNDLE_ID="com.dtskill.thryve.habbit2"
DERIVED_DATA="build"
DEVICE_NAME="${IOS_DEVICE_NAME:-}"

if [ -z "${DEVICE_NAME}" ]; then
  # `xctrace list devices` groups output under "== Devices ==" (connected/
  # active), "== Devices Offline ==", and "== Simulators ==". Only scan the
  # active section, so a device merely known-but-offline is never silently
  # picked; from there, take the first physical iOS/iPadOS entry - those
  # lines have TWO parenthetical groups ("<name> (<os version>) (<udid>)"),
  # which reliably excludes this Mac's own single-group entry.
  ACTIVE_DEVICES=$(xcrun xctrace list devices 2>&1 | awk '/^== Devices ==$/{flag=1; next} /^==/{flag=0} flag')
  DEVICE_LINE=$(echo "${ACTIVE_DEVICES}" | grep -E '^.+ \([0-9][^()]*\) \([0-9A-Fa-f-]+\)$' | head -1 || true)
  if [ -z "${DEVICE_LINE}" ]; then
    echo "error: no connected/active physical iOS device found." >&2
    echo "  Connect your iPhone via cable (or pair it for wireless debugging" >&2
    echo "  in Xcode > Window > Devices and Simulators), unlock it, and tap" >&2
    echo "  'Trust This Computer' if prompted." >&2
    echo "  This project never runs on the simulator - see AGENTS.md's iOS gotchas." >&2
    echo "  (Run 'xcrun xctrace list devices' to see what's currently detected.)" >&2
    exit 1
  fi
  DEVICE_NAME=$(echo "${DEVICE_LINE}" | sed -E 's/ \([0-9][^()]*\) \([0-9A-Fa-f-]+\)$//')
fi

echo "==> Target device: ${DEVICE_NAME}"

echo "==> Syncing .env"
bash "${SCRIPT_DIR}/sync-env.sh"

echo "==> Regenerating Xcode project (xcodegen)"
xcodegen generate

echo "==> Building for ${DEVICE_NAME}"
xcodebuild build \
  -project Thryve.xcodeproj \
  -scheme Thryve-CLI \
  -configuration Debug-CLI \
  -destination "platform=iOS,name=${DEVICE_NAME}" \
  -derivedDataPath "${DERIVED_DATA}" \
  -allowProvisioningUpdates

APP_PATH="${DERIVED_DATA}/Build/Products/Debug-CLI-iphoneos/Thryve.app"
if [ ! -d "${APP_PATH}" ]; then
  echo "error: build succeeded but ${APP_PATH} wasn't found." >&2
  exit 1
fi

DEVICE_ID=$(xcrun devicectl list devices 2>&1 | grep -F "${DEVICE_NAME}" \
  | grep -Eo '[0-9A-Fa-f]{8}-[0-9A-Fa-f]{4}-[0-9A-Fa-f]{4}-[0-9A-Fa-f]{4}-[0-9A-Fa-f]{12}' | head -1 || true)
if [ -z "${DEVICE_ID}" ]; then
  echo "error: '${DEVICE_NAME}' isn't visible to devicectl (is it unlocked and trusted?)." >&2
  echo "  Run 'xcrun devicectl list devices' to check its state." >&2
  exit 1
fi

echo "==> Installing on ${DEVICE_NAME}"
xcrun devicectl device install app --device "${DEVICE_ID}" "${APP_PATH}"

echo "==> Launching (attached — logs stream below; Ctrl+C stops the app)"
xcrun devicectl device process launch \
  --device "${DEVICE_ID}" \
  --terminate-existing \
  --console \
  "${BUNDLE_ID}"
