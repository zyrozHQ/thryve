# User Story: Habits in the Admin App

**Story ID:** STORY-19-02
**Epic:** [EPIC-19 — Plan from the Admin: Habits, Goal & Cardio](../epics/epic-19-plan-from-admin.md)
**Added:** 2026-11-25  
**Jira:** none yet

**As the** owner of Thryve, **I want** to create and edit habits from the admin app and see how they went this week, **so that** I can set up supplements, daily habits and one-off tasks from the laptop.

---

### **Overview & Context**

The admin app gets a Habits page on the existing habit endpoints (the admin key is accepted there since 13-01). Spec: [`docs/spec/spec.md#19-02`](../../spec/spec.md#19-02--habits-in-the-admin-app).

* **Depends On:** [19-01](./story-19-01-habit-notes-groups.md)

---

### **Acceptance Criteria**

- [ ] **Criterion 1:** A **Habits** page lists all habits by group with name, note, schedule (Daily, the selected days, or One time + date), time and reminder setting.
- [ ] **Criterion 2:** Habits can be created, edited and deleted with every field the iPhone form has, plus note and group. Delete asks for confirmation (it removes the habit's history, as on the iPhone).
- [ ] **Criterion 3:** Each habit shows the last 7 days as done / missed / not due, and its current streak.
- [ ] **Criterion 4:** Changes appear on the iPhone on its next refresh; reminders follow the changed time on the next app open (they're scheduled on the phone).

Story is only "Done" when every criterion above is true **on the live app** — not just tests passing in isolation.

---

### **Technical Notes & Dependencies**

* **API:** existing `/api/habits` CRUD; a small read endpoint for a habit's last N days (`GET /api/habits/:id/history?days=7`) if the list response doesn't already carry it.

---

### **Tasks**

- [x] **Backend Task:** history read endpoint if needed.
- [x] **Web Task:** Habits page (grouped list, 7-day strip, create/edit form, delete with confirmation).
- [x] **Testing Task:** backend e2e for history; admin Vitest tests for the list and form.

---

### **Out of Scope**

* Ticking habits from the admin.
