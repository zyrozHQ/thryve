# 06-02 — Mark an Exercise Done / Undone

## What was done

The DONE/MARK AS DONE pill on Today's Exercise List — reversible any number of times, same day, and never affecting another exercise's state (`docs/spec/spec.md#06`).

**A real new data concept, distinct from the Planner:** the Planner (Epic 05) is a per-**weekday** template — "every Friday, do these exercises." Whether a specific exercise was actually completed has to be scoped to a per-**calendar-date** instance instead — "on 2026-09-25 (a Friday), which exercises got marked done" — otherwise marking Friday's squat done would stay done every future Friday forever. This story introduces that: a new `WorkoutSession` collection, one document per date (`YYYY-MM-DD`, same convention `HabitCompletion` already uses), holding the set of `exerciseId`s marked done that day.

**The `PATCH /workout-sessions/today/exercises/:exerciseId` endpoint only ever operates on the literal current date** — there is no `:date` param anywhere in this path, unlike the Planner's `:day`. That single design choice is what actually satisfies Criterion 4 ("locked once the day rolls over"): a past day's `WorkoutSession` document, once created, is structurally unreachable for further writes through this endpoint, full stop — no explicit boundary-date check was needed the way Epic 04's habit-completion endpoints needed one. "Idempotent toggle" in the story's own Technical Notes turned out to mean the request body carries the explicit target state (`{ isDone: boolean }`), not a stateless flip — setting `isDone: true` twice in a row is a genuine no-op the second time (`$addToSet` on the backend), which a real "toggle-with-no-body" endpoint couldn't have been.

