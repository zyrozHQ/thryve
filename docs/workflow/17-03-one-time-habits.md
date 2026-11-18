# 17-03 — One-time Habits

> **Status:** done — live-verified 2026-11-18 by the owner on the iPhone (local backend, dev database).

## What was done
**Backend**
- `HabitRepeat.Once` plus a `date` field. The DTO requires `date` for once; the service rejects past or impossible dates.
- The due list and the sweep include a one-time habit **only on its date**. The repository's `findDueOn` now takes the date.
- One-time habits have no streak: the API always returns `streak: 0`, not null, so older builds still decode.
- Switching to another schedule drops the date (`$unset`, the same way `selectedDays` is handled).
- Resending a one-time habit's **unchanged** past date is accepted, because the iPhone form resends every field. Changing to a past date is still rejected.
- **Changed after live testing (owner's request):** `GET /habits` leaves out a one-time habit once it's ticked off, or once its date has passed (done or missed). Its record, completion and that day's Dashboard row stay, and unticking it the same day brings it back.

**iOS**
- **Form:** Schedule gains **One time** with a date picker (today or later; an existing habit may keep its past date).
- **Habits list:** a **ONE TIME** group after the recurring habits, soonest first. Rows read "ONE TIME" with "SAT 21 NOV @ 08:00".
- **Dashboard row:** a calendar mark instead of the streak number. The optimistic streak nudge leaves one-time habits at 0.
- **Reminder:** one non-repeating notification on the date. It moves to the day before when the offset crosses midnight, and isn't scheduled once its time has passed.

## Affected files
- Backend: `habits/schemas/habit.schema.ts`, `dto/create-habit.dto.ts`, `dto/habit-response.dto.ts`, `habits.repository.ts`, `habits.service.ts`, `habit-sweep.service.ts`, `habit-streak.service.ts`; new `test/habits-one-time.e2e-spec.ts` (17 tests incl. 17-04's).
- iOS: `Models/Habit.swift`, `Features/Habits/HabitFormViewModel.swift`, `HabitFormView.swift`, `HabitsViewModel.swift`, `HabitsView.swift`, `HabitReminderSchedule.swift`, `Data/Repositories/HabitReminderScheduler.swift`, `Components/HabitRowCard.swift`, new `Components/HabitDateLabel.swift`, `Features/Workout/WorkoutView.swift`; new `ThryveTests/OneTimeHabitTests.swift`.
- Docs: `docs/spec/spec.md` §17-03 and the story (streak 0, list rule).

## Changelog
- Backend tests first: red (11 failing), then green. Then a red test for resending an unchanged past date, then green.
- iOS tests first, then the implementation; the device run needed a `reminders(for:)` call site changed to a closure for the new `now:` parameter.
- After the owner's live check: the "greyed past ones at the bottom" design was replaced by "drop it from the list once done or past" (backend filter + simpler iOS grouping), test-first.

## Tests
- Backend e2e 373/373; iOS 266/266 on the iPhone.

## Follow-ups
- **Deploy order:** the production 1.1.0 app can't decode `repeat: "once"`, so its Habits list would fail to load once one exists. Ship the backend and the new iOS build together, and create one-time habits only from the new build.
- Date ranges for one-time habits are out of scope.
