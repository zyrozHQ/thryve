# 19-04 — Cardio Entries in the Plan

> **Status:** built test-first and committed 2026-11-25 during the Epics 18–19 autopilot run. Backend e2e and admin green; iOS compiled for the device with the new tests, **device run pending**. **Live check pending.**

## What was done
- **Backend:** planner entries (weekly and dated) gain an optional `cardio` sub-document — `minutes` (1–300), `speedKmh`, `inclinePct` (0–30), `zone` (≤ 60 chars) and `intervals` (`rounds`, `workMinutes`, `workNote`, `restMinutes`, `restNote`). Responses add `kind: 'sets' | 'timed'` and, for timed entries, `cardio` (only the fields given) and a readable `summary` ("40 min · 5.5 km/h · 6% incline · Zone 2", "6 × (1 min 10–12% incline / 2 min easy) · 25 min · Intervals"). A timed entry is stored as **1 × minutes** for sets/reps, so an older app build (1.2.0) shows "1 × 40" (spec open question answered). `PUT /planner/dates/:date` takes `cardio` per exercise; `PATCH` on weekly and dated entries takes `cardio` (object makes it timed, `null` turns it back into sets). Clone (14-01), make recurring (17-04), copy-on-first-write and move (17-02) keep the cardio fields. Entries stored before 19-04 read as `sets`.
- **Admin planner** (weekly planner and the calendar's date editor share `PlannerEntryCard`): a timed entry shows its summary; **Edit** has a **Timed (cardio)** checkbox with Minutes, Speed, Incline, Zone and Rounds / Work (min) / Work note / Rest (min) / Rest note; only filled fields are sent; unticking sends `cardio: null` with sets/reps.
- **iPhone:** `PlannerExercise` / `TodayWorkoutExercise` decode `kind` and `summary`; today's workout card and the planner card show **CARDIO** with the summary instead of sets/reps/weight; timed entries aren't edited on the phone (admin and coach only). Marking done is unchanged.

## Affected files
- Backend: `modules/planner/schemas/planner-day.schema.ts` (`Cardio`, `CardioIntervals`), `dto/update-planner-exercise.dto.ts` (`CardioDto`, `cleanCardio`, `cardioSummary`), `dto/set-dated-plan.dto.ts`, `dto/planner-day-response.dto.ts`, `planner.service.ts` (copies, `normaliseUpdate`), `planner.repository.ts`, `dated-plans.repository.ts`; `test/planner-cardio.e2e-spec.ts` (6 cases)
- Admin: `features/planner/types.ts`, `components/PlannerEntryCard.tsx`, `PlannerCardio.test.tsx` (4 cases); `test/fakeApi.ts`
- iOS: `Models/Planner.swift`, `Models/WorkoutSession.swift`, `Components/TodayExerciseRow.swift`, `Components/PlannerExerciseCard.swift`; `ThryveTests/CardioEntryTests.swift` (3 cases)

## Changelog
- Backend e2e first (status codes corrected: make-recurring and move are 200), then schema, DTOs, response and copy paths; admin tests first, then the card; iOS decoding tests first, then the display.

## Tests
- Backend e2e 460/460 (+6), unit 75/75; admin 96/96 (+4); lint/typecheck clean. iOS build-for-testing green, device run pending.

## Follow-ups
- The coach skill writes timed entries (19-05).
