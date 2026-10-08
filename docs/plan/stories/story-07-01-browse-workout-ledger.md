# User Story: Browse Workout Ledger / History

**As a** user
**I want to** browse my past completed workouts, searchable and filterable by date range
**So that** I can review my training history over time

---

### **Overview & Context**
Per `docs/spec/idea.md`: search bar, date-range filter dropdown, rows (type icon, name, STRENGTH tag, date/time, ⋮ menu, single Exercise Count stat), most-recent entry visually emphasized, paginated via "LOAD PREVIOUS LOGS."

* **Jira:** [THRYV-110](https://zyrozhq.atlassian.net/browse/THRYV-110)
* **Epic / Parent:** [Epic 07 — Workout History](../epics/epic-07-workout-history.md)
* **Depends On:** [Story 06-05 — Complete a Workout & View Completion Summary](../stories/story-06-05-complete-workout-summary.md)

---

### **Acceptance Criteria**

- [ ] **Criterion 1:** Every completed session (up to yesterday — today's lives on the Dashboard) appears as a row with name, STRENGTH tag, date/time, Exercise Count.
- [ ] **Criterion 2:** Search and date-range filter narrow the list correctly.
- [ ] **Criterion 3:** The most recent entry is visually emphasized (lighter background + accent bar).
- [ ] **Criterion 4:** "LOAD PREVIOUS LOGS" paginates rather than infinite-scrolling.

---

### **Technical Notes & Dependencies**

* **API Endpoints:** `GET /workout-sessions?search=&from=&to=&page=&limit=`
* **Dependencies:** Story 06-05.
* **Security / Compliance:** N/A.

---

### **Tasks**

- [ ] **Backend Task:** `GET /workout-sessions` with search/date-range/pagination, excluding today's in-progress session.
- [ ] **iOS Task:** Ledger screen — search bar, date filter, paginated row list, most-recent-row styling.
- [ ] **Testing Task:** Backend e2e tests for search, date-range filtering, and pagination.
- [ ] **Migration/Seed Task:** N/A.

---

### **Out of Scope**

* Row-level ⋮ menu actions — not yet designed beyond being "reserved" per `idea.md`.
* Session detail view — [Story 07-02](./story-07-02-view-workout-session-detail.md).
