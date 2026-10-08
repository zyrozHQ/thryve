# User Story: Mark an Exercise Done / Undone

**As a** user
**I want to** mark each exercise done as I complete it, and undo it if needed
**So that** I can track progress through today's workout without being locked into a mistake

---

### **Overview & Context**
Per `docs/spec/spec.md#06--workout-tab-dashboard--todays-list-refinements`: each card has two independent tap zones — the DONE/MARK AS DONE pill toggles completion only (reversible, any number of times same day); tapping elsewhere opens Exercise Video Demo (Story 06-03). The list stays editable **all day**, even after the workout is completed, until the day rolls over.

* **Jira:** [THRYV-90](https://zyrozhq.atlassian.net/browse/THRYV-90)
* **Epic / Parent:** [Epic 06 — Workout Execution](../epics/epic-06-workout-execution.md)
* **Depends On:** [Story 06-01 — View Dashboard Workout Card & Open Today's Exercise List](./story-06-01-dashboard-workout-card-todays-list.md)

---

### **Acceptance Criteria**

- [x] **Criterion 1:** Tapping MARK AS DONE toggles that exercise to DONE; tapping DONE again reverts it — same day, any number of times.
- [x] **Criterion 2:** Toggling one exercise doesn't affect the DONE state of others.
- [x] **Criterion 3:** The list (including toggles) stays editable for the entire current day, including after Complete Workout has been tapped once (Story 06-05).
- [x] **Criterion 4:** Once the day rolls over, toggles are no longer interactive for that day's session.

---

### **Technical Notes & Dependencies**

* **API Endpoints:** `PATCH /workout-sessions/today/exercises/:exerciseId` (idempotent toggle)
* **Dependencies:** Story 06-01.
* **Security / Compliance:** N/A.

---

### **Tasks**

- [x] **Backend Task:** Per-exercise DONE state on today's session; `PATCH` endpoint rejecting writes once the day boundary has passed (same end-of-day boundary decision as Epic 04, confirm consistently).
- [x] **iOS Task:** Two-tap-zone card interaction — DONE pill vs. rest-of-card navigation.
- [x] **Testing Task:** Backend e2e tests: mark done, un-mark, re-mark, and a rejected write against a past day.
- [x] **Migration/Seed Task:** N/A.

---

### **Out of Scope**

* The Complete Workout gate itself re-disabling on un-mark — [Story 06-05](./story-06-05-complete-workout-summary.md).
