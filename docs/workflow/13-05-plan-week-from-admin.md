# 13-05 — Plan the Week from Admin

## What was done
Adds a Planner page to the admin that shows Monday–Sunday with each day's exercises (name, image, sets/reps/weight), using the same planner endpoints as the iPhone app. No new backend endpoints: the admin key is accepted by app endpoints since 13-01.
- **Add:** a catalog picker with search and body-part filter appends an exercise with 3 sets / 10 reps / no weight. An exercise already on that day shows "Already in <Day>'s plan" and can't be added again (the backend's 409 is the backstop).
- **Edit / remove:** sets, reps and weight are edited inline with the app's validation; an entry can be removed from a day.

## Affected files
- `apps/admin/src/features/planner/PlannerPage.tsx`, `api.ts`, `types.ts` — new.
- `apps/admin/src/features/planner/components/ExercisePicker.tsx`, `PlannerEntryCard.tsx` — new.
- `apps/admin/src/routes/AppLayout.tsx`, `AppRoutes.tsx` — Planner nav entry and route.

## Changelog
- Wrote failing web tests for add, duplicate, inline edit and delete, then built the page, picker and entry card.

## Tests
- Part of the combined commit `3b4a72b` (`268/268` e2e, `41/41` unit, `47/47` admin).
- This story's share: 6 in `PlannerPage.test.tsx`.
- Live-verified by the user on 2026-10-18.

## Follow-ups
- 14-01 (Clone a Day's Plan) has an admin part that builds on this page.
