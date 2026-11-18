# 17-04 — Make It Recurring

> **Status:** done — live-verified 2026-11-18 by the owner on the iPhone (local backend, dev database).

## What was done
**Workout**
- `POST /planner/dates/:date/make-recurring` (`{ day, mode: 'replace' | 'add' }`) copies a date's one-time plan into a weekday's weekly plan and returns `{ day, copied, skipped }`.
  - **Replace:** the weekday's plan becomes a copy of the list, with sets, reps and weight.
  - **Add:** appended, skipping exercises the weekday already has.
- Both modes skip exercises hidden since they were planned. The one-time plan stays on its date. A past date works (it's only read); a date without a one-time plan gives 404.
- iOS: date editor ⋯ → **Make it recurring…** opens a weekday picker (defaulting to the date's own weekday) and ADD TO / REPLACE buttons. The REPLACE text warns that every such weekday without its own plan changes, today included. The result shows as "Copied 2 exercises to FRIDAY's plan · skipped 1 (already there or hidden)".

**Habit**
- No backend change needed: `PATCH` with `repeat: daily` already drops the date. A past day with no record ends a streak, so the habit starts its streak from that point, and a tick from today is kept (streak 1). A test pins this behaviour.
- iOS: an existing one-time habit's form shows **MAKE IT RECURRING**, which switches the schedule to Daily (changeable to Specific Days before saving).

## Affected files
- Backend: `planner.repository.ts` (`replaceEntries`), `planner.service.ts` (`makeRecurring`), `planner-dates.controller.ts`, `dto/set-dated-plan.dto.ts` (`MakeRecurringDto`, `MakeRecurringResponseDto`); tests in `planner-dates.e2e-spec.ts` (+6) and `habits-one-time.e2e-spec.ts` (+1).
- iOS: `Models/Planner.swift`, `Core/Networking/Endpoint.swift`, `Data/Repositories/DatedPlanRepository.swift`, `Features/Planner/DatePlannerViewModel.swift`, `DatePlannerView.swift`, `Features/Habits/HabitFormViewModel.swift`, `HabitFormView.swift`; tests in `DatePlannerViewModelTests.swift` (+4) and `OneTimeHabitTests.swift` (+2).

## Changelog
- Backend tests first: 6 red (the habit test passed straight away, confirming no habit change was needed), then green.
- iOS tests first, then the implementation.

## Tests
- Backend e2e 380/380; iOS 272/272 on the iPhone.

## Follow-ups
- 14-01 (Clone a Day's Plan) can reuse `makeRecurring`'s add/skip logic for weekday-to-weekday copies.
