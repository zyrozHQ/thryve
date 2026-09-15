# 03-01 — Create a New Habit

## What was done

Built the Edit Existing form in create mode — the first Habit Management feature (**Epic 03**, first story) — plus, driven by two live-testing follow-ups, a meaningful chunk of Story 03-04 (View Habits List) landed early alongside it.

The backend got its first `HabitsModule`: schema (`name`, `icon`/`repeat` enums, optional `selectedDays`, `timeOfDay`, `remindersEnabled`, `remindBeforeMinutes`), `CreateHabitDto` with conditional validation (`selectedDays` required with ≥1 entry only when `repeat === 'specificDays'`, ignored server-side for a Daily habit), and `POST /habits`. The iOS side got a full create-mode form (`HabitFormView`/`HabitFormViewModel`) — 6-icon grid, Daily/Specific Days segmented control with a day-chip multi-select, a native time picker, and a Reminders toggle + dropdown that disables when notifications are off — plus a minimal `HabitsView` list to prove habits actually appear after saving.

Two live-verification rounds then expanded scope:
1. **The list didn't survive an app relaunch.** Habits were only held in `HabitsViewModel`'s in-memory array — real, but never re-fetched. Rather than defer this to Story 03-04, `GET /habits` (that story's own Backend Task) was pulled forward, along with a `streak` field on `HabitResponseDto` stubbed at 0 (Epic 04's job to calculate for real) and an iOS `fetchHabits()`/`onAppear()` wire-up.
2. **The user supplied a real design reference** (`docs/ui/HabbitList.html`) and asked for the list page redesigned to match. This pulled forward the rest of Story 03-04's visual scope too: `HabitRowCard` (full-bleed 180pt rows, the habit's icon bled off the trailing edge at 10% opacity, `STREAK: N DAYS`/name/schedule text), an empty state, and a bottom-right floating **+** button — deliberately *not* porting the mockup's colored underline bar per row (confirmed decorative and dropped in spec step 08, the same call Library made for its own mockup's per-category coloring). A follow-up request then aligned the header to `LibraryView`'s plain wordmark-only treatment (no bell/border) for cross-tab consistency, dropping an initial bell-icon addition that had been ported too literally from the mockup.

Story 03-04 itself is now down to just Criterion 5 (row tap → Edit Existing pre-filled) and its own iOS Task's edit-navigation half — both blocked on Story 03-02 (edit mode) not existing yet.

## Affected files

