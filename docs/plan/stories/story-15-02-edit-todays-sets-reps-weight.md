# User Story: Edit Today's Sets/Reps/Weight

**As a** user
**I want to** change an exercise's sets, reps or weight for today's workout
**So that** I can adjust today's effort without changing my weekly plan

> **Closed 2026-11-18:** delivered by [17-02](story-17-02-plan-date-workout-ios.md) on top of 17-01's dated plans: EDIT TODAY'S PLAN edits today's one-time plan (add / delete / inline edit / swap). The task lines below describe the original `customExercises` design, which was not built; the behaviour is covered by 17-01/17-02's tests and was live-verified on 2026-11-18.

---

### **Overview & Context**
Per [`docs/spec/spec.md#15-02`](../../spec/spec.md#15-02--edit-todays-setsrepsweight). This builds on 15-01's today's-own-list: an edit customizes today (copying the plan first if needed) and changes today's values only. The interaction mirrors the Planner's inline stat-grid edit (Story 05-03).

* **Jira:** [THRYV-213](https://zyrozhq.atlassian.net/browse/THRYV-213)
* **Epic / Parent:** [Epic 15 — Flexible Today's Workout](../epics/epic-15-flexible-todays-workout.md)
* **Depends On:** [Story 15-01 — Add & Delete Exercises in Today's Workout](./story-15-01-add-delete-todays-exercises.md); [Story 05-03](./story-05-03-edit-planner-exercise-inline.md) (interaction and validation reused)

---

### **Acceptance Criteria**

- [x] **Criterion 1:** Tapping an exercise card's sets/reps/weight on Today's Exercise List makes them editable in place (same interaction and validation as the Planner's inline edit).
- [x] **Criterion 2:** Saving changes today's values only; the weekday's plan is unchanged.
- [x] **Criterion 3:** The change customizes today (same rules as 15-01: "Customized for today", later Planner edits don't change today).
- [x] **Criterion 4:** Editing doesn't change the exercise's DONE state.
- [x] **Criterion 5:** The Workout Diary / Session Detail for today reflects the edited values.

Story is only "Done" when every criterion above is true **on the live app** — not just tests passing in isolation.

---

### **Technical Notes & Dependencies**

* **API Endpoints:** `PATCH /workout-sessions/today/exercises/:exerciseId/targets` `{ sets?, reps?, weight? }` — kept separate from the existing DONE toggle `PATCH /workout-sessions/today/exercises/:exerciseId`.
* **Dependencies:** Story 15-01 (`customExercises`); the Planner's `UpdatePlannerExerciseDto` validation rules.
* **Security / Compliance:** N/A.

---

### **Tasks**

- [x] **Backend Task:** `PATCH /workout-sessions/today/exercises/:exerciseId/targets`. — [THRYV-219](https://zyrozhq.atlassian.net/browse/THRYV-219)
- [x] **iOS Task:** Inline sets/reps/weight edit on today's exercise cards. — [THRYV-220](https://zyrozhq.atlassian.net/browse/THRYV-220)
- [x] **Testing Task:** Edit-targets e2e and iOS view-model tests. — [THRYV-221](https://zyrozhq.atlassian.net/browse/THRYV-221)
- [x] **Migration/Seed Task:** N/A.

---

### **Out of Scope**

* Logging the reps/weight actually performed per set (this edits today's targets, not a set-by-set log).
* Editing past or future days.
