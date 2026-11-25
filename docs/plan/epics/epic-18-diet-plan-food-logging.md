# Epic: Diet Plan & Food Logging

**Epic Goal:** Follow a diet plan in the app and log what was actually eaten. A new **Diet** tab shows any day's meals (past, today, future). Only today can be logged: one tap for "as planned", or a free-text sentence that the iPhone's on-device model turns into foods and the backend turns into calories and macros from its own food table.

---

### Overview & Context

Added 2026-11-25, from the owner's 11-week fat-loss plan (25 Nov 2026 – 12 Feb 2027: about 2,000 kcal and 120–130 g protein a day, a fixed meal pattern with vegetarian and non-vegetarian options, food rules from a lab report). Thryve had no nutrition features.

The owner's decisions (2026-11-25):
- **Planning happens outside the phone.** The diet plan, foods and food rules are written by Claude (the coach skill) and the admin app; the iPhone is the tracker.
- **A new Diet tab** next to Habits, with a top control to move between dates. **Today** can be logged; every other date is **read-only** (past: what was logged; future: the plan, for errands and prep).
- **No paid AI service.** Free-text logging ("2 egg whites, 2 whole eggs, 2 dosa and sambar") is read by **Apple's on-device model** (Foundation Models framework) into a list of foods; the **backend** does all the maths from its food table. The model never estimates numbers.
- **The food table is seeded from free sources:** the **Indian Nutrient Databank** (INDB, Anuvaad, 1,014 cooked Indian dishes, `dataset/Anuvaad_INDB_2024.11.xlsx`, kept private: no stated licence) and **USDA FoodData Central** (public domain; `USDA_KEY` in `apps/backend/.env`) for basic foods (egg white, raw egg, chicken, fish, paneer, curd, milk, fruit). About 60–100 foods, not the whole databases.
- Photo-based estimates were considered and dropped (no paid API).

Spec: [`docs/spec/spec.md#18-01`](../../spec/spec.md#18-01--food-table--meal-macros) through [`#18-06`](../../spec/spec.md#18-06--coach-skill-writes-the-diet-plan-and-foods).

* **Execution Order:** Epic 18 — see `docs/plan/todo.md`
* **Jira:** none yet
* **Depends On:** Epic 00 (app shell, tab bar), Epic 10 (local notifications), Epic 13 (admin app)

---

### Scope

- Food table with servings, aliases and sources; seed from INDB + USDA with outlier flags; meal maths endpoint (18-01)
- Diet plan: default day, weekday and date overrides, meals with options and prep notes, food rules (18-02)
- Edit the diet plan, food rules and foods in the admin app, including unknown foods from logs (18-03)
- Diet tab on the iPhone: date switcher, read-only days, meals, day totals, food rules, prep, meal reminders (18-04)
- Log today's food: as planned, free text via the on-device model, review and save, extras (18-05)
- The coach skill writes the diet plan, food rules and foods (18-06)

---

### Stories in this Epic

- [ ] [STORY-18-01 — Food Table & Meal Macros](../stories/story-18-01-food-table-meal-macros.md)
- [ ] [STORY-18-02 — Diet Plan](../stories/story-18-02-diet-plan.md)
- [ ] [STORY-18-03 — Diet Plan & Foods in the Admin App](../stories/story-18-03-diet-plan-foods-admin.md)
- [ ] [STORY-18-04 — Diet Tab on the iPhone](../stories/story-18-04-diet-tab-ios.md)
- [ ] [STORY-18-05 — Log Today's Food](../stories/story-18-05-log-todays-food.md)
- [ ] [STORY-18-06 — Coach Skill Writes the Diet Plan and Foods](../stories/story-18-06-coach-skill-diet.md)

---

### Definition of Done

- [ ] Every story above is complete and its functionality is working on the live app (per each story's own Acceptance Criteria).
- [ ] The owner's 11-week plan (meals, options, food rules) is loaded and followed from the Diet tab for at least one full day, with that day's logged totals shown against the plan.

---

### Out of Scope

* Photo-based food recognition (needs a paid vision API).
* Barcode scanning of packaged foods (Open Food Facts) — a later story if wanted.
* Automatic weekly calorie adjustments ("lost under 0.5 kg for two weeks → cut 150 kcal").
* Micronutrient tracking in the app (the table stores what INDB/USDA provide, but only kcal, protein, carbs, fat and fibre are shown).
