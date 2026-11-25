# User Story: Add & Delete Exercises in Today's Workout

**As a** user
**I want to** add exercises to today's workout and delete ones I won't do, for today only
**So that** my workout list matches what I'm actually doing today without changing my weekly plan

> **Closed 2026-11-18:** delivered by [17-02](story-17-02-plan-date-workout-ios.md) on top of 17-01's dated plans: EDIT TODAY'S PLAN edits today's one-time plan (add / delete / inline edit / swap). The task lines below describe the original `customExercises` design, which was not built; the behaviour is covered by 17-01/17-02's tests and was live-verified on 2026-11-18.

---

### **Overview & Context**
Per [`docs/spec/spec.md#15-01`](../../spec/spec.md#15-01--add--delete-exercises-in-todays-workout). Today's list is currently read live from the Planner (`workout-sessions.service.ts` → `plannerService.findByDay`). This story adds **today's own list** to `WorkoutSession` (`customExercises`, a copy of the plan made on the first change) and switches every read path to it when it exists. It's the foundation for 15-02 and 15-03.

* **Jira:** [THRYV-212](https://zyrozhq.atlassian.net/browse/THRYV-212)
* **Epic / Parent:** [Epic 15 — Flexible Today's Workout](../epics/epic-15-flexible-todays-workout.md)
* **Depends On:** [Story 06-01](./story-06-01-dashboard-workout-card-todays-list.md), [06-02](./story-06-02-mark-exercise-done.md), [06-05](./story-06-05-complete-workout-summary.md); [Story 02-02](./story-02-02-browse-filter-exercise-library.md) (Library list reused as the picker)

---

### **Acceptance Criteria**

- [x] **Criterion 1:** Today's Exercise List has a "+ Add exercise" button that opens the Library picker (search and body-part filter); the chosen exercise is added to the end of today's list with 3 sets / 10 reps / no weight, not done.
- [x] **Criterion 2:** An exercise already in today's list shows "Already in today's workout" in the picker and can't be added again.
- [x] **Criterion 3:** Each exercise card has a delete button; after a confirmation the exercise is removed from today's list (and its DONE mark with it).
- [x] **Criterion 4:** These changes affect today only: the weekday's plan in the Planner is unchanged, and next week's same weekday follows the plan.
- [x] **Criterion 5:** After the first change, today shows a "Customized for today" label, and later Planner edits (including Clone from) no longer change today's list.
- [x] **Criterion 6:** COMPLETE WORKOUT, the Dashboard card's exercise count, and the Workout Diary / Session Detail all use today's customized list.
- [x] **Criterion 7:** On a rest day, "+ Add exercise" is available and turns today into a workout day.

Story is only "Done" when every criterion above is true **on the live app** — not just tests passing in isolation.

---

### **Technical Notes & Dependencies**

* **API Endpoints:** `POST /workout-sessions/today/exercises` `{ exerciseId }` (409 duplicate, 404 unknown/hidden); `DELETE /workout-sessions/today/exercises/:exerciseId` (404 if not in today's list). Today/day responses gain `isCustomized`.
* **Data:** `WorkoutSession.customExercises: [{ _id, exerciseId, sets, reps, weight }] | null` — `null` means "follow the Planner" (every existing session, so no migration).
* **Dependencies:** `workout-sessions.service.ts` read paths (today, `day/:date`, done toggle, complete gate, week summary, ledger count, session detail); `TodayExerciseListView` / `TodayExerciseListViewModel`.
* **Security / Compliance:** N/A.

---

### **Tasks**

- [x] **Backend Task:** Today's own exercise list on `WorkoutSession`; every read path resolves the day's list through it. — [THRYV-215](https://zyrozhq.atlassian.net/browse/THRYV-215)
- [x] **Backend Task:** `POST` and `DELETE /workout-sessions/today/exercises`. — [THRYV-216](https://zyrozhq.atlassian.net/browse/THRYV-216)
- [x] **iOS Task:** "+ Add exercise" picker, delete button with confirmation, "Customized for today" label, rest-day add. — [THRYV-217](https://zyrozhq.atlassian.net/browse/THRYV-217)
- [x] **Testing Task:** Add/delete e2e, including Planner isolation, completion and history; iOS view-model tests. — [THRYV-218](https://zyrozhq.atlassian.net/browse/THRYV-218)
- [x] **Migration/Seed Task:** N/A — `customExercises` defaults to `null`.

---

### **Out of Scope**

* Changing past or future days; "Reset to plan"; reordering today's list.
* Edit sets/reps/weight ([15-02](./story-15-02-edit-todays-sets-reps-weight.md)) and Swap ([15-03](./story-15-03-swap-todays-exercise.md)).
