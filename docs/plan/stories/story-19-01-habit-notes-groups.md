# User Story: Habit Notes & Groups

**Story ID:** STORY-19-01
**Epic:** [EPIC-19 — Plan from the Admin: Habits, Goal & Cardio](../epics/epic-19-plan-from-admin.md)
**Added:** 2026-11-25  
**Jira:** none yet

**As the** owner of Thryve, **I want** each habit to carry a short target or note and belong to a group, **so that** "Water — 3.5 L" or "Vitamin — with lunch" is clear at a glance and my supplements, daily habits and health tasks are grouped.

---

### **Overview & Context**

Habits stay done / not done; the target is text. Groups organise the Dashboard's due list and the Habits list. Spec: [`docs/spec/spec.md#19-01`](../../spec/spec.md#19-01--habit-notes--groups).

* **Depends On:** Epics 03–04, 17-03

---

### **Acceptance Criteria**

- [ ] **Criterion 1:** A habit has an optional **note** (up to 60 characters, e.g. "3.5 L", "with lunch", "before bed") and a **group**: Daily (default), Supplements, Health, or Other.
- [ ] **Criterion 2:** The API accepts and returns both on create, edit and list; existing habits read as group Daily with no note.
- [ ] **Criterion 3:** The Dashboard's due-habits list and the Habits list show habits **grouped** (Daily, Supplements, Health, Other; empty groups hidden), with the note next to the name. One-time habits keep their own "One time" group in the Habits list (17-03).
- [ ] **Criterion 4:** The iPhone habit form can set the note and group (the existing form stays the fallback editor).

Story is only "Done" when every criterion above is true **on the live app** — not just tests passing in isolation.

---

### **Technical Notes & Dependencies**

* **Schema:** `note?: string`, `group: 'daily' | 'supplements' | 'health' | 'other'` (default `daily`) on `habits`. Older app builds ignore the new fields.
* Meals are **not** habits: they live in the Diet tab (Epic 18).

---

### **Tasks**

- [x] **Backend Task:** schema fields, DTO validation, responses.
- [x] **iOS Task:** grouped Dashboard due list and Habits list; note shown; form fields.
- [x] **Testing Task:** backend e2e (defaults, validation, round-trip); iOS view-model tests for grouping.

---

### **Out of Scope**

* Amount logging and progress rings.
