# User Story: Goal & Weekly Checkpoints

**Story ID:** STORY-19-03
**Epic:** [EPIC-19 — Plan from the Admin: Habits, Goal & Cardio](../epics/epic-19-plan-from-admin.md)
**Added:** 2026-11-25  
**Jira:** none yet

**As the** owner of Thryve, **I want** a weight goal with a deadline and a target for each weekly weigh-in, **so that** I can see every Wednesday whether I'm on track for 12 Feb.

---

### **Overview & Context**

Today the profile has a goal weight but no dates. This adds a dated goal with weekly checkpoints, set from the admin app or by Claude, shown on the iPhone's weight chart (11-02). Spec: [`docs/spec/spec.md#19-03`](../../spec/spec.md#19-03--goal--weekly-checkpoints).

* **Depends On:** Epic 11 (weight log, weight chart)

---

### **Acceptance Criteria**

- [ ] **Criterion 1:** A **goal** has a start date and weight, a target date and weight, a weigh-in weekday (default Wednesday) and a list of **checkpoints** (date, target kg). Creating a goal fills checkpoints in a straight line from start to target on each weigh-in day; any checkpoint can then be edited. One active goal at a time; the profile's goal weight follows it.
- [ ] **Criterion 2:** The admin app has a **Goal** page to create or edit the goal and its checkpoints, with a table of checkpoint vs logged weight and a chart.
- [ ] **Criterion 3:** The iPhone Dashboard weight card draws the checkpoints as a target line next to logged weights and shows a status: **On track** (latest weigh-in at or under that week's checkpoint) or **N kg behind**, plus days to the target date.
- [ ] **Criterion 4:** A **weigh-in reminder** fires on the weigh-in day at 6:30 am ("Weigh in before food or water"), with an on/off toggle in Settings → Weight Log.
- [ ] **Criterion 5:** **Waist** can be logged in cm on the Weight Log screen (today only, like weight), and the goal page shows it every two weeks next to weight.

Story is only "Done" when every criterion above is true **on the live app** — not just tests passing in isolation.

---

### **Technical Notes & Dependencies**

* **Schema:** `goals` (dates, weights, `weighInDay`, `checkpoints[]`, `active`); `waistCm?` on the existing weight log (one per day).
* **API:** `GET /api/goal`, `PUT /api/admin/goal`; weight log accepts `waistCm`.
* **Timeliness:** the first checkpoint of the owner's plan is Wednesday 2 Dec 2026; pull this story ahead if that date matters.

---

### **Tasks**

- [x] **Backend Task:** goal schema and endpoints; checkpoint generation; waist on weight logs.
- [x] **Web Task:** Goal page (form, checkpoints table, chart).
- [x] **iOS Task:** target line and status on the weight card; weigh-in reminder and toggle; waist field.
- [x] **Testing Task:** backend e2e (generation, edits, status inputs, waist); iOS view-model tests (on track / behind, no goal).

---

### **Out of Scope**

* Automatic calorie adjustments from the trend.
