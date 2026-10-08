# User Story: Tap a Calendar Day to View Its Workout

**As a** user
**I want to** tap any day on the Dashboard's weekly calendar strip
**So that** I can see that day's workout — and only act on today's

---

### **Overview & Context**
Designed with the user on 2026-09-29 — full spec: [`docs/spec/spec.md#08-03`](../../spec/spec.md#08-03--calendar-day-workout-view). Extends the Weekly Calendar Strip ([Story 08-02](./story-08-02-weekly-calendar-strip.md)) and reuses Today's Exercise List ([Story 06-01](./story-06-01-dashboard-workout-card-todays-list.md)) in a read-only mode for any day other than today.

* **Jira:** [THRYV-121](https://zyrozhq.atlassian.net/browse/THRYV-121)
* **Epic / Parent:** [Epic 08 — Dashboard Health & Progress Widgets](../epics/epic-08-dashboard-health-progress-widgets.md)
* **Depends On:** Story 08-02, Story 06-01, Story 06-02 (done status), Story 06-04 (selfie)

---

### **Acceptance Criteria**

- [x] **Criterion 1:** Tapping a day chip selects it (outlined) without leaving the Dashboard; only the Current Workout card switches to that day (Apple Health cards and Daily Habits stay on today).
- [x] **Criterion 2:** With today selected, VIEW WORKOUTS opens the interactive Today's Exercise List, unchanged.
- [x] **Criterion 3:** With any other day selected, VIEW WORKOUTS opens a read-only view: no Mark as Done, no Selfie, no Complete Workout.
- [x] **Criterion 4:** A past day shows its planned exercises with that day's DONE status, and its selfie if one was taken.
- [x] **Criterion 5:** A future day shows its planned exercises without status.
- [x] **Criterion 6:** Tapping an exercise in the read-only view opens its Exercise Video Demo without an add button.
- [x] **Criterion 7:** A rest day shows the rest-day state.

---

### **Technical Notes & Dependencies**

* **API Endpoints:** `GET /workout-sessions/day/:date` (`YYYY-MM-DD`) — same shape as `GET /workout-sessions/today` (day, isRestDay, exercises with isDone, signed selfieUrl), for any date; `GET /today` becomes this with today's date.
* **Security / Compliance:** Read-only; no new writes.

---

### **Tasks**

- [x] **Backend Task:** `GET /workout-sessions/day/:date` (validated date, 400 on bad input), declared before `:id`; refactor `getToday` onto it.
- [x] **iOS Task:** Tappable day chips that select a day (`WorkoutViewModel.selectDay`, its own `selectedWorkoutDate`) so only the workout card follows it; Today's Exercise List gains a read-only mode for a given date (no actions, status-only DONE pills, date header, read-only selfie), opened from the card's VIEW WORKOUTS.
- [x] **Testing Task:** Backend e2e for past (done status + selfie), future (no status), rest day, bad date; iOS view-model tests for read-only mode (fetches that date, actions are no-ops).
- [x] **Migration/Seed Task:** N/A.

---

### **Out of Scope**

* Swiping to other weeks; editing a past day's status; a distinct missed-day icon.
