# User Story: View Dashboard Workout Card & Open Today's Exercise List

**As a** user
**I want to** see today's scheduled workout on the Dashboard and open its full exercise list
**So that** I know what to train today and can start working through it

---

### **Overview & Context**
Per `docs/spec/idea.md`: the Current Workout CTA card (photo banner, category tag, workout name, exercise count, VIEW WORKOUTS button) plus the dynamic greeting headline. Confirmed in `docs/spec/spec.md#06--workout-tab-dashboard--todays-list-refinements`: VIEW WORKOUTS is the **sole** entry point into Today's Exercise List — tapping elsewhere on the card does nothing.

* **Jira:** [THRYV-89](https://zyrozhq.atlassian.net/browse/THRYV-89)
* **Epic / Parent:** [Epic 06 — Workout Execution](../epics/epic-06-workout-execution.md)
* **Depends On:** [Epic 05 — Weekly Exercise Planning](../epics/epic-05-weekly-exercise-planning.md) (today's card is derived from the Planner's entry for the current weekday)

**Note:** a fully static placeholder of the Current Workout CTA card already exists in `WorkoutView` (built alongside Stories 04-01/04-02 against a user-supplied `docs/ui/dashboard.html` reference, see that pass's workflow log) — fixed "HEAVY PUSH DAY"/24-exercises content, `VIEW WORKOUTS` a no-op. None of this story's Criteria are satisfied by it; it's visual scaffolding only, to be wired to real data by this story.

---

### **Acceptance Criteria**

- [x] **Criterion 1:** The Dashboard's workout card shows today's scheduled workout — category tag, name, exercise count — derived from the Planner's entry for the current weekday.
- [x] **Criterion 2:** VIEW WORKOUTS opens Today's Exercise List; tapping elsewhere on the card does nothing.
- [x] **Criterion 3:** The list's hero shows the workout name plus a dynamic, day-aware subtitle.
- [x] **Criterion 4:** A rest day (no Planner entry for today) renders an appropriate state on both the Dashboard card and would-be list access.

---

### **Technical Notes & Dependencies**

* **API Endpoints:** `GET /workout-sessions/today` (derives from `GET /planner/:day` for the current weekday, resolving into a session view).
* **Dependencies:** Epic 05.
* **Security / Compliance:** N/A.

---

### **Tasks**

- [x] **Backend Task:** Workout Session module scaffold — `GET /workout-sessions/today` resolving today's weekday against the Planner.
- [x] **iOS Task:** Dashboard workout card, Today's Exercise List screen shell (hero, header, exercise card list without done-toggle logic yet).
- [x] **Testing Task:** Backend e2e test for a scheduled day and a rest day.
- [x] **Migration/Seed Task:** N/A — reads from the existing Planner collection.

---

### **Out of Scope**

* Marking exercises done — [Story 06-02](./story-06-02-mark-exercise-done.md).
* Completing the workout — [Story 06-05](./story-06-05-complete-workout-summary.md).
