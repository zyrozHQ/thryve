# 18-01 — Food Table & Meal Macros

> **Status:** built test-first and committed 2026-11-25 while the owner was away (autopilot run for Epics 18–19, owner's instruction to commit each story). **Live check pending** — the owner checks the Diet tab end to end once 18-04/18-05 are in. The dev database (Atlas, `localhost` db) is seeded; production is untouched.

## What was done
- New `diet` backend module with a `foods` collection: name, aliases, `matchKeys`, source (`indb` / `usda` / `custom`) + code, nutrients per 100 g (kcal, protein, carbs, fat, fibre), named servings with grams, default serving, `needsReview` + reasons, `editedFields`, soft delete.
- `POST /api/diet/calculate` takes `[{ food, amount, unit? }]` and returns each item matched (name → alias → normalised form; last word de-pluralised) with grams and nutrients, plus totals. No unit or `piece` = the default serving; `g` (and `ml`, treated as grams) works for every food; unknown food or unit → `unknown` with a reason and no numbers; hidden foods never match.
- `GET /api/diet/foods?search=&limit=` searches name and aliases.
- Seed: `dataset/scripts/build_food_table.py` (stdlib only) reads `dataset/diet/foods-curated.json` (72 foods from the owner's plan), INDB codes from `dataset/Anuvaad_INDB_2024.11.xlsx`, USDA FDC ids through the API (`USDA_KEY`), and typed estimates; writes raw rows to `dataset/diet/foods.json` (git-ignored). `pnpm run seed:foods` derives INDB serving grams (`serving kcal ÷ kcal/100 g × 100`), flags outliers (> 1,000 kcal serving, grams outside 10–1,000, no serving, estimates), builds match keys and upserts by name, keeping `editedFields` and never touching `custom` foods.
- Seeded the dev database: 72 foods (44 INDB, 22 USDA, 6 estimates); 7 flagged for review — Ragi dosa, Paneer, Paneer bhurji, Soya chunks, Filter coffee with toned milk, Green tea (estimates) and Tandoori chicken (INDB serving is a whole chicken, 2,092 kcal).

## Affected files
- `apps/backend/src/modules/diet/` — `diet.module.ts`, `schemas/food.schema.ts`, `foods.repository.ts`, `foods.service.ts`, `foods.controller.ts`, `food-matching.ts` (+ spec), `food-seed.ts` (+ spec), `dto/calculate.dto.ts`, `dto/food-response.dto.ts`, `dto/list-foods-query.dto.ts`
- `apps/backend/src/scripts/seed-foods.ts` — seed with hand-edit protection
- `apps/backend/src/app.module.ts` — registers `DietModule`
- `apps/backend/test/diet-foods.e2e-spec.ts` — 8 cases
- `package.json` — `seed:foods`
- `.gitignore` — INDB file and `dataset/diet/foods.json`
- Uncommitted by owner decision (`dataset/`): `dataset/scripts/build_food_table.py`, `dataset/diet/foods-curated.json`

## Changelog
- Unit tests (seed derivation, flags, matching, units) and e2e (calculate, search, seed protection) written first; red.
- Implemented the module, seed and builder; Mongoose 9's `QueryFilter` (not `FilterQuery`).
- Built and seeded the dev food table; spot-checked a typed meal against it (2 egg whites 34 kcal / 7.2 g, 2 whole eggs 143 / 12.6, 2 dosa 274 / 7.4, 1 cup sambar 233 / 8).

## Tests
- Backend unit 75/75 (+34 incl. the new diet specs), backend e2e 406/406 (+8). Lint: 0 errors.

## Follow-ups
- INDB's dosa is ~36 g and idli was set to 40 g: adjust home portions in the admin (18-03) after the first week.
- 7 foods need review in the admin (18-03 Needs review filter).
- Production: run the builder + `seed:foods` against production when Epic 18 is deployed.
