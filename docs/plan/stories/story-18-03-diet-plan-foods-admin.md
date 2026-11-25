# User Story: Diet Plan & Foods in the Admin App

**Story ID:** STORY-18-03
**Epic:** [EPIC-18 — Diet Plan & Food Logging](../epics/epic-18-diet-plan-food-logging.md)
**Added:** 2026-11-25  
**Jira:** none yet

**As the** owner of Thryve, **I want** to edit the diet plan, food rules and food table from the admin app, **so that** I can set up and adjust my diet from the laptop and fix foods the app doesn't know.

---

### **Overview & Context**

Admin screens for 18-01 and 18-02, in the same style as the exercise browser (13-02) and the planner/calendar (13-05, 17-05). Spec: [`docs/spec/spec.md#18-03`](../../spec/spec.md#18-03--diet-plan--foods-in-the-admin-app).

* **Depends On:** [18-01](./story-18-01-food-table-meal-macros.md), [18-02](./story-18-02-diet-plan.md)

---

### **Acceptance Criteria**

- [ ] **Criterion 1:** A **Diet** section in the admin nav with three pages: **Plan**, **Foods**, **Rules**.
- [ ] **Criterion 2:** **Plan** shows the default day and the seven weekdays (marked when a weekday has its own plan) and a calendar of dates with their source, like 17-05. Opening any of them shows a meal editor: add, edit, reorder by time and delete meals; add, edit and delete options; edit the prep note. A weekday or date without its own plan offers **Copy from default** to start one, and **Remove** to fall back.
- [ ] **Criterion 3:** **Foods** lists the food table with search, a **Needs review** filter (18-01's flags) and an **Unknown in logs** list (food names from logs that matched nothing, with how often they appeared, once 18-05 exists). Foods can be added (`custom`) and edited: name, aliases, nutrients per 100 g, servings and default serving. Adding an alias that matches an unknown name resolves it.
- [ ] **Criterion 4:** **Rules** edits the ordered list of food rules.
- [ ] **Criterion 5:** Edits made here are protected from a re-seed (18-01's hand-edit rule).

Story is only "Done" when every criterion above is true **on the live app** — not just tests passing in isolation.

---

### **Technical Notes & Dependencies**

* **API:** 18-01/18-02 endpoints plus admin food writes: `POST /api/admin/diet/foods`, `PATCH /api/admin/diet/foods/:id`, `GET /api/admin/diet/unknown-foods`.
* **Unknown foods:** aggregated from meal logs (18-05); until 18-05 ships the list is empty.

---

### **Tasks**

- [ ] **Backend Task:** admin food create/edit (records `editedFields`), unknown-foods aggregation.
- [ ] **Web Task:** Diet nav; Plan page (default, weekdays, calendar, meal editor); Foods page (list, search, filters, edit form, unknown list); Rules page.
- [ ] **Testing Task:** backend e2e for food writes and unknown aggregation; admin Vitest tests for the meal editor, food edit and rules.

---

### **Out of Scope**

* Bulk import of foods from a file in the admin (the seed script does that).
