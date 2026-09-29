# 08-03 — Tap a Calendar Day to View Its Workout

## What was done

A new story, requested and designed with the user on 2026-09-29: the Dashboard's Weekly Calendar Strip (Story 08-02) was display-only; its days are now tappable. Spec: `docs/spec/spec.md#08-03`; the user picked every behaviour in a short Q&A (past days show planned exercises **with that day's DONE status**, tapping an exercise opens its detail, a past day's selfie is shown).

**The interaction went through two quick revisions on the phone:**
1. First build: tapping a day *opened* that day's workout list. → The user wanted the tap to change the Dashboard below instead.
2. Second build: tapping *selected* the day and switched everything that follows the Dashboard's date (workout card, Daily Habits, and the Apple Health cards). → The user wanted **only the workout** to switch.
3. Final: tapping a day outlines it and switches **only the Current Workout card** — its title (TODAY'S / PAST / UPCOMING WORKOUT, or REST DAY), exercise count, and where VIEW WORKOUTS goes. The Apple Health cards and Daily Habits always stay on today. So the card has its own `selectedWorkoutDate` in `WorkoutViewModel`, separate from the `selectedDate` those sections use.

**VIEW WORKOUTS for another day opens a read-only Today's Exercise List** (the same screen, given a `date`): header PAST / UPCOMING WORKOUT with the date and "View only"; past days show a DONE ✓ / NOT DONE ✗ label per exercise (not tappable) and the day's selfie; future days show no status; no Mark as Done, no Selfie button, no Complete Workout (the view model's actions are all no-ops when read-only, not just hidden); tapping an exercise still opens its detail without an add button. Today behaves exactly as before.

**Backend:** `GET /workout-sessions/day/:date` returns any date's workout in the same shape as `GET /today` (weekday, isRestDay, Planner exercises merged with that date's done state, signed selfieUrl). `GET /today` now calls the same code with today's date. The date is validated twice — `YYYY-MM-DD` format via a param DTO, then impossible dates (e.g. 2026-02-30) via `parseDateString` — both 400 RFC 9457. Declared before `:id`.

**Known limitation (in the spec):** the Planner is a per-weekday template, not a history, so a past day shows the *current* plan for its weekday. Done status is that date's own record.

## Affected files

- `apps/backend/src/modules/workout-sessions/dto/workout-day-param.dto.ts` — new.
- `apps/backend/src/modules/workout-sessions/workout-sessions.controller.ts` — `GET day/:date`.
- `apps/backend/src/modules/workout-sessions/workout-sessions.service.ts` — `getDay(date)`; `getToday` delegates to it.
- `apps/backend/test/workout-sessions.e2e-spec.ts` — 8 new tests.
- `apps/ios/Thryve/Core/Networking/Endpoint.swift` — `.workoutDay(date:)`.
- `apps/ios/Thryve/Data/Repositories/WorkoutSessionRepository.swift` — `fetchDay(date:)`.
- `apps/ios/Thryve/Features/Workout/WorkoutViewModel.swift` — `selectedWorkoutDate`, `isWorkoutDayToday`, `selectDay`, `isSelected`; `todayWorkoutSession` → `dayWorkoutSession`, `loadTodayWorkoutSession` → `loadDayWorkoutSession`.
- `apps/ios/Thryve/Features/Workout/WorkoutView.swift` — day chips are buttons with a selected outline; card title/label/VIEW WORKOUTS follow the selected day; `Route.workoutDay(Date)`.
- `apps/ios/Thryve/Features/Workout/TodayExerciseListViewModel.swift` — optional `date`; `isReadOnly`, `showsDoneStatus`; fetches that date; actions no-op when read-only.
- `apps/ios/Thryve/Features/Workout/TodayExerciseListView.swift` — read-only header/subtitle, hides Selfie and Complete Workout, "Selfie from this day".
- `apps/ios/Thryve/Components/TodayExerciseRow.swift` — `isReadOnly` / `showsDoneStatus`; DONE / NOT DONE status label.
- `apps/ios/ThryveTests/TodayExerciseListViewModelTests.swift` (+7), `WorkoutViewModelTests.swift` (+4, fake `fetchDay`), and a `fetchDay` stub in the Ledger / Session Detail test fakes.
- Docs: `docs/spec/spec.md` (new section 08-03 + index row), `docs/spec/idea.md` (summary line), `docs/plan/stories/story-08-03-calendar-day-workout-view.md` (new), Epic 08 and `docs/plan/todo.md` entries.

## Changelog

- Spec + story written from the user's answers (past: planned + DONE status; exercise tap → detail; show past selfie)
- Backend e2e written first — red (8 failing), then `GET /workout-sessions/day/:date` to green
- iOS tests written first — red (missing `date`/`isReadOnly`/`fetchDay`), then the read-only list and tappable strip to green
- Revised twice on device per user feedback (tap selects instead of navigating; then only the workout card switches)
- Live-verified by the user on a physical iPhone

## Tests

- Backend: `167/167` e2e (8 new: past day's done status + signed selfie; future day none done, no selfie; rest day; today's date equals `GET /today`; 400 for `not-a-date`, `2026-13-01`, `2026-02-30`, `2026-9-1`) + unit, lint, build green. One run hit the known `MongoMemoryServer` startup flake; the re-run passed.
- iOS: `212/212` on a physical device (up from 201) — `TodayExerciseListViewModelTests` +7 (only today is interactive; another day loads that date; today-as-a-date loads today; weekday from the date; read-only ignores every action; done status for today/past but not future; past selfie shown), `WorkoutViewModelTests` +4 (selecting another day shows that day's workout; only the workout switches — health and habits untouched; selecting today loads today's; only the selected day is marked selected).

## Follow-ups

- The 08-02 icon question (a distinct icon for missed past days) is still open.
- Swiping to other weeks is out of scope.
- The old dev-only previous-day navigator in the Apple Health section still moves the health cards and habits by day; it's independent of the strip selection.
