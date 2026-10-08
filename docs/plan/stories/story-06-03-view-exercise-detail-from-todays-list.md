# User Story: View Exercise Detail from Today's List

**As a** user
**I want to** tap an exercise card on Today's List (outside the DONE pill) and see its video demo
**So that** I can check form/technique mid-workout without losing my place

---

### **Overview & Context**
Per `docs/spec/spec.md#06--workout-tab-dashboard--todays-list-refinements` and `idea.md`: tapping anywhere on the card except the DONE pill opens the shared Exercise Video Demo screen. Reached from this entry point, the CTA is **suppressed entirely** — the exercise is already part of today's workout.

* **Jira:** [THRYV-91](https://zyrozhq.atlassian.net/browse/THRYV-91)
* **Epic / Parent:** [Epic 06 — Workout Execution](../epics/epic-06-workout-execution.md)
* **Depends On:** [Story 06-02 — Mark an Exercise Done / Undone](./story-06-02-mark-exercise-done.md); [Story 02-03 — View Exercise Detail](./story-02-03-view-exercise-detail.md)

---

### **Acceptance Criteria**

- [x] **Criterion 1:** Tapping a card outside the DONE pill opens Exercise Video Demo for that exercise.
- [x] **Criterion 2:** No add CTA of any kind renders on this screen when reached from Today's Exercise List.
- [x] **Criterion 3:** Returning from this screen preserves Today's List's current DONE/pending state.

---

### **Technical Notes & Dependencies**

* **API Endpoints:** `GET /exercises/:id` (reused from Story 02-03).
* **Dependencies:** Story 06-02, Story 02-03.
* **Security / Compliance:** N/A.

---

### **Tasks**

- [x] **Backend Task:** None new — reuses Story 02-03's endpoint.
- [x] **iOS Task:** Wire Today's List's non-DONE-pill tap zone to Exercise Video Demo with the CTA suppressed for this entry context.
- [x] **Testing Task:** iOS test confirming the CTA is absent specifically for this navigation path (vs. present for the Library/Planner paths).
- [x] **Migration/Seed Task:** N/A.

---

### **Out of Scope**

* The CTA's other two contexts (Library, Planner) — already covered by Stories 02-03/05-02.
