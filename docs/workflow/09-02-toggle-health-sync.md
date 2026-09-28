# 09-02 — Toggle Apple Health Data & Sync

## What was done

Settings gains a **Data & Sync** section with an Apple Health Sync toggle — the recovery path `docs/spec/spec.md#05` promised for a user who skipped or was denied sync during onboarding — and the Dashboard now actually honors that toggle.

**The real gap wasn't the missing toggle, it was missing state.** Onboarding's Health Sync toggle (Story 01-03) only ever lived in `HealthSyncViewModel`'s memory — nothing persisted it — and the Dashboard (Story 08-01) read HealthKit unconditionally on every appear regardless. So there was no "current sync state" for a Settings toggle to reflect (Criterion 1) or share (Criterion 2), and no way for turning sync off to stop anything (Criterion 3).

**Fix: one persisted flag, read by all three places.** New `HealthSyncSettingsStore` (protocol + `UserDefaultsHealthSyncSettingsStore`, same shape as `OnboardingStatusStore`), built once in `AppEnvironment` and threaded down:
- `HealthSyncViewModel` now initializes its toggle from the store and writes it back on every enable/disable. Settings reuses this **same view model class** (its own instance, same store) rather than a parallel implementation — so onboarding and Settings are one piece of state by construction, not two kept in sync.
- `WorkoutViewModel.loadHealthMetrics()` checks the flag first: when off, no HealthKit authorization request, no fetch, and previously-loaded values are cleared — the widgets fall back to their existing safe no-data state (Story 08-01's `fraction` already treats `nil` as 0). The Dashboard's `.task` re-runs each time the tab reappears, so a change in Settings takes effect on switching back.

**On-device only — Backend Task is N/A.** Story 08-01 settled on live, on-device HealthKit reads; HealthKit data never reaches the backend, so there's nothing server-side for a sync flag to control. No `PATCH /profile` field added.

**Design decisions (disclosed, not spec'd):**
- **The flag defaults to `false` when never set.** HealthKit never reports whether read access was granted, so an app that hasn't seen the user turn sync on can't honestly claim it's on. Side effect: installs that onboarded before this story (the user's own phone) start with sync off and the Dashboard's health widgets paused until it's turned on once from Settings — confirmed and done live.
- **A denied enable attempt persists `false`**, never a stale "on" the Dashboard would then act on.
- **Two small copy additions** beyond the mockup, since a silent state would otherwise look like a bug: the Dashboard's Apple Health section says "Apple Health Sync is off — turn it on in Settings → Data & Sync" when paused (so zeros aren't mistaken for a real day with no activity), and Settings shows a hint under the toggle ("Won't stay on? Allow Thryve under Health app → Sharing → Apps") since HealthKit gives no denial signal to surface otherwise.
- "Clear Cache" (dev utility) wipes all `UserDefaults`, so it resets this flag to off along with onboarding — consistent with re-running onboarding.

## Affected files

- `apps/ios/Thryve/Core/Persistence/HealthSyncSettingsStore.swift` — new; protocol + `UserDefaults` implementation.
- `apps/ios/Thryve/App/AppEnvironment.swift` — builds the store.
- `apps/ios/Thryve/App/AppRootView.swift`, `apps/ios/Thryve/Core/Navigation/AppRootNavigation.swift` — thread the store (and `healthMetricsRepository` to the Progress tab).
- `apps/ios/Thryve/Features/Onboarding/HealthSyncViewModel.swift` — reads/writes the persisted flag.
- `apps/ios/Thryve/Features/Onboarding/OnboardingFlowView.swift` — passes the store.
- `apps/ios/Thryve/Features/Workout/WorkoutViewModel.swift` — `isHealthSyncEnabled`; `loadHealthMetrics` skips HealthKit entirely when off.
- `apps/ios/Thryve/Features/Workout/WorkoutView.swift` — takes the store; "sync is off" note in the Apple Health section.
- `apps/ios/Thryve/Features/Progress/ProgressTabView.swift` — new Data & Sync section (after Tools, before Developer), backed by its own `HealthSyncViewModel`.
- `apps/ios/ThryveTests/FakeHealthSyncSettingsStore.swift` — new shared test fake.
- `apps/ios/ThryveTests/HealthSyncViewModelTests.swift` — 5 new tests; existing 3 pass the fake store.
- `apps/ios/ThryveTests/WorkoutViewModelTests.swift` — 3 new tests; all 27 existing constructions pass a sync-enabled fake store; the health fake counts authorization requests.

## Changelog

- iOS tests written first — red (build failure: `HealthSyncSettingsStore` didn't exist), then implemented to green
- Persisted sync flag shared by onboarding, Settings, and the Dashboard
- Settings Data & Sync toggle + Dashboard "sync off" state
- Live-verified by the user on a physical iPhone: Dashboard shows the sync-off note with no data → enable in Settings (spinner, stays on) → Dashboard shows real steps/calories/minutes and rings → disable → Dashboard clears with no crash → toggle state persists across leaving/returning to Settings

## Tests

- iOS: `156/156` passing, **run on a physical device** (up from 148) — 8 new:
  - `HealthSyncViewModelTests`: initial toggle state reflects the persisted flag (on and off); enabling with data persists on; enabling with denied permission persists off; disabling persists off; **onboarding and Settings instances converge on the same state** (the story's Testing Task).
  - `WorkoutViewModelTests`: sync off skips HealthKit entirely (no auth request, no fetches, metrics nil, fractions 0, not loading); turning sync off clears previously-loaded data on the next load; `isHealthSyncEnabled` tracks the store across loads.
- Backend: no changes — `156/156` e2e + unit suite green, re-run to confirm unaffected.

## Follow-ups

- **Epic 09 now has 09-03 (Notifications Settings Entry Point) left**, plus 09-01's avatar re-test once the R2 token is regenerated.
- If a real design for the Data & Sync section ever lands, the two copy additions above (Dashboard note, Settings hint) should be reconciled against it.
