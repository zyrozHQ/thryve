# 04-01 — View Today's Due Habits on Dashboard

## What was done

First story of Epic 04 (Daily Habit Tracking) — the Dashboard's Daily Habits preview, per `docs/spec/spec.md#07`: the complete list of habits due today (not the Stitch mock's capped 1–2 rows), computed dynamically from each habit's `repeat`/`selectedDays` at request time, never pre-materialized or cached.

Backend: `GET /habits/due?date=YYYY-MM-DD` — a Mongo `$or` query (`repeat: 'daily'` OR `repeat: 'specificDays'` with `selectedDays` containing that date's weekday). Getting the weekday right needed care: `new Date('YYYY-MM-DD')` parses as UTC midnight, so `.getDay()` (which reads the server's local time zone) can report the *previous* day in any negative-UTC-offset zone — the service instead splits the string and constructs via `new Date(year, month, day)`, which builds a local-time date for the calendar day actually meant, independent of server time zone. The date is also round-trip-validated (`new Date`'s constructor silently rolls a bad day like Feb 30 over into March rather than erroring) so a malformed date is a real 400, not a silently-wrong due-list.

iOS: the "Dashboard" doesn't exist as a real screen yet (that's Epic 06/08's job) — the Daily Habits preview landed on `WorkoutView`, the placeholder screen that currently serves as the Workout tab's home, since that's genuinely where this content lives today per the epic's own dependency note (depends on Story 00-04's shell, not on Epic 06). Each due habit shows its name and (still-stubbed) streak; the toggle next to each is a static empty ring for now — Story 04-02 wires up actual check-off. Zero due habits shows a tappable "view your habits" link that switches to the Habits tab, which needed `AppRootNavigation`'s `TabView` to gain a `selection` binding (`AppTab` made `Hashable`) — the first time this app has needed programmatic tab switching.

## Affected files

- `apps/backend/src/modules/habits/dto/get-due-habits-query.dto.ts` — new; `date` validated as plain "YYYY-MM-DD" (not `@IsDateString()`, which also accepts full ISO datetimes/offsets we don't want).
- `apps/backend/src/modules/habits/habits.repository.ts` — `findDueOn(dayOfWeek)`.
- `apps/backend/src/modules/habits/habits.service.ts` — `findDue(dateStr)`: local-time-safe date parsing, round-trip validation, weekday → `DayOfWeek` mapping.
- `apps/backend/src/modules/habits/habits.controller.ts` — `GET /habits/due`, declared before `:id` (same ordering concern as `ExercisesController`'s `:id/related`).
- `apps/backend/test/habits.e2e-spec.ts` — 6 new tests (Daily+Specific Days due on a Monday, Specific Days excluded on a non-scheduled day, zero-due case, missing date, malformed format, well-formed-but-nonexistent calendar date).
- `apps/ios/Thryve/Core/Networking/Endpoint.swift` — `dueHabits(date:)`.
- `apps/ios/Thryve/Data/Repositories/HabitRepository.swift` — `fetchDueHabits(date:)`.
- `apps/ios/Thryve/Features/Workout/WorkoutViewModel.swift` — `dueHabits`/`isLoadingDueHabits`, `loadDueHabits()`, a combined `onAppear()` (health metrics + due habits together), date formatted as "yyyy-MM-dd".
- `apps/ios/Thryve/Features/Workout/WorkoutView.swift` — the Daily Habits preview section (row list, empty state), `onNavigateToHabits` closure.
- `apps/ios/Thryve/Core/Navigation/AppTab.swift` — now `Hashable` (needed for the `TabView` selection binding).
- `apps/ios/Thryve/Core/Navigation/AppRootNavigation.swift` — `@State private var selectedTab`, `TabView(selection:)`, wires `onNavigateToHabits: { selectedTab = .habits }` into `WorkoutView`.
- `apps/ios/ThryveTests/WorkoutViewModelTests.swift` — 5 new tests (populates from repository, fails silently to empty, sends the date in the right format, previous-day navigation reloads due habits, `onAppear` loads both health metrics and due habits); updated for the new `habitRepository` init parameter.
- `apps/ios/ThryveTests/HabitFormViewModelTests.swift` / `HabitsViewModelTests.swift` — `fetchDueHabits` stub added to their `FakeHabitRepository`s for protocol conformance.
- `docs/plan/stories/story-04-01-view-todays-due-habits.md` — all Criteria/Tasks checked; Criterion 3 annotated on the toggle being non-interactive until Story 04-02.
- `docs/plan/epics/epic-04-daily-habit-tracking.md` — Story 04-01 checked off.

## Changelog

- Backend: `GET /habits/due?date=`, TDD'd against 6 new e2e tests
- iOS: Daily Habits preview on `WorkoutView`, `AppRootNavigation` gains programmatic tab switching, TDD'd against 5 new XCTests
- Ran the full backend suite (58/58 e2e + lint + build) and iOS suite (71/71) after implementation; live-verified on a connected physical iPhone — user confirmed

## Tests

- Backend: `58/58` e2e passing (`nx run backend:test-e2e -- --testPathPattern=habits` → 32/32 for this module) + `nx run-many -t lint test test-e2e build -p backend` all green
- iOS: `71/71` XCTests passing on a connected physical iPhone (5 new `WorkoutViewModelTests`), live-verified on-device by the user

## Follow-ups

- The Daily Habits preview lives on `WorkoutView` (the Story 00-04 placeholder) rather than a real Dashboard — it'll need to move once Epic 06/08 builds the actual Dashboard with health cards/progress rings.
- The per-row toggle is purely visual (a static empty ring) — Story 04-02 makes it interactive.
- Streak is still the backend's hardcoded 0 (Epic 04's own Story 04-03 computes it for real) — the due-habit rows inherit that same stub from `HabitResponseDto`.
