# User Story: Weekly Calendar Strip

**As a** user
**I want to** see a heat-strip of my week on the Dashboard, showing which days I've logged a workout
**So that** I get a quick sense of my consistency at a glance

---

### **Overview & Context**
Per `docs/spec/idea.md`: horizontal-scroll day chips (Mon–Sun); today scaled up + glowing; each day carries a small status dot (workout logged, rest day shows a moon icon instead).

* **Jira:** [THRYV-120](https://zyrozhq.atlassian.net/browse/THRYV-120)
* **Epic / Parent:** [Epic 08 — Dashboard Health & Progress Widgets](../epics/epic-08-dashboard-health-progress-widgets.md)
* **Depends On:** [Story 06-05 — Complete a Workout & View Completion Summary](./story-06-05-complete-workout-summary.md) (needs logged sessions to reflect)

**Note:** `WorkoutView` already renders the strip's layout with real current-week dates and a correctly-highlighted today (ported from a user-supplied `docs/ui/dashboard.html` reference) — but every day's status dot is the same static neutral placeholder, since no workout-log/rest-day data exists yet. None of this story's Criteria are satisfied by it; Criteria 2-3 (real logged/rest status) are entirely this story's job.

---

### **Acceptance Criteria**

- [x] **Criterion 1:** The strip shows all 7 days of the current week, today visually emphasized.
- [x] **Criterion 2:** A day with a logged workout shows a status dot; a day with no Planner entry (rest day) shows a moon icon instead.
- [x] **Criterion 3:** The strip reflects real Ledger data, not a static mock.

---

### **Technical Notes & Dependencies**

* **API Endpoints:** `GET /workout-sessions/week-summary` (or reuse `GET /workout-sessions` with a date-range filter from Story 07-01).
* **Dependencies:** Story 06-05.
* **Security / Compliance:** N/A.

---

### **Tasks**

- [x] **Backend Task:** A week-summary endpoint (or query) returning per-day logged/rest status for the current week.
- [x] **iOS Task:** Calendar strip UI — day chips, today emphasis, status dot vs. moon icon.
- [x] **Testing Task:** Backend e2e test for a week with a mix of logged and rest days.
- [x] **Migration/Seed Task:** N/A.

---

### **Out of Scope**

* Tapping a day to jump to its session detail — not specified in `idea.md`, not part of this story.
