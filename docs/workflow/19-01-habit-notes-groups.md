# 19-01 — Habit Notes & Groups

> **Status:** built test-first and committed 2026-11-25 during the Epics 18–19 autopilot run. Backend e2e green. iOS compiled for the device with the new tests; **device run pending** (iPhone unreachable). **Live check pending.**

## What was done
- **Backend:** `habits` gain `note` (optional, ≤ 60 characters, trimmed; `""`/`null` clears it) and `group` (`daily` | `supplements` | `health` | `other`, default `daily`). Create, edit, list, get and the due list return both; habits stored before 19-01 read as `daily` with `note: null`.
- **iPhone:** `HabitGroup`; `Habit.note` / `group` (decoded optionally, so an older backend reads as Daily); `HabitGrouping.groups` (Daily, Supplements, Health, Other — empty ones hidden — then One time) used by the **Habits list** (group headers replace the single list + "ONE TIME" header) and the **Dashboard's due list**; Dashboard rows read "Water — 3.5 L"; Habits list rows show the note under the schedule line. The habit form gets a **NOTE** field and a **GROUP** segmented picker (the form stays the fallback editor; 19-02 adds the admin).

## Affected files
- Backend: `modules/habits/schemas/habit.schema.ts` (`HabitGroup`, `note`, `group`), `dto/create-habit.dto.ts`, `dto/habit-response.dto.ts`, `habits.service.ts`; `test/habits-notes.e2e-spec.ts` (6 cases)
- iOS: `Models/Habit.swift` (`HabitGroup`, `HabitGrouping`, request fields), `Features/Habits/HabitsView.swift`, `HabitsViewModel.swift`, `HabitFormView.swift`, `HabitFormViewModel.swift`, `Components/HabitRowCard.swift`, `Features/Workout/WorkoutView.swift`; `ThryveTests/HabitNotesGroupsTests.swift` (5 cases)

## Changelog
- Backend e2e first (one test fix: the due list needs `?date=`), then the fields; iOS tests first, then model, grouping, views and form; device build green.

## Tests
- Backend e2e 441/441 (+6), unit 75/75, lint 0 errors. iOS: build-for-testing green, device run pending.

## Follow-ups
- Run the iOS suite on the iPhone.
