# 19-06 — Steps Tick from Apple Health *(optional)*

> **Status:** built test-first and committed 2026-11-25 during the Epics 18–19 autopilot run (taken on because it was small). Backend e2e and admin green; iOS compiled for the device with the new tests, **device run pending**. **Live check pending** (needs a real step count).

## What was done
- **Backend:** habits gain an optional `healthLink` (`{ metric: 'steps', target }`, target 100–100,000); create / edit accept it, `null` removes it, an edit without it leaves it alone; responses include it only when set.
- **iPhone:** `HabitHealthLink` on `Habit`; `StepHabits` (pure): which not-yet-done linked habits today's steps have reached, and "7,420 / 10,000 steps". The Dashboard, after loading health and due habits for **today** with Apple Health sync on, marks those habits done (never unticks) and refreshes; each linked row shows its steps progress. No background ticking — it happens when the Dashboard loads or refreshes.
- **Admin:** the habit form's **Tick from Apple Health steps** checkbox with a **Steps target** (default 10,000); unticking an existing link sends `null`.

## Affected files
- Backend: `modules/habits/schemas/habit.schema.ts` (`HealthLink`), `dto/create-habit.dto.ts` (`HealthLinkDto`), `dto/habit-response.dto.ts`, `habits.service.ts`; `test/habits-health-link.e2e-spec.ts` (3 cases)
- iOS: `Models/Habit.swift` (`HabitHealthLink`, `StepHabits`), `Features/Workout/WorkoutViewModel.swift` (`tickStepHabits`, `stepsProgress`), `WorkoutView.swift`; `ThryveTests/StepHabitTests.swift` (3 cases)
- Admin: `features/habits/types.ts`, `HabitForm.tsx`, `Habits.test.tsx` (+2); `test/fakeApi.ts`

## Tests
- Backend e2e 463/463 (+3), unit 75/75; admin 98/98 (+2); lint/typecheck clean. iOS build-for-testing green, device run pending.

## Follow-ups
- The coach skill can set the link (19-05).
