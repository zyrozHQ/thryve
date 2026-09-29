#!/usr/bin/env bash
# Builds the production app (Thryve-Prod / Release-Prod → https://thryve.zyrozhq.com)
# and ships it to Firebase App Distribution — internal use only, installed
# on devices registered to the Apple team (Ad Hoc).
#
#   pnpm run ios:distribute                 # archive, export, upload
#   pnpm run ios:distribute -- --skip-upload  # archive + export only (check signing)
#
# Needs: `npx firebase-tools login` done once, and FIREBASE_TESTERS in
# apps/ios/.env (comma-separated emails that get the install invite).
set -euo pipefail

cd "$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"

FIREBASE_PROJECT="thryve-97996"
FIREBASE_APP_ID="1:143136648722:ios:bd5c0c07554724585b32cb" # bundle com.dtskill.thryve.habbit.prod
SCHEME="Thryve-Prod"
CONFIGURATION="Release-Prod"
BUILD_DIR="build/distribution"
ARCHIVE_PATH="${BUILD_DIR}/Thryve-Prod.xcarchive"
EXPORT_PATH="${BUILD_DIR}/export"

SKIP_UPLOAD=false
for arg in "$@"; do
  [ "${arg}" = "--skip-upload" ] && SKIP_UPLOAD=true
done

testers=$(grep -E '^FIREBASE_TESTERS=' .env 2>/dev/null | tail -1 | cut -d= -f2- || true)
if [ "${SKIP_UPLOAD}" = false ] && [ -z "${testers}" ]; then
  echo "error: set FIREBASE_TESTERS=you@example.com in apps/ios/.env (or pass --skip-upload)." >&2
  exit 1
fi

if [ -n "$(git status --porcelain)" ]; then
  echo "warning: uncommitted changes — this build won't match any commit." >&2
fi

# Unique, increasing build number per upload (the version stays MARKETING_VERSION).
BUILD_NUMBER="$(date +%Y%m%d%H%M)"
COMMIT="$(git rev-parse --short HEAD)"

echo "==> Syncing .env and regenerating the Xcode project"
bash scripts/sync-env.sh
xcodegen generate --quiet

rm -rf "${BUILD_DIR}"
mkdir -p "${BUILD_DIR}"

echo "==> Archiving ${SCHEME} (${CONFIGURATION}), build ${BUILD_NUMBER} @ ${COMMIT}"
xcodebuild archive \
  -project Thryve.xcodeproj \
  -scheme "${SCHEME}" \
  -configuration "${CONFIGURATION}" \
  -destination 'generic/platform=iOS' \
  -archivePath "${ARCHIVE_PATH}" \
  -allowProvisioningUpdates \
  CURRENT_PROJECT_VERSION="${BUILD_NUMBER}" \
  -quiet

echo "==> Exporting Ad Hoc IPA"
xcodebuild -exportArchive \
  -archivePath "${ARCHIVE_PATH}" \
  -exportPath "${EXPORT_PATH}" \
  -exportOptionsPlist scripts/ExportOptions-adhoc.plist \
  -allowProvisioningUpdates \
  -quiet

IPA_PATH="$(find "${EXPORT_PATH}" -name '*.ipa' -maxdepth 1 | head -1)"
if [ -z "${IPA_PATH}" ]; then
  echo "error: no .ipa produced in ${EXPORT_PATH}" >&2
  exit 1
fi
echo "==> Built ${IPA_PATH}"

if [ "${SKIP_UPLOAD}" = true ]; then
  echo "==> --skip-upload: not sending to Firebase"
  exit 0
fi

VERSION="$(/usr/libexec/PlistBuddy -c 'Print :ApplicationProperties:CFBundleShortVersionString' "${ARCHIVE_PATH}/Info.plist")"
NOTES="Thryve ${VERSION} (${BUILD_NUMBER}) — ${COMMIT}
$(git log -5 --pretty='- %s')"

echo "==> Uploading to Firebase App Distribution (testers: ${testers})"
npx --yes firebase-tools appdistribution:distribute "${IPA_PATH}" \
  --project "${FIREBASE_PROJECT}" \
  --app "${FIREBASE_APP_ID}" \
  --testers "${testers}" \
  --release-notes "${NOTES}"

echo "==> Done — ${VERSION} (${BUILD_NUMBER}) sent to ${testers}"
