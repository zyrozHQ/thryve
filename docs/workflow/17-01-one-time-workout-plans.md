# 17-01 — One-time Workout for a Date (backend)

> **Status:** done — live-verified 2026-11-18 by the owner on the iPhone against the local backend (dev database, via the dev tunnel). Not yet deployed to production.

## What was done
**Why:** the owner stopped training regularly (last session 12 Oct). Office days now change week to week, there's a 3-day family trip every two weeks, and training follows a rotation (Upper A → Lower A → Upper B → Lower B) rather than fixed weekdays. A plan that repeats by weekday can't describe those weeks. Decision (2026-11-18): keep the weekly layer as is and add a **one-time** layer keyed by calendar date (Epic 17).

**Model**
- New `dated_plans` collection: at most one document per date (`date` "YYYY-MM-DD", unique) holding the same entries as a weekly Planner day.
- A date's one-time plan **replaces** its weekday's plan for that date only. An existing but empty plan is an explicit rest day; no document means "follow the weekly plan".

**API** (`planner/dates/:date`, its own controller, registered before the weekly one)
- `GET` returns the effective plan: `{ date, day, isOneTime, exercises }`.
- `PUT` replaces the date's whole list.
- `DELETE` returns the date to its weekly plan; it's idempotent.
- No writes to past dates (400). An unknown or hidden exercise gives 404, a duplicate 400, and more than 30 exercises 400.

**Workout sessions:** today's workout, any day's workout, Mark as Done, Complete Workout and the week strip all use the effective plan for the date. Responses gain `isOneTime`, which older app builds ignore.

## Affected files
- `apps/backend/src/modules/planner/schemas/dated-plan.schema.ts`, `dated-plans.repository.ts`, `planner-dates.controller.ts`, `dto/set-dated-plan.dto.ts`, `dto/dated-plan-response.dto.ts`: new.
- `apps/backend/src/modules/planner/planner.service.ts`: `findForDate`, `setDatedPlan`, `deleteDatedPlan`, `restDaysFor`; entry resolution extracted into `resolveEntries`.
- `apps/backend/src/modules/planner/planner.module.ts`: registers the schema, repository and controller.
- `apps/backend/src/modules/workout-sessions/workout-sessions.service.ts`, `dto/today-workout-session-response.dto.ts`: date-aware plan; `isOneTime`; the unused `PlannerRepository` injection removed.
- `apps/backend/test/planner-dates.e2e-spec.ts`: new, 31 tests for this story.
- `apps/backend/test/habits.e2e-spec.ts`: a date bug in an existing streak test fixed (below).

## Changelog
- Wrote the tests first and confirmed red (every new test failing except two 404 cases, which passed only because the route didn't exist yet). Then built the schema, repository, service, controller and workout-session changes; all green.
- An existing test, "a Specific Days habit displays the minimum of its per-day streaks", failed on Wednesdays: its "last Wednesday" was today, and today's missed status doesn't count yet. It now picks days strictly before today. App code unchanged.
- Started `nx serve backend` (webpack build) to make sure the new schema boots. A schema that passed the tests once crashed the real server (05-01).

## Tests
- Backend e2e 344/344 at the end of this story; unit 41/41; lint 0 errors.

## Follow-ups
- Deploy to production together with the iOS build (see 17-03's follow-up about older apps and one-time habits).
- 16-06 (production catalog switch-over) is still paused, and production already shows Lyfta names and images. Verify its state before finishing it.
