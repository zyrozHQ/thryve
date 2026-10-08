# User Story: Swap an Exercise in Today's Workout

**As a** user
**I want to** swap an exercise in today's workout for a different one
**So that** I can keep my workout going when a machine is busy or I want a variation

---

### **Overview & Context**
Per [`docs/spec/spec.md#15-03`](../../spec/spec.md#15-03--swap-an-exercise-in-todays-workout). A swap is a delete plus an add that keeps the position and the sets/reps/weight. It builds on 15-01's today's-own-list and Library picker.

* **Jira:** [THRYV-214](https://zyrozhq.atlassian.net/browse/THRYV-214)
* **Epic / Parent:** [Epic 15 — Flexible Today's Workout](../epics/epic-15-flexible-todays-workout.md)
* **Depends On:** [Story 15-01 — Add & Delete Exercises in Today's Workout](./story-15-01-add-delete-todays-exercises.md)

---

### **Acceptance Criteria**

- [ ] **Criterion 1:** Each exercise card has a Swap action that opens the Library picker.
- [ ] **Criterion 2:** The chosen exercise replaces the old one in the same position, keeping its sets, reps and weight, and starts as not done.
- [ ] **Criterion 3:** An exercise already in today's list can't be chosen ("Already in today's workout").
- [ ] **Criterion 4:** Swapping a DONE exercise asks for confirmation first, since its DONE mark is lost.
- [ ] **Criterion 5:** The swap affects today only and customizes today (same rules as 15-01).

Story is only "Done" when every criterion above is true **on the live app** — not just tests passing in isolation.

---

### **Technical Notes & Dependencies**

* **API Endpoints:** `POST /workout-sessions/today/exercises/:exerciseId/swap` `{ newExerciseId }` (409 if the new exercise is already in today's list; 404 for an unknown/hidden new exercise or an old one not in today's list).
* **Dependencies:** Story 15-01 (`customExercises`, the picker).
* **Security / Compliance:** N/A.

---

### **Tasks**

- [ ] **Backend Task:** `POST /workout-sessions/today/exercises/:exerciseId/swap`. — [THRYV-222](https://zyrozhq.atlassian.net/browse/THRYV-222)
- [ ] **iOS Task:** Swap action on today's exercise cards with the Library picker and DONE confirmation. — [THRYV-223](https://zyrozhq.atlassian.net/browse/THRYV-223)
- [ ] **Testing Task:** Swap e2e and iOS view-model tests. — [THRYV-224](https://zyrozhq.atlassian.net/browse/THRYV-224)
- [ ] **Migration/Seed Task:** N/A.

---

### **Out of Scope**

* Suggested alternatives (e.g. "same muscle group" recommendations); swapping in the weekly plan.
