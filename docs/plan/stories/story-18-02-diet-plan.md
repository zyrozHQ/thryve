# User Story: Diet Plan

**Story ID:** STORY-18-02
**Epic:** [EPIC-18 — Diet Plan & Food Logging](../epics/epic-18-diet-plan-food-logging.md)
**Added:** 2026-11-25  
**Jira:** none yet

**As the** owner of Thryve, **I want** a diet plan stored in the backend — a normal day, changes for particular weekdays, and changes for particular dates — **so that** the app can show the right meals for any day.

---

### **Overview & Context**

Mirrors the workout planner's layering (weekly plan + one-time dated plans, Epic 17): a **default day** covers most days, a **weekday plan** replaces it on that weekday (e.g. fish at lunch on Tuesday and Friday), and a **date plan** replaces both on that date (Christmas, Pongal, the weekly treat meal). Spec: [`docs/spec/spec.md#18-02`](../../spec/spec.md#18-02--diet-plan).

* **Depends On:** None (independent of 18-01)

---

### **Acceptance Criteria**

- [ ] **Criterion 1:** A diet plan is a list of **meals**, each with a time (`HH:mm`), a name ("Breakfast"), one or more **options** (label such as "Vegetarian" / "Non-vegetarian", a description of what to eat, and planned kcal, protein, carbs, fat), and an optional **prep note** ("Soak black chana tonight").
- [ ] **Criterion 2:** There is one **default** plan, optional **weekday** plans and optional **date** plans. For any date, the effective plan is the date plan if there is one, else that weekday's plan, else the default. A weekday or date plan replaces the whole day (no merging).
- [ ] **Criterion 3:** `GET /api/diet/days/:date` returns the effective plan for any date — past, today or future — with its source (`default` | `weekday` | `date`), each meal's options, the day's planned totals (from the first option of each meal, or the option logged once 18-05 exists), and the **prep notes of the next day's meals**.
- [ ] **Criterion 4:** Write endpoints (admin key): `PUT /api/admin/diet/default`, `PUT /api/admin/diet/weekdays/:day`, `PUT /api/admin/diet/dates/:date`, and `DELETE` for weekday and date plans (falls back to the layer below). Validation: at least one option per meal, times unique within a day, numbers ≥ 0.
- [ ] **Criterion 5:** **Food rules** — a short ordered list of plain-text rules ("No added sugar in coffee or tea") — `GET /api/diet/rules`, `PUT /api/admin/diet/rules`.
- [ ] **Criterion 6:** `GET /api/diet/days?from=&to=` (≤ 93 days) lists each date's plan source and planned totals, for the admin calendar (18-03).

Story is only "Done" when every criterion above is true **on the live app** — not just tests passing in isolation.

---

### **Technical Notes & Dependencies**

* **Schema:** `diet_plans` with `kind: 'default' | 'weekday' | 'date'`, `day?`, `date?` (unique per kind/key), `meals[]` (`_id`, `time`, `name`, `options[]`, `prepNote`); `diet_rules` single document.
* **Meal ids** are stable within a plan so logs (18-05) can point at them; a log keeps a copy of the meal's name and chosen option so later plan edits don't rewrite history.
* **Dates** use the backend's `APP_TIMEZONE` for "today", as habits and workouts already do. Past dates can be read; writing a date plan for a past date is allowed for the admin (correcting history), unlike workout dated plans (decided while building: allowed, since logs keep their own copies).

---

### **Tasks**

- [x] **Backend Task:** `diet_plans` / `diet_rules` schemas and repositories; effective-plan resolution; day, range, rules and admin write endpoints; DTO validation.
- [x] **Testing Task:** e2e for resolution order (date > weekday > default), replace-not-merge, next-day prep notes, range listing, validation errors, admin-key protection.

---

### **Out of Scope**

* Editing the plan from the iPhone.
* Plans that change by phase automatically (Claude or the admin writes the new plan on the phase date).
