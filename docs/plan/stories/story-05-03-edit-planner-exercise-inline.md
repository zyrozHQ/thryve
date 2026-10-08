# User Story: Edit Sets/Reps/Weight Inline on the Planner

**As a** user
**I want to** tap an exercise card's stat grid and edit its Sets/Reps/Weight directly
**So that** I can replace the placeholder values added from the Library with my real plan

---

### **Overview & Context**
Per `docs/spec/spec.md#04--exercise-planner-add-exercise-flow`: tapping the stat grid makes Sets/Reps/Weight editable in place — no separate edit screen.

* **Jira:** [THRYV-73](https://zyrozhq.atlassian.net/browse/THRYV-73)
* **Epic / Parent:** [Epic 05 — Weekly Exercise Planning](../epics/epic-05-weekly-exercise-planning.md)
* **Depends On:** [Story 05-02 — Add an Exercise to a Day's Plan](./story-05-02-add-exercise-to-plan.md)

---

### **Acceptance Criteria**

- [x] **Criterion 1:** Tapping a Planner card's stat grid switches Sets/Reps/Weight to editable fields in place.
- [x] **Criterion 2:** Changes persist without navigating to a separate screen.
- [x] **Criterion 3:** Editing one card doesn't affect any other card's values.

---

### **Technical Notes & Dependencies**

* **API Endpoints:** `PATCH /planner/:day/exercises/:entryId`
* **Dependencies:** Story 05-02.
* **Security / Compliance:** N/A.

---

### **Tasks**

- [x] **Backend Task:** `PATCH /planner/:day/exercises/:entryId` with a DTO validating sets/reps/weight (positive numbers).
- [x] **iOS Task:** Inline-edit interaction on the Planner card's stat grid.
- [x] **Testing Task:** Backend e2e test for a successful patch and a validation-failure case (e.g. negative reps).
- [x] **Migration/Seed Task:** N/A.

---

### **Out of Scope**

* Deleting the exercise — [Story 05-04](./story-05-04-delete-planner-exercise.md).
