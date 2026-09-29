# 08-02 — Weekly Calendar Strip

## What was done

**Completes Epic 08** — `GET /workout-sessions/week-summary?from=&to=` returns per-day `{ date, isRestDay, isLogged }` for an inclusive date range, replacing `WorkoutView`'s neutral placeholder dot with real status for every day of the strip.

**The client tells the server which 7 dates it means, rather than the server redefining "this week" itself.** `Calendar.current.dateInterval(of: .weekOfYear, for:)` (already used by `WorkoutView.currentWeekDates`, unchanged by this story) is locale-dependent — a Sunday-first-weekday locale renders a different 7 dates than a Monday-first one, despite `idea.md`'s text describing "Mon–Sun." Rather than have the backend independently assume a fixed Monday-start week and risk it silently disagreeing with whatever the client actually renders, `week-summary` takes explicit `from`/`to` query params computed from the exact same `currentWeekDates` the strip already displays — one source of truth for "which week," not two.

**A day's rest/logged status draws from two different sources, correctly**: `isRestDay` comes from the **Planner** (no exercises scheduled for that *weekday* — the same weekday-keyed rest-day concept Stories 05-01/06-01 already established), while `isLogged` is genuinely **per-date** (a completed `WorkoutSession` for that exact calendar day). These are deliberately not conflated: a weekday can be a scheduled workout day in general while a specific occurrence of it this week hasn't been completed yet.

**A real, disclosed gap: the mockup only designed two icon states.** `idea.md`'s description ("workout logged, rest day shows a moon icon instead") only covers rest vs. logged — it has no icon for a day that's scheduled but simply hasn't happened yet (today, a future day this week) or was scheduled and missed (a past day the user didn't complete). Rather than force that state into one of the two designed icons — which would either falsely claim a rest day that isn't one, or falsely claim a workout was logged that wasn't — this story adds a third, visually distinct outlined/neutral dot for it. `getWeekSummary`'s own doc comment states this explicitly: `isRestDay: false, isLogged: false` is a real, valid response for that day, and the client renders a third state rather than guessing between the two the mockup drew. Flagged here for product review, same discipline as 06-01's dropped workout-name/category and 07-01's derived-name choice.

**Backend efficiency note**: the rest-day lookup uses `PlannerRepository.findByDay` directly (the raw document, `entries.length === 0`) rather than `PlannerService.findByDay` (which additionally resolves every entry to its full `Exercise` via `ExercisesRepository.findByIds`) — this endpoint calls it once per weekday (up to 7 times per request), and none of that resolved exercise data is needed here, just the count. `WorkoutSessionsService` now injects `PlannerRepository` directly alongside the existing `PlannerService` dependency (already available for injection — `PlannerModule` has exported `PlannerRepository` since Story 06-01).

## Affected files

- `apps/backend/src/modules/workout-sessions/dto/workout-day-summary-response.dto.ts` — new.
- `apps/backend/src/modules/workout-sessions/dto/week-summary-query.dto.ts` — new.
- `apps/backend/src/modules/workout-sessions/workout-sessions.repository.ts` — added `findLoggedDates`.
- `apps/backend/src/modules/workout-sessions/workout-sessions.service.ts` — added `getWeekSummary`; now injects `PlannerRepository`.
- `apps/backend/src/modules/workout-sessions/workout-sessions.controller.ts` — added `GET /workout-sessions/week-summary`, declared before `:id`.
- `apps/backend/test/workout-sessions.e2e-spec.ts` — 4 new tests; `dayOfWeekNDaysAgo` test helper.
- `apps/ios/Thryve/Models/WorkoutSession.swift` — added `WorkoutDaySummary`.
- `apps/ios/Thryve/Core/Networking/Endpoint.swift` — added `.weekSummary(from:to:)`.
- `apps/ios/Thryve/Data/Repositories/WorkoutSessionRepository.swift` — added `fetchWeekSummary`.
- `apps/ios/Thryve/Features/Workout/WorkoutViewModel.swift` — added `weekSummaryByDate`, `loadWeekSummary`, `daySummary(for:)`; `onAppear` now loads it alongside everything else.
- `apps/ios/Thryve/Features/Workout/WorkoutView.swift` — `dayChip` renders real status via a new `dayStatusIndicator` (moon / filled dot / outlined dot).
- `apps/ios/ThryveTests/WorkoutViewModelTests.swift` — `FakeWorkoutSessionRepository` gained `weekSummaryToReturn`/`shouldThrowOnWeekSummary`/`weekSummaryRequests`; 4 new tests.
- `apps/ios/ThryveTests/TodayExerciseListViewModelTests.swift`, `WorkoutLedgerViewModelTests.swift`, `WorkoutSessionDetailViewModelTests.swift` — their `FakeWorkoutSessionRepository`s gained a stub `fetchWeekSummary` to keep conforming to the updated protocol.

## Changelog

- Backend: `GET /workout-sessions/week-summary`, TDD'd red→green (146/146 e2e, up from 142/142; 10/10 unit unchanged)
- iOS: Weekly Calendar Strip now shows real per-day status; 142/142 total (4 new), run on a physical device

## Tests

- Backend: `146/146` e2e passing (`nx run backend:test-e2e`) + `10/10` unit passing. New coverage: distinguishes a rest day / a logged day / a scheduled-but-unlogged day in one range, an uncompleted session document isn't treated as logged, 400 when `to` precedes `from`, 400 for an invalid date value.
- iOS: `142/142` passing, **run on a physical device** — 4 new tests: `loadWeekSummary` requests exactly the current week's date range, `daySummary(for:)` returns the matching entry, `daySummary(for:)` is nil with no matching entry, a fetch failure degrades to an empty map (Criterion 3, no crash).

## Follow-ups

- **Epic 08 (Dashboard Health & Progress Widgets) is now functionally complete** — both stories implemented and tested end-to-end.
- **The third status-icon design gap needs explicit product sign-off** — flag this alongside 06-01's still-open Dashboard workout-name/category question and 07-01's derived-name choice when reviewing. If a real design exists for "scheduled, not yet done," this story's outlined-dot placeholder should be replaced with it.
- **Not yet checked off in `docs/plan/todo.md`** — needs the user's own live walkthrough: a week with a mix of rest days, a logged day, and an unlogged scheduled day, confirming all three render distinctly and correctly.
- **Checked off 2026-09-29** — live-verified by the user; the outlined dot for a scheduled-but-not-done day was approved (no change). Days became tappable in Story 08-03.
