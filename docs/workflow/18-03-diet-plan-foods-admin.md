# 18-03 — Diet Plan & Foods in the Admin App

> **Status:** built test-first and committed 2026-11-25 during the Epics 18–19 autopilot run. **Live check pending** (`nx serve admin` → Local → Diet).

## What was done
**Backend**
- `GET /api/admin/diet/foods?search=&needsReview=` (visible foods, alphabetical), `POST /api/admin/diet/foods` (always `source: custom`; duplicate name → 409; a default serving that isn't one of the servings → 400; defaults to the first serving), `PATCH /api/admin/diet/foods/:id` (any subset; edits to aliases / per-100 g / servings / default serving / needsReview are recorded in `editedFields` so a re-seed keeps them; match keys follow the name and aliases; `needsReview: false` clears the reasons), `GET /api/admin/diet/unknown-foods` (typed names in logs that match no food, most frequent first — adding an alias removes a name from the list).

**Admin app** — a **Diet** nav item with three tabs:
- **Plan**: Default day, Monday–Sunday ("· own plan" when set) and date plans (open any date). A weekday/date without its own plan says "<Tuesday> uses the default day." with **Copy from default** (copies meals without ids) or **Start empty**. The meal editor edits time, name, options (label, description, kcal, protein, carbs, fat; add/remove), prep note; add/remove meals; **Save <target>** (`PUT`) and **Remove plan** (`DELETE`, falls back).
- **Foods**: searchable table (source + code, per-100 g kcal and protein, servings with the default marked, review reasons), **Needs review only** filter, **Reviewed** and **Edit** per food, **Add food**, and an **Unknown in logs** list with "Add as a food" (prefills the name).
- **Rules**: edit, add, reorder (↑/↓), remove, **Save rules**.
- Editors remount by key from what's saved (no setState in effects); `apiPut` added to the client.

## Affected files
- Backend: `modules/diet/admin-foods.service.ts`, `admin-foods.controller.ts`, `dto/admin-food.dto.ts`, `diet.module.ts`; `test/diet-admin-foods.e2e-spec.ts` (8 cases)
- Admin: `core/api/client.ts` (`apiPut`), `routes/AppRoutes.tsx`, `routes/AppLayout.tsx` (Diet link), `features/diet/` — `types.ts`, `api.ts`, `DietNav.tsx`, `DietPlanPage.tsx` (+ `PlanEditor`), `MealEditor.tsx`, `FoodsPage.tsx`, `FoodForm.tsx`, `RulesPage.tsx`, `Diet.test.tsx` (9 cases); `test/fakeApi.ts` (diet routes, `puts`)

## Changelog
- Backend e2e first, then the endpoints (435/435). Admin tests first (fake diet API), then the pages; a lint pass replaced effect-driven state with keyed editors.

## Tests
- Backend e2e 435/435 (+8), unit 75/75; admin 85/85 (+9); admin lint and typecheck clean.

## Follow-ups
- Review the 7 flagged foods and home portion sizes (idli, dosa) in **Foods** during the live check.
