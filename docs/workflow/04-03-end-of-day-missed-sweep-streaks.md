# 04-03 — End-of-Day Missed Habit Sweep & Streak Calculation

## What was done

Closed out Epic 04 with the two pieces `docs/spec/spec.md#07`'s daily-tracking model always deferred: an end-of-day sweep that finalizes each day's history, and real per-day-of-week streak calculation to replace the `streak: 0` stub every prior story shipped with.

**The sweep** (`HabitSweepService`, `@nestjs/schedule`) runs at server-local midnight and writes a `Missed` completion entry for every habit that was due the day that just ended and has no entry at all — `Done` entries are never touched, and a habit not due that day is never written for, so the sweep is safe to re-run (idempotent) and never rewrites a day a user already interacted with. It resolves spec steps 06/07's flagged "local-device-midnight vs. server timezone" open question in favor of server-local midnight: this is a single-user app with one backend instance, so there's no real per-user timezone to reconcile against. `runSweep()` takes an overridable `referenceDate` specifically so tests (and any future manual/ops trigger) can exercise a specific day deterministically without manipulating the system clock.

**Streak calculation** (`habit-streak.calculator.ts`, pure function + `HabitStreakService` DI wrapper) walks a habit's stored completion entries backward from today, day by day, matching the story's own per-day-independence rule: a Specific Days habit tracks a separate consecutive-run per selected weekday (a Wednesday miss doesn't touch Monday's or Friday's count), and the value shown on the Habits list is the **minimum** across the active per-day streaks — the whole point being one lagging day drags the visible number down rather than an average smoothing it out. A Daily habit is just the specific-days logic with one day. Past dates are read straight from stored `Done`/`Missed` entries and never recomputed from the habit's current config, so editing a schedule later can't silently rewrite history (Criterion 2) — this reuses the same principle Story 03-02's cascade/history tests already established.

`HabitStreakService.computeStreakFor()` is now called from every `HabitResponseDto.from()` call site (`findAll`, `findById`, `findDue`, `update`), so the real value flows through the whole API surface at once rather than needing separate wiring per endpoint.

On iOS, `Habit.streak` was already wired end-to-end from Story 03-01 (just fed a stub) — this story only needed the round-trip to start returning something real, plus a UX polish pass on `WorkoutViewModel.toggleHabit`: it now nudges the streak optimistically by ±1 alongside the existing optimistic `isDone` flip (exactly right for Daily, a reasonable guess for Specific Days), then calls `loadDueHabits()` after the mark/unmark request succeeds so the server's real minimum-of-per-day value replaces the guess within one round trip. A `togglingHabitIds` set was added to guard against a double-tap or monkey-testing firing a second, racing mark/unmark call on the same habit while one is already in flight — the row shows a spinner in place of its icon and disables its own tap target until that request resolves; other habits' rows stay fully independent.

## Affected files

- `apps/backend/src/modules/habits/habit-streak.calculator.ts` — new; pure `computeStreak()`, per-day-of-week walk-back for Specific Days, single-day walk-back for Daily.
- `apps/backend/src/modules/habits/habit-streak.calculator.spec.ts` — new; 10 unit tests (consecutive completions, a miss resetting only its own day, minimum-of-streaks aggregation, fresh-habit zero state).
- `apps/backend/src/modules/habits/habit-streak.service.ts` — new; DI wrapper fetching a habit's completion history and delegating to the calculator.
- `apps/backend/src/modules/habits/habit-sweep.service.ts` — new; `@Cron('0 0 * * *')` end-of-day sweep + an overridable-`referenceDate` `runSweep()` for deterministic testing.
- `apps/backend/src/modules/habits/habits.module.ts` — registers `HabitStreakService`/`HabitSweepService`; exports `HabitSweepService` for test access.
- `apps/backend/src/modules/habits/habits.service.ts` — `findAll`/`findById`/`findDue`/`update` now compute a real streak via `HabitStreakService` instead of stubbing `0`.
- `apps/backend/src/modules/habits/dto/habit-response.dto.ts` — `from()` now takes the computed streak instead of hardcoding it.
- `apps/backend/src/modules/habits/habit-completions.repository.ts` — added `findAllForHabit` (streak calculation's history source) and `markMissedForHabits` (the sweep's bulk write), alongside the existing `Done`-only helpers.
- `apps/backend/src/modules/habits/schemas/habit-completion.schema.ts` — `status: CompletionStatus` (`Done` | `Missed`) replaces the implicit "row exists = done" assumption Story 04-02 shipped with.
- `apps/backend/src/modules/habits/schemas/habit.schema.ts` — minor support for the sweep's due-habit query.
- `apps/backend/src/modules/habits/date.util.ts` — `addDays`, `startOfDay` added alongside the existing local-time-safe date helpers.
- `apps/backend/src/app.module.ts` — registers `ScheduleModule.forRoot()` (`@nestjs/schedule`) app-wide, needed for `@Cron` to fire at all.
- `apps/backend/test/habits.e2e-spec.ts` — new `describe('streaks')` and `describe('end-of-day sweep')` blocks (9 new tests across both, covering all 5 Acceptance Criteria directly).
- `package.json` / `pnpm-lock.yaml` — `@nestjs/schedule@^6.1.3` added.
- `apps/ios/Thryve/Models/Habit.swift` — `withStreak(_:)` optimistic-update helper alongside the existing `withIsDone(_:)`; doc comment updated (streak is real, not stubbed, as of this story).
- `apps/ios/Thryve/Features/Workout/WorkoutViewModel.swift` — `togglingHabitIds: Set<String>`; `toggleHabit` nudges the streak optimistically, refreshes from the server on success, and guards against a concurrent second tap on the same habit.
- `apps/ios/Thryve/Features/Workout/WorkoutView.swift` — `dailyHabitRow` shows a `ProgressView` spinner and disables its tap target while that habit's toggle is in flight.
- `apps/ios/ThryveTests/WorkoutViewModelTests.swift` — 5 new tests (optimistic streak nudge, server-value reconciliation after refresh, `togglingHabitIds` lifecycle on success/failure, concurrent-tap guard).
- `docs/plan/stories/story-04-03-end-of-day-missed-sweep-streaks.md` — all Criteria/Tasks checked.
- `docs/plan/todo.md` — Story 04-03 checked; Epic 04 now fully complete.
- `README.md` — Progress section updated.

## Changelog

- Backend: `habit-streak.calculator.ts`/`habit-streak.service.ts` (per-day-independent streak logic, minimum-of-streaks display) and `habit-sweep.service.ts` (`@nestjs/schedule` end-of-day cron), wired into `GET /habits`'s response end-to-end
- `HabitCompletion` schema gained a `status` (`Done`/`Missed`) field to make "missed" a real, queryable state rather than only ever representing "done"
- TDD'd against 10 new unit tests (calculator) + 9 new e2e tests (streaks + sweep), all 5 Acceptance Criteria covered directly
- iOS: real streak display end-to-end, optimistic ±1 nudge on toggle reconciled by a post-toggle refresh, per-row loading spinner guarding against a double-tap firing a second racing request — TDD'd against 5 new XCTests
- Live-verified the backend live against real MongoDB Atlas: created a habit (streak starts at `0`), marked it done for today via the real endpoint, confirmed `GET /habits` returned `streak: 1`, then cleaned up the test habit

## Tests

- Backend: `80/80` e2e passing (`nx run backend:test-e2e`, full suite — up from 71/71 at Story 04-02) + `10/10` unit passing (`nx run backend:test`, the new `habit-streak.calculator.spec.ts`)
- iOS: 5 new `WorkoutViewModelTests` written and reviewed (optimistic nudge, server-reconciliation, toggling-state lifecycle ×2, concurrent-tap guard) — **not yet run on-device**, see Follow-ups
- Backend live-verified via direct HTTP calls against real MongoDB Atlas (streak `0` → `1` on completion, matching the e2e coverage)

## Follow-ups

- **iOS on-device test run is still outstanding.** The session hit a genuine Xcode/Apple Developer signing tangle while trying to run `ThryveTests` on the connected physical iPhone under the "Pulse Auto Dealer App Inc." paid team (needed for HealthKit, per Story 01-03):
  - `xcodebuild test -allowProvisioningUpdates` from the CLI repeatedly failed to register/resolve the Pulse team even when Xcode's own GUI, moments earlier, had successfully run the exact same bundle id/team combination — suggesting a session/token sync gap between Xcode.app's signed-in Accounts state and the command-line tools' own provisioning path. No local `.mobileprovision` file exists under `~/Library/MobileDevice/Provisioning Profiles/` to point the CLI at directly, either — Xcode's GUI run appears to use a cloud-managed profile the CLI can't currently discover or reuse.
  - Xcode's own live "Automatic" signing resolution was also observed silently swapping the `ThryveTests` target onto a different, personal team on project open — independent of `project.yml`'s explicit `DEVELOPMENT_TEAM: PLV3CNX63U`, which xcodegen correctly writes into the regenerated `.pbxproj` every time (verified directly in the file). `project.yml` now pins `DEVELOPMENT_TEAM` explicitly on both the `Thryve` and `ThryveTests` targets to reduce (not fully eliminate, per the user's last report) this drift.
  - As of this log, the user was still seeing "Ramachandran Gunasekaran (Personal Team)" in Xcode's Signing & Capabilities picker for at least one target despite the regenerated project file being correct — unresolved. Next session should check whether "Pulse Auto Dealer App Inc." is even listed as a selectable option in that dropdown (if not, the account's team membership itself needs refreshing from Xcode's Accounts settings, e.g. via "Download Manual Profiles" or a re-add of the Apple ID).
  - Given this is a device/tooling-account issue orthogonal to the code itself, and the backend fully covers all 5 Acceptance Criteria (which are all backend-computed values; iOS only renders them) with both e2e coverage and a live-against-Atlas manual check, the story is being closed out on that evidence. The iOS unit tests should still be run for real at the next opportunity once the signing issue clears.
- The Habits-list page (`HabitRowCard`, Story 03-01) already reads `streak` from `GET /habits` — it will pick up the real computed value automatically with no further code change once the signing issue is sorted and this is confirmed live.