- `apps/backend/src/modules/habits/schemas/habit.schema.ts` — new; `Habit`/`HabitIcon`/`HabitRepeat`/`DayOfWeek`/`REMIND_BEFORE_MINUTES_OPTIONS`. No `deletedAt` — habits are deliberately hard-deleted (Story 03-03), unlike this repo's usual soft-delete convention; documented directly on the schema per that story's own note.
- `apps/backend/src/modules/habits/dto/create-habit.dto.ts` — new; `@ValidateIf` conditional `selectedDays` validation.
- `apps/backend/src/modules/habits/dto/habit-response.dto.ts` — new; `selectedDays` omitted when absent (same "genuinely absent" convention as `ExerciseResponseDto`), `streak` stubbed at 0.
- `apps/backend/src/modules/habits/habits.repository.ts` / `.service.ts` / `.controller.ts` / `.module.ts` — new; `create` + `findAll` (`POST /habits`, `GET /habits`, plain array — no pagination, unlike `GET /exercises`, since a personal habit list has no realistic case for it).
- `apps/backend/src/app.module.ts` — registers `HabitsModule`.
- `apps/backend/test/habits.e2e-spec.ts` — new; 14 tests (create success × 2 repeat modes, defaults, explicit reminders, stray-`selectedDays`-on-Daily ignored, 6 validation-failure cases, `GET /habits` empty + populated with streak stub).
- `apps/ios/Thryve/Models/Habit.swift` — new; `HabitIcon`/`HabitRepeat`/`DayOfWeek`/`CreateHabitRequest`/`Habit` mirroring the backend DTOs (`repeat` is backtick-escaped, not renamed, to keep it a literal JSON-field match).
- `apps/ios/Thryve/Core/Networking/Endpoint.swift` — `createHabit`/`habits` endpoints.
- `apps/ios/Thryve/Data/Repositories/HabitRepository.swift` — new; `createHabit`/`fetchHabits`.
- `apps/ios/Thryve/Features/Habits/HabitFormViewModel.swift` / `HabitFormView.swift` — new; the create-mode form (named generically — Story 03-02 extends the same files for edit mode, not new ones).
- `apps/ios/Thryve/Features/Habits/HabitsViewModel.swift` / `HabitsView.swift` — rewritten from the Story 00-04 placeholder; fetch-on-appear, create-form navigation, floating **+**.
- `apps/ios/Thryve/Components/HabitRowCard.swift` — new; the icon-bleed row card, shared-pattern sibling to `ExerciseRowCard`.
- `apps/ios/Thryve/App/AppEnvironment.swift` / `AppRootView.swift` / `Core/Navigation/AppRootNavigation.swift` — thread `HabitRepository` through to the Habits tab.
- `apps/ios/ThryveTests/HabitFormViewModelTests.swift` — new; 11 tests (validation, day toggling, reminders-disable, save success/failure/no-op, Daily never sends `selectedDays`).
- `apps/ios/ThryveTests/HabitsViewModelTests.swift` — new; 6 tests (initial state, create-form visibility, append-on-create, fetch-on-appear success/failure).
- `docs/ui/HabbitList.html` — new; the user-supplied design reference for the Icon-Anchored List.
- `docs/plan/stories/story-03-01-create-habit.md` — all Criteria/Tasks checked, `GET /habits` added to Technical Notes, Criterion 7 annotated with the persistence pull-forward.
- `docs/plan/stories/story-03-04-view-habits-list.md` — Criteria 1–4 and their Backend/Testing Tasks marked done-via-pull-forward with notes; Criterion 5 and the edit-navigation iOS Task left open, blocked on Story 03-02.

## Changelog

- Backend: `HabitsModule` (schema, DTOs, repository/service/controller) TDD'd against 12 new `POST /habits` e2e tests
- iOS: create-mode Edit Existing form + a minimal Habits list, TDD'd against 17 new XCTests
- User follow-up 1: list didn't persist across relaunch → `GET /habits` + `streak` stub added (backend TDD'd with 2 more e2e tests; iOS wired via `fetchHabits`/`onAppear`)
- User follow-up 2: redesigned the list against `docs/ui/HabbitList.html` — `HabitRowCard`, empty state, floating **+**, colored-underline-bar deliberately dropped
- User follow-up 3: aligned the header to `LibraryView`'s plain wordmark (dropped an over-literal bell-icon port)
- Ran the full iOS suite (55/55) and backend suite (39/39 e2e + lint + build) after each round; live-verified on a connected physical iPhone against real MongoDB Atlas via the user's dev tunnel, with the user confirming both the create flow and the redesigned list

## Tests

- Backend: `39/39` e2e passing (`nx run backend:test-e2e -- --testPathPattern=habits` → 14/14 for this module) + `nx run-many -t lint test test-e2e build -p backend` all green
- iOS: `55/55` XCTests passing on a connected physical iPhone (17 new: 11 `HabitFormViewModelTests` + 6 `HabitsViewModelTests`), live-verified on-device by the user

## Follow-ups

- Story 03-04's remaining scope is now just Criterion 5 (row tap → Edit Existing pre-filled) — blocked on Story 03-02 building edit mode first.
- Real per-day streak calculation is Epic 04's job (`docs/spec/spec.md#07`) — `streak` stays a hardcoded 0 from the backend until then.
- The Habits tab header's bell icon (present in both `docs/ui/HabbitList.html` and the earlier `docs/ui/library.html`) was deliberately dropped for cross-tab consistency with `LibraryView`'s existing plain-wordmark header — worth a single pass later if a real notifications feature (Epic 10) ever wants a place to live.
- `apps/ios/.env`'s dependency on an external dev tunnel (rather than the documented LAN-IP convention) is still unresolved — flagged already in the 02-03 workflow log; the tunnel dropped and had to be manually restarted twice during this story's live verification.
