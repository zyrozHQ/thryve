# User Story: Log Today's Food

**Story ID:** STORY-18-05
**Epic:** [EPIC-18 — Diet Plan & Food Logging](../epics/epic-18-diet-plan-food-logging.md)
**Added:** 2026-11-25  
**Jira:** none yet

**As the** owner of Thryve, **I want** to log each of today's meals — one tap when I ate the plan, or a sentence when I ate something else — **so that** I can see how much I actually ate against the plan.

---

### **Overview & Context**

Logging on the Diet tab, **today only**. Free text ("2 egg whites and 2 whole eggs with 2 dosa and sambar") is read by Apple's on-device model (Foundation Models framework, iOS 26+, Apple Intelligence on) into a list of foods; the backend (18-01) totals it from the food table. No paid AI service. Spec: [`docs/spec/spec.md#18-05`](../../spec/spec.md#18-05--log-todays-food).

* **Depends On:** [18-01](./story-18-01-food-table-meal-macros.md), [18-04](./story-18-04-diet-tab-ios.md)

---

### **Acceptance Criteria**

- [ ] **Criterion 1:** On today, each meal has **Ate as planned**: pick the option eaten (one tap when the meal has one option). The meal shows as done with that option's planned numbers.
- [ ] **Criterion 2:** Each meal also has **Log what I ate**: type or dictate a sentence. The on-device model turns it into items (`food`, `amount`, `unit`); the backend matches and totals them; a **review** screen lists each item with its grams, kcal and protein, where amounts and units can be changed and an item removed or a food picked from the table. **Save** records it.
- [ ] **Criterion 3:** An item the food table doesn't know is shown as **Not in food table** with no numbers; the meal still saves with the items it does know, and the name appears in the admin's Unknown list (18-03). When the food or an alias is added later, that log's totals include it.
- [ ] **Criterion 4:** **Add extra** logs food outside the plan's meals (an office tea and biscuit) the same way, as its own entry on today.
- [ ] **Criterion 5:** The day header shows **planned vs actual** kcal, protein, carbs and fat, and "N of M meals logged". A meal not logged by the end of the day stays not logged (no automatic "missed" sweep).
- [ ] **Criterion 6:** A logged meal can be changed or cleared **today**. Every other date is read-only: past dates show their logs and totals; the API rejects logging or changing a date that isn't today (`409`).
- [ ] **Criterion 7:** Without the on-device model (Apple Intelligence off, unsupported device or iOS below 26), **Log what I ate** opens the review screen empty with a **food search** to add items by hand. Nothing else changes.

Story is only "Done" when every criterion above is true **on the live app** — not just tests passing in isolation.

---

### **Technical Notes & Dependencies**

* **Backend:** `meal_logs` (`date`, `mealId` or `extra`, `kind: 'as_planned' | 'items'`, `optionLabel?`, copied meal name and planned numbers, `items[] { name, foodId?, amount, unit, grams? }`, `rawText?`). Item nutrients are computed **on read** from the food table, so a food added or corrected later flows into past logs — see the spec's open question. Endpoints: `PUT /api/diet/days/:date/meals/:mealId/log`, `DELETE` the same, `POST /api/diet/days/:date/extras`, `DELETE /api/diet/days/:date/extras/:id`; `date` must be today (`APP_TIMEZONE`).
* **iOS:** `import FoundationModels` behind `if #available(iOS 26, *)` (the app's minimum stays iOS 17) and `SystemLanguageModel.default.availability`; a `@Generable` struct for the item list so the model returns structure, not prose; it extracts foods and amounts only, never numbers.
* **Dictation:** the system keyboard's microphone; no extra work.

---

### **Tasks**

- [ ] **Backend Task:** `meal_logs` schema; log, clear, extras endpoints with the today-only rule; day endpoint returns logs and actual totals computed from the food table; unknown names feed 18-03.
- [ ] **iOS Task:** Ate as planned; Log what I ate (text field, on-device parsing, calculate, review screen with edit/remove/pick food, save); Add extra; planned vs actual header; clear/change today; fallback food search.
- [ ] **Testing Task:** backend e2e (today-only 409, as planned, items with unknowns, actual totals, later food addition resolves an unknown, extras); iOS view-model tests with a fake parser (parsed items → review → save, unknown item, fallback without the model).

---

### **Out of Scope**

* Logging past or future dates.
* Photo or barcode logging.
* The model estimating nutrition.
