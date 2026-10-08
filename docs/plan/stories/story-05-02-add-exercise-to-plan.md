# User Story: Add an Exercise to a Day's Plan

**As a** user
**I want to** tap + on the Planner and add an exercise from the Library to the selected day
**So that** I can build out a full workout without leaving the planning flow to search separately

---

### **Overview & Context**
The full flow from `docs/spec/spec.md#04--exercise-planner-add-exercise-flow`: **+** pushes the Library as a stacked screen (not a tab switch); the Exercise Video Demo CTA reads **"ADD TO [DAY]'S PLAN"** (or "ALREADY IN [DAY]'S PLAN," disabled, if a duplicate); confirming appends the exercise at the end with placeholder values (3 sets/10 reps/— weight) and returns to the **Library list** (not the Planner) so the user can keep adding; a back button returns to the Planner once done.

* **Jira:** [THRYV-72](https://zyrozhq.atlassian.net/browse/THRYV-72)
* **Epic / Parent:** [Epic 05 — Weekly Exercise Planning](../epics/epic-05-weekly-exercise-planning.md)
* **Depends On:** [Story 05-01 — View & Select a Day on the Exercise Planner](./story-05-01-view-select-planner-day.md); [Story 02-03 — View Exercise Detail](./story-02-03-view-exercise-detail.md)

---

### **Acceptance Criteria**

- [x] **Criterion 1:** Tapping **+** pushes the Library as a stacked screen over the Planner; the bottom tab bar still shows Progress active.
- [x] **Criterion 2:** Exercise Video Demo's CTA reads "ADD TO [DAY]'S PLAN" when reached via this flow.
- [x] **Criterion 3:** If the exercise is already in that day's plan, the CTA shows disabled/relabeled "ALREADY IN [DAY]'S PLAN" — duplicates are blocked before the tap, not after.
- [x] **Criterion 4:** Confirming appends the exercise at the end of the day's list with 3 sets/10 reps/— weight.
- [x] **Criterion 5:** After adding, navigation returns to the Library list (not the Planner), allowing multiple adds in one visit; a back button returns to the Planner.
- [x] **Criterion 6:** No filtering by `exerciseType` — `duration`/`distance_duration` exercises are equally addable.

---

### **Technical Notes & Dependencies**

* **API Endpoints:** `POST /planner/:day/exercises`
* **Dependencies:** Story 05-01, Story 02-03 (the CTA lives on Exercise Video Demo).
* **Security / Compliance:** N/A.

---

### **Tasks**

- [x] **Backend Task:** `POST /planner/:day/exercises` — append-at-end insert with placeholder values, `409 Conflict` (RFC 9457) if the exercise is already present for that day.
- [x] **iOS Task:** Wire the Planner's **+** to push the Library; make Exercise Video Demo's CTA context-sensitive (day name + already-in-plan disabled state) when reached this way; add/return navigation.
- [x] **Testing Task:** Backend e2e tests for successful add and the duplicate-rejection case.
- [x] **Migration/Seed Task:** N/A.

---

### **Out of Scope**

* Editing the placeholder Sets/Reps/Weight after adding — [Story 05-03](./story-05-03-edit-planner-exercise-inline.md).
* Reordering — explicitly out of scope per spec step 04.
