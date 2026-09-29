# 08-01 — Apple Health Stat Cards & Progress Bento Rings

## What was done

Opens Epic 08 — replaces the three static placeholders `WorkoutView` already flagged in its own doc comment (the 7-day sparklines, the progress bento's fixed 75%/450kcal/45min) with real HealthKit-sourced data, without touching anything already real (today's live Steps/Calories values, from Story 01-03).

**Backend: none** — the story's own Technical Notes left this open pending a persistence-vs-live-read decision; resolved here in favor of **live-read, on-device only**, matching Story 01-03's existing precedent exactly (`HealthKitMetricsRepository` already never persists anything server-side) rather than introducing a new sync/storage path for what's still just a Dashboard widget.

**`HealthMetrics` gained a fourth field, `activeMinutes`** (Apple Exercise Time, `HKQuantityType.appleExerciseTime`) — the third ring (`docs/spec/spec.md#06`: cyan=Steps, volt-green=Calories, pink=Active Minutes) needs a metric Story 01-03 never queried. `HealthMetricsRepository` gained `fetchHistory(days:endingOn:)` — `days` consecutive calendar days ending on (and including) the given date, oldest first, sequential (not parallelized — a 7-day window doesn't need `HKHealthStore` query concurrency to feel fast) — for the sparklines.

**Daily goals are fixed constants (`DailyHealthGoals`), not user-configured** — no goal-setting UI exists anywhere in this app (that would be a Settings/Profile story, Epic 09). 10,000 steps matches Apple's own Activity app's long-standing default; 500 kcal and 30 active minutes are ordinary fitness baselines, not numbers picked to make the rings look good. This is a genuine, disclosed design decision (documented in the enum's own doc comment) — different in kind from the fabricated-content gaps flagged in 06-01/07-01 (no per-day workout name), since a fixed default goal is a real, common product pattern, not invented data standing in for something that should exist but doesn't.

**Ring/sparkline fractions share one formula** (`WorkoutViewModel.fraction(_:goal:)`): `nil → 0`, `value/goal` otherwise, clamped to `1`. This single function satisfies both halves of Criterion 3 for free — a genuinely-over-goal day clamps visually instead of overflowing past 100%, and a `nil` (Health Sync never enabled/denied, or simply no data yet) reads as a real, safe `0` rather than a crash or a `NaN`. The sparkline reuses the exact same goal-relative scale as its ring, so a bar chart and its ring never disagree about what "close to the goal" looks like.

**The center "% DAILY GOAL" text uses the Steps fraction** — the outermost/largest ring, matching the mockup's single centered percentage sitting inside its outermost ring; Steps is this app's "primary" ring per the same ring-order convention already established (`docs/spec/spec.md#06`'s cyan-first ordering).

## Affected files

- `apps/ios/Thryve/Models/HealthMetrics.swift` — added `activeMinutes`; new `DailyHealthGoals` enum.
- `apps/ios/Thryve/Data/Repositories/HealthMetricsRepository.swift` — added `activeMinutesType`, `fetchHistory(days:endingOn:)`; `fetchMetrics` now also fetches active minutes.
- `apps/ios/Thryve/Features/Workout/WorkoutViewModel.swift` — added `healthHistory`, `stepsFraction`/`caloriesFraction`/`activeMinutesFraction`, `sparkline(_:goal:)`; `loadHealthMetrics` now fetches history alongside today's metrics.
- `apps/ios/Thryve/Features/Workout/WorkoutView.swift` — `healthStatCard` takes a real `sparkline: [Double]` (was a hardcoded array); `progressRingsCard`/`statTile` use real fractions/values; `progressRing` retyped `Double` (was `CGFloat`) to match.
- `apps/ios/ThryveTests/WorkoutViewModelTests.swift` — `FakeHealthMetricsRepository` reworked to be configurable (`metricsToReturn`/`historyToReturn`, `historyRequests` tracking) rather than hardcoded all-nil; 6 new tests.
- `apps/ios/ThryveTests/HealthSyncViewModelTests.swift` — its own separate `FakeHealthMetricsRepository` gained a stub `fetchHistory` and its three `HealthMetrics(...)` literals gained the new `activeMinutes` argument, to keep conforming to the updated protocol/initializer.

## Changelog

- iOS: real 7-day HealthKit history fetch, goal-relative ring/sparkline fractions, graceful zero-state degradation; 138/138 total (6 new), run on a physical device

## Tests

- iOS: `138/138` passing, **run on a physical device** (`xcodebuild test`) — 6 new tests: `loadHealthMetrics` requests a 7-day history ending on the selected date; fractions compute correctly against the fixed goals; fractions clamp at 1 when a goal is exceeded; fractions degrade to 0 with no health data (Criterion 3); the sparkline maps each history day to its own goal-relative fraction; the sparkline is empty before any history loads.
- No backend changes, so the backend suite is unaffected (142/142 e2e + 10/10 unit, unchanged from Story 07-02).

## Follow-ups

- **Not yet checked off in `docs/plan/todo.md`** — needs the user's own live walkthrough on a device with real HealthKit data (or the graceful-degradation path, if Health Sync was never enabled) to confirm the cards/rings/sparklines actually render sensibly, not just that the math is right in isolation.
- If real user-configurable daily goals are ever wanted, `DailyHealthGoals`'s three constants are the single place that would need to become per-user settings instead — everything downstream (fractions, rings, sparklines) already reads from that one source, so the change would be contained there.
- Story 08-02 (Weekly Calendar Strip) is the epic's other remaining piece — the strip's real dates/today-highlight already exist (`WorkoutView.weeklyCalendarSection`); only the per-day status dot is still a neutral placeholder, waiting on workout-log/rest-day data this story didn't touch.
- **2026-09-29 — progress rings removed from the Dashboard (user decision):** the "progress bento" below the calendar strip (triple ring + KCAL/MINUTES tiles) "wasn't making sense" there and was deleted from `WorkoutView` (`progressBentoSection`, `progressRingsCard`, `progressRing`, `statTile`). The Apple Health stat cards at the top stay, and the Dashboard still reads HealthKit for them. `WorkoutViewModel`'s goal/fraction math is kept (still tested) for a redesign of that area. Story partly on hold, not checked off; iOS 201/201 after the change. (A first attempt wrongly removed the top cards too; reverted after the user flagged it.)
- **Checked off 2026-09-29 (user decision):** the Apple Health stat cards and sync-off handling were live-verified; the story is closed as-is, with the removed progress area tracked as a deferred **Dashboard progress-area redesign** item in `docs/plan/todo.md`. Candidate directions raised with the user: a plain one-line stats strip (steps / kcal / minutes, no rings or goals); workout-linked stats (e.g. on the Completion Summary); weekly trends in the Progress tab instead of the Dashboard; or using Apple Health only to auto-complete habits.
- **2026-09-29 (user decision):** the progress-area redesign is **not needed for the MVP** — the deferred item in `docs/plan/todo.md` is marked post-MVP.
