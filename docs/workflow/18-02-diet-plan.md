# 18-02 — Diet Plan

> **Status:** built test-first and committed 2026-11-25 during the Epics 18–19 autopilot run. **Live check pending** (through the Diet tab, 18-04, and the admin, 18-03).

## What was done
- `diet_plans` collection with three layers — `default`, `weekday` (key `mon`…`sun`) and `date` (key `YYYY-MM-DD`), unique per kind/key — each a list of meals: time (`HH:mm`), name, 1–4 options (label, description, planned kcal/protein/carbs/fat) and an optional prep note. `diet_rules`: one ordered list of food rules.
- `GET /api/diet/days/:date` — the effective plan for any date (date > weekday > default; a higher layer replaces the whole day; `none` when nothing is set), meals sorted by time, planned totals from each meal's first option, and the **next day's** prep notes.
- `GET /api/diet/days?from=&to=` (≤ 93 days, `to` ≥ `from`) — each date's source, meal count and planned totals, for the admin calendar.
- `GET /api/diet/rules`.
- Admin (admin key): `GET /api/admin/diet/plans` (default, weekdays in Mon–Sun order, dates), `PUT /api/admin/diet/default`, `PUT|DELETE /api/admin/diet/weekdays/:day`, `PUT|DELETE /api/admin/diet/dates/:date` (DELETE → 204, 404 when absent), `PUT /api/admin/diet/rules`.
- Meal ids are stable: a meal sent back with its `id` keeps it (logs in 18-05 point at meal ids). Duplicate times, a meal without options, a bad time, negative numbers, an unknown weekday or an impossible date → 400. Past dates are writable from the admin (spec open question answered "yes": logs keep their own copies).

## Affected files
- `apps/backend/src/modules/diet/schemas/diet-plan.schema.ts` — `DietPlan`, `PlanMeal`, `MealOption`, `DietRules`
- `apps/backend/src/modules/diet/diet-plans.repository.ts`, `diet-plans.service.ts`, `diet-plans.controller.ts` (app + admin controllers)
- `apps/backend/src/modules/diet/dto/diet-plan.dto.ts`, `dto/diet-day-response.dto.ts`
- `apps/backend/src/modules/diet/diet.module.ts` — registers the plan schemas and controllers
- `apps/backend/test/diet-plan.e2e-spec.ts` — 12 cases

## Changelog
- E2e spec written before the implementation (not run red separately this time), then the schema, repository, service and controllers; all 12 passed on the first run with the rest of the suite.

## Tests
- Backend e2e 418/418 (+12), unit 75/75. Lint: 0 errors.

## Follow-ups
- Planned totals use each meal's first option; 18-05 switches a logged meal to the option eaten.
