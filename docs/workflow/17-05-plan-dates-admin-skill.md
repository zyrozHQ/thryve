# 17-05 — Plan Dates from the Admin App and the Coach Skill

> **Status:** done — live-verified 2026-11-18 by the owner (admin Calendar on the Local instance, and `/recommend-exercise` against Local).

## What was done
**Backend:** `GET /planner/dates?from=&to=` lists each date (inclusive, at most 93 days) as `{ date, day, isOneTime, exerciseCount }`. The literal `planner/dates` is matched before the weekly `planner/:day` because its controller is registered first; a test confirms the weekly route still works.

**Admin** (`apps/admin`)
- The planner hooks and components now take a `PlanTarget` (a weekday or a date), so the weekly Planner and the new Calendar share `PlannerEntryCard` and `ExercisePicker`. Every change invalidates all `['planner']` queries, because a weekly change shows through dates without a one-time plan.
- **Calendar** (nav → Calendar, `/calendar`): 13 week rows from this Monday. Each day shows its count or "Rest", plus "one-time". Clicking a date opens its editor:
  - One-time / Weekly plan label
  - add, edit, remove
  - **Reset to weekly plan**, with an inline confirmation
  - **Move to date**
  - past dates read-only

**Coach skill** (`.claude/skills/recommend-exercise`)
- `planner_sync.py` gains:
  - `show-dates START END`
  - `apply-dates --plan {date: [...]}` (one `PUT` per date, `--dry-run`, keeps a weight the date already shows)
  - `reset-dates`
- `SKILL.md`: the coach now writes **dated one-time plans and never the weekly plan**. `week` asks for the week's office and trip days and plans all 7 dates; `today` writes today's date.
- The memory note about the skill's planner sync is updated to match.

## Affected files
- Backend: `planner.service.ts` (`listRange`), `planner-dates.controller.ts`, `dto/set-dated-plan.dto.ts`; `test/planner-dates.e2e-spec.ts` (+9).
- Admin: `features/planner/types.ts` (`PlanTarget`, `DatedPlan`, `DatedPlanSummary`), `api.ts`, `components/PlannerEntryCard.tsx` (`target`, `readOnly`), `components/ExercisePicker.tsx` (`target`), `PlannerPage.tsx`, new `CalendarPage.tsx` + `CalendarPage.test.tsx` (7 tests), `routes/AppRoutes.tsx`, `routes/AppLayout.tsx`, `test/fakeApi.ts` (dated endpoints).
- Skill: `scripts/planner_sync.py`, `SKILL.md`.

## Changelog
- Backend tests first: red (3 listing tests; the rejection cases already passed through the weekly route's 400), then green.
- Admin tests first (red: module missing), then the Calendar; type-check and lint clean.
- Skill script verified against the local backend on far-future dates (2027-01-04/05): dry run, write, a repeat showing "no change", `show-dates`, `reset-dates`, and the server rejecting a past date. Cleaned up afterwards.
- While stopping a stuck e2e run, the local backend process was killed by mistake (it had restarted under a new PID); restarted it.

## Tests
- Backend e2e 389/389, but see the follow-up; admin 71/71 (Vitest).

## Follow-ups
- **Intermittent backend e2e failures (2026-11-18):** different, unrelated older tests failed once each across runs:
  - habits due list
  - exercises Yoga filter
  - habits PATCH validation
  - two API-key tests that hit Jest's 30 s timeout

  Each passed on rerun. This is likely load from the local backend, Xcode and the dev tunnel running alongside the in-memory MongoDB, but it isn't confirmed. Investigate before relying on single green runs.
- The skill can write to production only after this backend is deployed.
