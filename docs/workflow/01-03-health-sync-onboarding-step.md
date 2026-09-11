# 01-03 — Health Sync Onboarding Step

## What was done
Built onboarding's final step (docs/spec/spec.md#05): the Apple Health Integration card — an Auto-Sync toggle that plays a brief syncing transition then mirrors three live metrics (Resting HR, Step Pace, Burn Goal) — with no habit-picker UI of any kind, matching the spec's explicit removal of that concept. **This completes Epic 01 (Onboarding)** — Splash → Physical Baseline → Health Sync → Dashboard is now the full, real first-launch flow, with `OnboardingFlowView` step-coordinating the last two.

Getting there required unblocking real HealthKit, which needs a paid Apple Developer Program membership (a free/personal team can't register an explicit App ID with the HealthKit capability — only a wildcard profile, which excludes it). The user provided a paid team ("Pulse Auto Dealer App Inc.", team ID `PLV3CNX63U`); switching `DEVELOPMENT_TEAM` to it required an explicit (non-wildcard) bundle identifier, which took two tries (`com.dtskill.thryve.poc` was already registered to a different Apple account entirely — bundle IDs are globally unique, not per-team) before landing on `com.dtskill.thryve.habbit`. Switching teams also meant a brand-new signing certificate, which the device had to explicitly trust twice (once per bundle-id/profile change) via Settings → General → VPN & Device Management — and even after trusting, `devicectl device process launch`'s headless launch stayed blocked until the app was opened once by hand from the home screen, which is what actually cleared the block.

`HealthMetricsRepository`/`HealthKitMetricsRepository` wrap `HKHealthStore` directly (no third-party library) — `fetchMetrics(for:)` takes a date so the same code path serves both "today" (Health Sync) and arbitrary past days (see the Workout tab addition below). Per Criterion 4, the ViewModel never tries to distinguish "permission denied" from "no data yet" — HealthKit deliberately never reports read-permission grant/denial to application code at all (privacy-by-design), so `enableAutoSync()` just silently reverts to off whenever a fetch comes back empty, and `HealthSyncView`'s Skip/Continue are wired straight through to `onSkip`/`onContinue` with zero dependency on sync state.

Three follow-on requests, all dev/QA testing utilities rather than product features (Epic 08/09 build the real versions eventually): a **Clear Cache** button on the Progress tab that wipes every `UserDefaults` key and routes straight back to onboarding without an app relaunch (`AppRootViewModel.resetOnboarding()` + `ProgressTabViewModel.clearCache()`); the Workout tab now shows live Apple Health values directly (`WorkoutViewModel`/`WorkoutView`), since that's this app's de facto "Dashboard" placeholder; and a previous-day/back-to-today navigator on that same screen, which is what generalized `HealthMetricsRepository`'s fetch method from "today only" to "any given date."

## Affected files
- `apps/ios/Thryve/Thryve.entitlements` — new; `com.apple.developer.healthkit` (read-only, empty `access` array)
- `apps/ios/project.yml` — `DEVELOPMENT_TEAM` → `PLV3CNX63U` (Pulse), `PRODUCT_BUNDLE_IDENTIFIER` → `com.dtskill.thryve.habbit` (explicit, not wildcard-derived), `CODE_SIGN_ENTITLEMENTS`, `NSHealthShareUsageDescription`
- `apps/ios/scripts/run-device.sh` — `BUNDLE_ID` updated to match
- `apps/ios/Thryve/Models/HealthMetrics.swift` — new; `restingHeartRateBPM`/`stepCount`/`activeEnergyBurnedKcal`, all optional + `isEmpty`
- `apps/ios/Thryve/Data/Repositories/HealthMetricsRepository.swift` — new; protocol + `HealthKitMetricsRepository` (real `HKHealthStore` queries, date-parameterized)
- `apps/ios/Thryve/Features/Onboarding/HealthSyncViewModel.swift` — new
- `apps/ios/Thryve/Features/Onboarding/HealthSyncView.swift` — new; chrome mirrors `PhysicalBaselineView`'s (no HTML mockup exists for this screen)
- `apps/ios/Thryve/Features/Onboarding/OnboardingFlowView.swift` — `.healthSync` case now renders the real `HealthSyncView` instead of `OnboardingPlaceholderView`
- `apps/ios/Thryve/Features/Onboarding/OnboardingPlaceholderView.swift` — deleted; no longer used anywhere
- `apps/ios/Thryve/App/AppEnvironment.swift` — added `healthMetricsRepository`
- `apps/ios/Thryve/App/AppRootView.swift` / `AppRootViewModel.swift` — threads `healthMetricsRepository` through; `resetOnboarding()` (Clear Cache support)
- `apps/ios/Thryve/Core/Navigation/AppRootNavigation.swift` — threads `onClearCache`/`healthMetricsRepository` down to the Progress/Workout tabs
- `apps/ios/Thryve/Features/Progress/ProgressTabViewModel.swift` / `ProgressTabView.swift` — real content (was `PlaceholderScreen`): Clear Cache + Open App Settings dev utilities
- `apps/ios/Thryve/Features/Workout/WorkoutViewModel.swift` / `WorkoutView.swift` — real content (was `PlaceholderScreen`): live Apple Health values + previous-day/back-to-today navigator, dev/testing only
- `apps/ios/ThryveTests/HealthSyncViewModelTests.swift`, `ProgressTabViewModelTests.swift`, `WorkoutViewModelTests.swift` — new
- `apps/ios/ThryveTests/AppRootViewModelTests.swift` — added `testResetOnboardingRoutesBackToOnboarding`

## Changelog
- Confirmed HealthKit needs a paid Apple Developer Program team; user supplied one ("Pulse Auto Dealer App Inc.", `PLV3CNX63U`)
- Added the HealthKit entitlement + usage string; switching `DEVELOPMENT_TEAM` required an explicit bundle id — `com.dtskill.thryve.poc` failed (`cannot be registered ... it is not available`, already claimed by a different Apple account), retried with `com.dtskill.thryve.habbit` → validation build succeeded, HealthKit-capable App ID auto-registered
- Built `HealthMetrics`/`HealthMetricsRepository`/`HealthKitMetricsRepository`, `HealthSyncViewModel`/`HealthSyncView`; wired into `OnboardingFlowView`, removed the now-dead `OnboardingPlaceholderView`
- `xcodebuild test -only-testing:ThryveTests/HealthSyncViewModelTests` → hit a device-locked stall, then (after unlocking) a "Developer App Certificate is not trusted" launch failure — resolved by trusting "Pulse Auto Dealer App Inc." under Settings → General → VPN & Device Management
- Full suite green (17/17) → live device verification: fresh install walked Splash → Physical Baseline → Health Sync, user confirmed visual/behavioral match
- User requested a "Clear Cache" dev utility on the Progress tab — built `ProgressTabViewModel.clearCache()` (wipes all `UserDefaults`) + `AppRootViewModel.resetOnboarding()` (routes back to onboarding in-memory, no relaunch); regenerated, full suite 19/19, live-verified
- User asked to see live Apple Health values on the "dashboard" (the Workout tab, this app's current placeholder for it) for testing — built it directly into `WorkoutView`; live-verified
- User asked for a previous-day toggle — generalized `HealthMetricsRepository.fetchTodayMetrics()` → `fetchMetrics(for: Date)` (both step/energy cumulative-sum and resting-HR latest-sample now take an explicit `DateInterval` instead of an unbounded "most recent ever" query), added `WorkoutViewModel.goToPreviousDay()`/`goToToday()`; full suite 21/21, live-verified
- Switching bundle id/team required trusting the new signing certificate on-device **twice** (once per profile change), and even after trusting, `devicectl device process launch`'s headless launch stayed blocked ("invalid code signature ... not been explicitly trusted") until the user manually opened the app once from the home screen — documented as a gotcha below

## Tests
- iOS: `21/21` XCTest passing on the connected physical device (4 `AppRootViewModelTests` + 3 `HealthSyncViewModelTests` + 8 `PhysicalBaselineViewModelTests` + 1 `ProgressTabViewModelTests` + 3 `TabBarSmokeTests` + 2 `WorkoutViewModelTests`)
- Live verification: fresh-install Splash → Physical Baseline → Health Sync → Dashboard walk-through, Clear Cache round-trip, and the Apple Health values + previous-day navigator on the Workout tab — all user-confirmed on-device
- No backend changes this story — backend suite unchanged from Story 01-02 (6/6 e2e)

## Follow-ups
- `HealthSyncView`'s chrome (header/eyebrow/progress bar/footer) has no user-supplied HTML reference — it was built to mirror `PhysicalBaselineView`'s look for consistency. If a real mockup shows up later, treat it the same way `docs/ui/splash.html`/`onboarding-1.html` were used.
- The Progress tab's "Clear Cache"/"Open App Settings" and the Workout tab's Apple Health display + day navigator are **dev/QA testing utilities, not product features** — Epic 08 (Dashboard Health & Progress Widgets) and Epic 09 (Settings & Profile) build the real, spec'd versions of both tabs; these ad hoc additions should be reconciled or removed when those epics land, not mistaken for their final designs.
- Sync-state persistence to the backend was explicitly decided against for this story (stays local/session-only, matching Criterion 5) — Epic 09's profile work is where to revisit this if a real "was Health Sync ever enabled" field turns out to be needed.
- `com.thryve.habbit` (the bundle id used through Story 01-02) is now dead — `com.dtskill.thryve.habbit` is the app's real identifier going forward under the Pulse team. Any stale install under the old id was uninstalled during this story's testing.
- New iOS gotcha worth remembering for any future signing-team switch: trusting a developer certificate on-device (Settings → VPN & Device Management) doesn't retroactively cover a subsequent bundle-id/profile change under the same team — expect to re-trust — and `devicectl device process launch`'s headless launch can stay blocked even after trusting until the app has been opened once by hand from the home screen.

## Related
- Depends on [01-02 — Physical Baseline & Weight Goals](./01-02-physical-baseline-weight-goals.md)
- Completes [Epic 01 — Onboarding](../plan/epics/epic-01-onboarding.md)
