# 05-01 — View & Select a Day on the Exercise Planner

## What was done

Opens Epic 05 (Weekly Exercise Planning) — the Refined Monolith Planner (`docs/spec/idea.md`), reached from the Progress tab's new "Exercise Planner" row as a pushed screen (not a tab switch), scoped to view/select only: adding, inline-editing, and deleting a day's exercises are Stories 05-02/05-03/05-04 and are explicitly not touched here.

**Backend** — new `PlannerModule` (`GET /planner/:day`). One `PlannerDay` document per weekday (collection `planner`), holding an ordered array of `PlannerEntry` subdocuments (`exerciseId`, `sets`, `reps`, `weight | null`, `addedAt`) — array order is display order, the "Ex 01"/"Ex 02" index badge is just each entry's 1-based position, computed client-side and never stored. A day with no document yet (every day, until Story 05-02 ships a write path) resolves to `{ day, exercises: [] }` rather than a 404 — Criterion 3's empty state is a `null` repository result, not a stored empty array. `PlannerService.findByDay` resolves each entry's `exerciseId` to its exercise's name/photo via `ExercisesRepository.findByIds` (now exported from `ExercisesModule` for this), and silently drops any entry whose exercise was since deleted rather than surfacing a broken card. `:day` is validated against the shared `DayOfWeek` enum via `ParseEnumPipe`, giving a consistent RFC 9457 400 for anything outside the 7-day taxonomy — matching the existing `bodyPart` validation pattern in `ExercisesController`.

**iOS** — `PlannerView`/`PlannerViewModel`: a single-select day-chip row (visually identical style to `HabitFormView`'s multi-select day chips, same `DayOfWeek.shortLabel`), a vertical list of `PlannerExerciseCard`s (photo banner, "EX 0N" badge, name, Sets/Reps/Weight stat grid — weight renders "—" when `null`, matching the add-exercise flow's documented placeholder), and an empty state for a day with nothing planned yet. Defaults to today's weekday on open (new `DayOfWeek.today` helper). Since this is a *pushed* screen off the Progress tab (not a tab root), it uses the standard system navigation bar/back button — `docs/spec/idea.md`'s "PLAN_MODE" badge renders as in-content chrome instead, distinct from how the tab-root screens (Library/Habits) roll their own custom header with the nav bar hidden.

## Affected files

- `apps/backend/src/modules/planner/schemas/planner-day.schema.ts` — new; `PlannerDay`/`PlannerEntry` schemas, reuses `DayOfWeek` from the habits module rather than redefining it.
- `apps/backend/src/modules/planner/dto/planner-day-response.dto.ts` — new; `PlannerDayResponseDto`/`PlannerEntryResponseDto`, `weight` always present (even `null`) unlike the omit-when-absent convention used for `imageUrl`.
- `apps/backend/src/modules/planner/planner.repository.ts` — new; `findByDay` returns `null` for an un-planned day.
- `apps/backend/src/modules/planner/planner.service.ts` — new; resolves entries to exercises, drops entries whose exercise no longer exists.
- `apps/backend/src/modules/planner/planner.controller.ts` — new; `GET /planner/:day`, `ParseEnumPipe(DayOfWeek)` on the path param.
- `apps/backend/src/modules/planner/planner.module.ts` — new; imports `ExercisesModule` for `ExercisesRepository`.
- `apps/backend/src/modules/exercises/exercises.module.ts` — now also exports `ExercisesRepository` (previously only `MongooseModule`), so `PlannerModule` can inject it directly.
- `apps/backend/src/app.module.ts` — registers `PlannerModule`.
- `apps/backend/test/planner.e2e-spec.ts` — new; 10 tests covering all 4 Acceptance Criteria + the Testing Task's "all 7 days" sweep.
- `apps/ios/Thryve/Models/Planner.swift` — new; `PlannerExercise`/`PlannerDay`, mirrors the backend DTOs.
- `apps/ios/Thryve/Models/Habit.swift` — added `DayOfWeek.today` (device-local current weekday).
- `apps/ios/Thryve/Core/Networking/Endpoint.swift` — added `.planner(day:)`.
- `apps/ios/Thryve/Data/Repositories/PlannerRepository.swift` — new; `APIPlannerRepository`.
- `apps/ios/Thryve/Features/Planner/PlannerViewModel.swift` — new.
- `apps/ios/Thryve/Features/Planner/PlannerView.swift` — new.
- `apps/ios/Thryve/Components/PlannerExerciseCard.swift` — new.
- `apps/ios/Thryve/Features/Progress/ProgressTabView.swift` — new "Exercise Planner" row (tools section) pushing `PlannerView`.
- `apps/ios/Thryve/App/AppEnvironment.swift` — added `plannerRepository`.
- `apps/ios/Thryve/App/AppRootView.swift` / `Core/Navigation/AppRootNavigation.swift` — thread `plannerRepository` down to `ProgressTabView`.
- `apps/ios/ThryveTests/PlannerViewModelTests.swift` — new; 5 tests (default day, load-on-appear, day-switch reload + highlight, same-day no-op, empty-day state).

## Changelog

- Backend: `PlannerModule` (`GET /planner/:day`), TDD'd red→green against 10 new e2e tests
- `ExercisesModule` exports `ExercisesRepository` for cross-module reuse (previously only `MongooseModule`)
- iOS: `PlannerView`/`PlannerViewModel`/`PlannerExerciseCard`, `APIPlannerRepository`, wired into the Progress tab as a pushed screen; 5 new `PlannerViewModelTests` written
- `DayOfWeek.today` added to the shared enum for the Planner's default-day behavior

## Tests

- Backend: `90/90` e2e passing (`nx run backend:test-e2e`, full suite — up from 80/80 at Story 04-03, 10 new) + `10/10` unit passing (`nx run backend:test`, unchanged)
- iOS: 5 new `PlannerViewModelTests` written; **compile-checked only** (`xcodebuild build-for-testing -destination 'generic/platform=iOS Simulator'` → `** TEST BUILD SUCCEEDED **`, scratch build dir removed after) — **not run, and no live on-device verification of any of the 4 Acceptance Criteria** — see Follow-ups

## Follow-ups

- **No live iOS verification yet — this story is NOT checked off in `docs/plan/todo.md` or its own story file.** The user took their iPhone with them for the day partway through this session and asked that work continue without waiting for approval, explicitly ruling out running the app today. All 4 Acceptance Criteria are UI-observable behavior (day-selector highlight/switch, card contents, empty state, Progress tab staying active) that can only be meaningfully confirmed live — a passing unit test or a clean compile doesn't stand in for that here, unlike Story 04-03's backend-only-value case.
- Next session (or later today, once the phone is back): run `pnpm run ios:run`, open the Progress tab → Exercise Planner, and walk all 4 Criteria — including at least one day with real seeded planner data, since the backend has no write endpoint yet (`PlannerDay` documents can currently only exist via direct DB insertion, e.g. through the e2e test's own fixture setup, until Story 05-02 ships `POST`/add-exercise support). Then run the real on-device `xcodebuild test` per this project's usual convention and get the actual pass count.
- Once live-verified: check this story's Acceptance Criteria/Tasks boxes, check its box in `docs/plan/todo.md`, advance the Execution Status block, and update `README.md`'s Progress section — none of that was done yet, on purpose.
- **Checked off 2026-09-29** — live-verified by the user on a physical iPhone via `docs/plan/verification-checklist.md` (all of Epic 05).