**`GET /workout-sessions/today`'s response shape changed** from Story 06-01's `exerciseCount: number` to a full `exercises: TodayWorkoutExerciseResponseDto[]` array (each entry now carries `isDone`, merged from the new `WorkoutSession` lookup) — `exerciseCount` becomes redundant with `exercises.length`, so it was dropped rather than kept alongside a duplicate. This meant switching `WorkoutSessionsService` from injecting `PlannerRepository` (Story 06-01's choice, since only a raw count was needed) to `PlannerService` (needs the fully name/photo-resolved shape now) — `PlannerModule` exports both. On iOS, `TodayExerciseListViewModel` was switched from calling `PlannerRepository.fetchPlanner` directly to `WorkoutSessionRepository.fetchToday()` exclusively, since that response is now a strict superset of what the Planner call was providing (same resolved exercise data, plus real `isDone`).

## Affected files

- `apps/backend/src/modules/workout-sessions/schemas/workout-session.schema.ts` — new; one document per calendar date, `doneExerciseIds: string[]`.
- `apps/backend/src/modules/workout-sessions/workout-sessions.repository.ts` — new; `findDoneExerciseIds`, `setExerciseDone` (`$addToSet`/`$pull`).
- `apps/backend/src/modules/workout-sessions/dto/today-workout-session-response.dto.ts` — rewritten; `TodayWorkoutExerciseResponseDto extends PlannerEntryResponseDto` (adds `isDone`), `TodayWorkoutSessionResponseDto.exercises` replaces `exerciseCount`.
- `apps/backend/src/modules/workout-sessions/dto/update-workout-session-exercise.dto.ts` — new; `{ isDone: boolean }`.
- `apps/backend/src/modules/workout-sessions/workout-sessions.service.ts` — rewritten; now injects `PlannerService` (not `PlannerRepository`); added `setExerciseDone`.
- `apps/backend/src/modules/workout-sessions/workout-sessions.controller.ts` — added `PATCH today/exercises/:exerciseId`.
- `apps/backend/src/modules/workout-sessions/workout-sessions.module.ts` — registers the new `WorkoutSession` schema/repository.
- `apps/backend/src/modules/planner/planner.module.ts` — now also exports `PlannerService`.
- `apps/backend/test/workout-sessions.e2e-spec.ts` — rewritten; existing GET tests updated for the new response shape (now seed real `Exercise` documents, since resolution needs them); new `describe('PATCH ...')` block, 6 tests.
- `apps/ios/Thryve/Models/WorkoutSession.swift` — new `TodayWorkoutExercise` (with `isDone`); `TodayWorkoutSession.exercises` replaces `exerciseCount`; new `SetWorkoutExerciseDoneRequest`.
- `apps/ios/Thryve/Core/Networking/Endpoint.swift` — added `.setWorkoutExerciseDone(exerciseId:isDone:)`.
- `apps/ios/Thryve/Data/Repositories/WorkoutSessionRepository.swift` — added `setExerciseDone`.
- `apps/ios/Thryve/Features/Workout/TodayExerciseListViewModel.swift` — switched from `PlannerRepository` to `WorkoutSessionRepository`; added `toggleDone`/`togglingExerciseIds`.
- `apps/ios/Thryve/Features/Workout/TodayExerciseListView.swift` — init takes `workoutSessionRepository` (not `plannerRepository`); wires each row's toggle.
- `apps/ios/Thryve/Features/Workout/WorkoutView.swift` — dropped its now-unused `plannerRepository` param; `exerciseCount` reference updated to `exercises.count`.
- `apps/ios/Thryve/Core/Navigation/AppRootNavigation.swift` — `WorkoutView` no longer receives `plannerRepository`.
- `apps/ios/Thryve/Components/TodayExerciseRow.swift` — rewritten; real DONE/MARK AS DONE pill (was a static placeholder), `isToggling`/`onToggleDone`.
- `apps/ios/ThryveTests/WorkoutViewModelTests.swift` — `FakeWorkoutSessionRepository` updated for the new shape + `setExerciseDone`; all `exerciseCount` fixture usages converted to `exercises:` arrays.
- `apps/ios/ThryveTests/TodayExerciseListViewModelTests.swift` — rewritten against `WorkoutSessionRepository`; 5 new tests for the toggle (Criteria 1/2 + failure/no-op cases).

## Changelog

- Backend: `PATCH /workout-sessions/today/exercises/:exerciseId`, new `WorkoutSession` (per-date) collection; `GET /workout-sessions/today` now returns fully resolved exercises with real `isDone` instead of a bare count — 6 new e2e tests (112 → 118 total)
- iOS: `TodayExerciseRow`'s MARK AS DONE pill is now real/interactive; `TodayExerciseListViewModel` switched its data source from `PlannerRepository` to `WorkoutSessionRepository`; 5 new `TodayExerciseListViewModelTests`, `WorkoutViewModelTests` fixtures updated for the new response shape

## Tests

- Backend: `118/118` e2e passing (`nx run backend:test-e2e`, full suite — up from 112/112 at Story 06-01, 6 new) + `10/10` unit passing (unchanged)
- iOS: 5 new `TodayExerciseListViewModelTests`; **compile-checked only** (`xcodebuild build-for-testing -destination 'generic/platform=iOS Simulator'` → `** TEST BUILD SUCCEEDED **`) — **not run, no live on-device verification of any of the 4 Acceptance Criteria** — see Follow-ups

## Follow-ups

- **Process note:** like Story 05-03's `_id` retrofit, this story's backend tests and implementation landed close together rather than a strictly isolated red step for the new `PATCH` endpoint — the response-shape change (`exerciseCount` → `exercises[]`) meant the existing `GET` tests needed rewriting alongside the new ones before anything could compile/run meaningfully. All 118 tests do genuinely pass against the real implementation.
- **Same as every story today: no live iOS verification, not checked off anywhere.**
- Criterion 3 ("stays editable after Complete Workout has been tapped") has no real behavior to test yet — Story 06-05 (Complete Workout) doesn't exist. Trivially true today since nothing currently locks the list at all; revisit once 06-05 lands to make sure it doesn't accidentally introduce a lock this story's Criterion 3 explicitly forbids.
- Next live session: run `pnpm run ios:run`, add a couple of exercises to today's Planner day if empty, open Today's Exercise List, tap MARK AS DONE / DONE back and forth on one card, confirm a sibling card is unaffected. Then the real on-device `xcodebuild test` for the full suite.
- Once live-verified (05-01 through 06-02, all still open): check this story's box, advance `docs/plan/todo.md`'s Execution Status, update `README.md`'s Progress section. Story 06-01's flagged category/name product question is still open too — resolve that alongside this review.
- **Checked off 2026-09-29** — live-verified by the user on a physical iPhone via `docs/plan/verification-checklist.md` (completes Epic 06 with 06-04).
