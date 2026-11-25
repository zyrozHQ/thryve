# 19-03 — Goal & Weekly Checkpoints

> **Status:** built test-first and committed 2026-11-25 during the Epics 18–19 autopilot run. Backend e2e and admin green; iOS compiled for the device with the new tests, **device run pending** (iPhone unreachable). **Live check pending.**

## What was done
- **Backend** — new `goals` module: one active goal (`startDate`, `startWeightKg`, `targetDate`, `targetWeightKg`, `weighInDay` default Wednesday, `checkpoints[]`). `PUT /api/admin/goal` (admin key) fills checkpoints in a straight line on every weigh-in day after the start up to the target date, plus the target date itself (for 25 Nov 110 kg → 12 Feb 98 kg: 2 Dec 108.9 kg … 10 Feb, 12 Feb 98 kg), or keeps checkpoints given explicitly; it sets the profile's goal weight. `GET /api/goal` returns the goal (or `null`) with `progress`: the latest weigh-in since the start, the checkpoint for it (the last one on or before it, else the start weight), `onTrack`, `behindKg` (0 when on track) and `daysLeft`. Target before start, weights out of range or an unknown weekday → 400.
- **Waist:** `PUT /weight-logs/today` takes optional `waistCm` (40–250); weight alone keeps today's earlier waist; responses include `waistCm` only when logged (older tests' exact shapes unchanged).
- **iPhone:** `WeightGoal` / `GoalRepository`; the Dashboard weight card draws the goal's target for each day of the range as a dashed line (interpolated between the start and checkpoints) and shows **ON TRACK** / **0.6 KG BEHIND** and "79 days to 98 kg". A weekly **weigh-in reminder** at 06:30 on the goal's weigh-in day (`weighin-weekly`, scheduled whenever the card loads with a goal; removed without one); its toggle sits on the Weight Log screen when there's a goal. The Weight Log takes an optional **waist (cm)** with today's weight and shows it.
- **Admin — Goal page:** start/target dates and weights + weigh-in day (**Save goal** refills the checkpoints), status ("0.5 kg behind", latest weigh-in vs target, days left), an SVG chart (targets dashed, logged weights solid), and a checkpoints table with editable targets next to logged weight (red when above target) and waist → **Save checkpoints**.

## Affected files
- Backend: `modules/goals/` (schema, DTOs, service with `straightLine`, controllers, module), `app.module.ts`, `modules/weight-logs/` (schema, DTO, response, controller, service, repository); `test/goal.e2e-spec.ts` (8 cases)
- iOS: `Models/Goal.swift`, `Data/Repositories/GoalRepository.swift` (repository, weigh-in reminder scheduler + settings, `GoalServices`), `Models/WeightLog.swift`, `Data/Repositories/WeightLogRepository.swift`, `Features/Workout/WeightTrendViewModel.swift`, `Components/WeightTrendCard.swift`, `Features/Progress/WeightLogViewModel.swift`, `WeightLogView.swift`, `ProgressTabView.swift`, `Features/Workout/WorkoutView.swift`, `Core/Navigation/AppRootNavigation.swift`, `App/AppEnvironment.swift`, `App/AppRootView.swift`, `Core/Networking/Endpoint.swift`; `ThryveTests/GoalTests.swift` (9 cases)
- Admin: `features/goal/GoalPage.tsx`, `Goal.test.tsx` (2 cases); routes and nav; `test/fakeApi.ts` (goal and weight-log routes)

## Changelog
- Backend e2e first (one test fix: today is a Wednesday, so a checkpoint fell on today — the test now picks a weigh-in day three days ahead); waist kept out of responses when empty so the 11-01/11-02 specs' exact shapes still hold.
- iOS tests first; `calendarWeekday` reused from the habit reminders.

## Tests
- Backend e2e 454/454 (+8), unit 75/75; admin 92/92 (+2); lint/typecheck clean. iOS build-for-testing green, device run pending.

## Follow-ups
- Load the owner's goal (110 kg on 25 Nov → 98 kg by 12 Feb, Wednesdays) through the coach skill (19-05).
