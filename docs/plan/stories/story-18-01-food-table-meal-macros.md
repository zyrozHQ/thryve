# User Story: Food Table & Meal Macros

**Story ID:** STORY-18-01
**Epic:** [EPIC-18 — Diet Plan & Food Logging](../epics/epic-18-diet-plan-food-logging.md)
**Added:** 2026-11-25  
**Jira:** none yet

**As the** owner of Thryve, **I want** a food table with calories and macros for the foods I eat, and an endpoint that totals a list of foods, **so that** logging "2 dosa and sambar" gives reliable numbers without a paid AI service.

---

### **Overview & Context**

The backend half of food logging. The iPhone (18-05) turns a sentence into a list of `{ food, amount, unit }`; this story turns that list into kcal, protein, carbs, fat and fibre per item and in total, from a `foods` collection seeded from INDB (cooked Indian dishes) and USDA FoodData Central (basic foods). Spec: [`docs/spec/spec.md#18-01`](../../spec/spec.md#18-01--food-table--meal-macros).

* **Depends On:** None (first story of Epic 18)

---

### **Acceptance Criteria**

- [ ] **Criterion 1:** A `foods` collection holds, per food: name, aliases (e.g. "dosai", "plain dosa"), source (`indb` | `usda` | `custom`) with the source's code, nutrients **per 100 g** (kcal, protein, carbs, fat, fibre), named servings with their weight in grams (e.g. `dosa` 100 g, `bowl` 257 g, `cup`), a default serving, and a `needsReview` flag.
- [ ] **Criterion 2:** A seed script builds the table from a curated list (`dataset/diet/foods-curated.json`): INDB rows by food code from `dataset/Anuvaad_INDB_2024.11.xlsx`, USDA rows by FDC id through the API with `USDA_KEY`. Serving grams are derived as `serving kcal ÷ kcal per 100 g × 100`. Re-running it never overwrites a food edited by hand or added as `custom` (same rule as the exercise seed, 13-01).
- [ ] **Criterion 3:** The seed flags implausible rows instead of importing them silently (`needsReview: true`, listed in its output): a serving over 1,000 kcal, derived serving grams outside 10–1,000 g, or a missing serving unit (per-100 g values only).
- [ ] **Criterion 4:** The curated list covers the owner's plan: pesarattu, idli, plain/ragi/jowar dosa, phulka, upma, rice (white, red, millet), sambar, rasam, dal, poriyal, kootu, sundal, curd, buttermilk, milk, filter coffee with toned milk, whole egg, egg white, chicken breast, fish (mathi, ayala, seer), paneer, tofu, soya chunks, common fruits — at least 60 foods.
- [ ] **Criterion 5:** `POST /api/diet/calculate` takes `[{ food, amount, unit? }]` and returns each item matched to a food (by name or alias, case-insensitive) with its grams and nutrients, plus totals. A missing unit uses the food's default serving; `g` works for every food. An unmatched food or unit comes back as `unknown` with no numbers, and the other items still total.
- [ ] **Criterion 6:** Foods are listed and searchable (`GET /api/diet/foods?search=`) for the admin (18-03) and the iPhone's manual picker (18-05).

Story is only "Done" when every criterion above is true **on the live app** — not just tests passing in isolation.

---

### **Technical Notes & Dependencies**

* **Module:** new `diet` module (`foods` schema, repository, service, controller).
* **Matching:** exact name, then alias, then a normalised form (lower case, no punctuation, trailing "s" dropped). No fuzzy matching in this story; near-misses come back `unknown` and are fixed by adding an alias.
* **Seed:** `dataset/scripts/build_food_table.py` (standard library only) reads the curated list, the INDB XLSX and the USDA API, and writes raw rows to `dataset/diet/foods.json` (git-ignored); `pnpm run seed:foods` (`apps/backend/src/scripts/seed-foods.ts`) derives serving grams, flags and match keys (`food-seed.ts`, unit-tested) and upserts. Foods with hand-typed values are `source: custom`, `sourceCode: estimate`, flagged "estimated — check". `dataset/` stays uncommitted (owner decision).
* **Licences:** USDA data is public domain (credit FDC). INDB has no stated licence: keep the seeded data in the database only, never in a public repo.
* **Security:** app `X-API-Key` for reads and `calculate`; writes to foods are admin-only (18-03).

---

### **Tasks**

- [x] **Backend Task:** `foods` schema, repository, `GET /diet/foods`, `POST /diet/calculate` with matching and totals.
- [x] **Migration/Seed Task:** `dataset/diet/foods-curated.json` curated list; seed script for INDB + USDA with derived serving grams, outlier flags and hand-edit protection; `pnpm run seed:foods`.
- [x] **Testing Task:** e2e for calculate (default serving, grams, alias, unknown food, unknown unit, totals) and food search; unit tests for serving derivation and outlier rules.

---

### **Out of Scope**

* Editing foods (18-03).
* Fuzzy or AI matching on the backend.
* Barcode / packaged foods.
