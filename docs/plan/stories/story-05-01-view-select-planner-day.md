# User Story: View & Select a Day on the Exercise Planner

**As a** user
**I want to** pick a day of the week and see that day's current exercise plan
**So that** I can review and build out my weekly training split

---

### **Overview & Context**
The Refined Monolith Planner per `docs/spec/idea.md`: header with `PLAN_MODE` badge, M/T/W/T/F/S/S day selector, a vertical stack of exercise cards (photo banner, index badge, name, Sets/Reps/Weight stat grid) for the selected day. Keeps the Progress tab highlighted in the bottom nav (nested screen, not a tab root).

* **Jira:** [THRYV-71](https://zyrozhq.atlassian.net/browse/THRYV-71)
* **Epic / Parent:** [Epic 05 — Weekly Exercise Planning](../epics/epic-05-weekly-exercise-planning.md)
* **Depends On:** [Epic 02 — Exercise Library Foundation](../epics/epic-02-exercise-library-foundation.md); [Story 00-04 — iOS App Shell & 4-Tab Navigation](./story-00-04-ios-app-shell-navigation.md)

---

### **Acceptance Criteria**

- [x] **Criterion 1:** The Planner shows a 7-day selector; tapping a day highlights it and shows that day's exercise cards.
- [x] **Criterion 2:** Each card shows photo, index badge, name, and Sets/Reps/Weight.
- [x] **Criterion 3:** A day with no exercises yet shows an appropriate (even if minimal) empty state, not a broken/blank layout.
- [x] **Criterion 4:** The Progress tab stays visually active in the bottom nav while on this screen.

---

### **Technical Notes & Dependencies**

* **API Endpoints:** `GET /planner/:day`
* **Dependencies:** Epic 02 (exercise data must exist to render cards meaningfully).
* **Security / Compliance:** N/A.

---

### **Tasks**

- [x] **Backend Task:** Planner schema (one document per weekday, ordered list of `{ exerciseId, sets, reps, weight, addedAt }`), `GET /planner/:day` resolving each entry's exercise name/photo via the Exercises module.
- [x] **iOS Task:** Planner screen — day selector, exercise card list, empty-day state.
- [x] **Testing Task:** Backend e2e test for `GET /planner/:day` across all 7 days, including an empty day.
- [x] **Migration/Seed Task:** First creation of the `planner` collection (7 empty day-documents, or lazily created on first write — decide at implementation time).

---

### **Out of Scope**

* Adding/editing/deleting exercises on a day — Stories 05-02/05-03/05-04.
