# User Story: Steps Tick from Apple Health *(optional)*

**Story ID:** STORY-19-06
**Epic:** [EPIC-19 — Plan from the Admin: Habits, Goal & Cardio](../epics/epic-19-plan-from-admin.md)
**Added:** 2026-11-25  
**Jira:** none yet

**As the** owner of Thryve, **I want** a steps habit to tick itself when Apple Health passes its target, **so that** I never tick steps by hand.

---

### **Overview & Context**

Optional. Uses the step count the app already reads (08-01). Spec: [`docs/spec/spec.md#19-06`](../../spec/spec.md#19-06--steps-tick-from-apple-health).

* **Depends On:** [19-01](./story-19-01-habit-notes-groups.md), 08-01, 09-02

---

### **Acceptance Criteria**

- [ ] **Criterion 1:** A habit can be linked to **Apple Health steps** with a target (e.g. 10,000), set in the admin or by Claude.
- [ ] **Criterion 2:** When the app is open or refreshes, a linked habit is ticked for today once today's steps reach the target. It is never unticked automatically, and can still be ticked by hand.
- [ ] **Criterion 3:** The due list shows today's steps next to the target ("7,420 / 10,000").
- [ ] **Criterion 4:** With Apple Health sync off or denied, the habit behaves like a normal habit.

Story is only "Done" when every criterion above is true **on the live app** — not just tests passing in isolation.

---

### **Technical Notes & Dependencies**

* **Schema:** `healthLink?: { metric: 'steps', target: number }` on habits.
* Ticking happens on the phone (HealthKit is on-device); there is no background tick when the app is closed.

---

### **Tasks**

- [ ] **Backend Task:** `healthLink` field and validation.
- [ ] **iOS Task:** check steps on load/refresh; auto-tick; progress text.
- [ ] **Web Task:** link setting in the admin habit form.
- [ ] **Testing Task:** backend e2e for the field; iOS view-model tests (reaches target, below target, sync off).

---

### **Out of Scope**

* Other Health metrics (sleep, water).
* Background ticking.
