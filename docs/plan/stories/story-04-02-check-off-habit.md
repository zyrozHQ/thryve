# User Story: Check Off / Un-check a Habit for Today

**As a** user
**I want to** mark a habit done for today, and undo it if I misclick
**So that** my daily tracking stays accurate without being punishing about mistakes

---

### **Overview & Context**
Per `docs/spec/spec.md#07--habit-scheduling--daily-tracking-model`: a database completion entry is written **only on actual completion** — nothing is written just for being due/pending. Checking off is **reversible same-day**; only once the day rolls over does that date's state become fixed/historical.

* **Jira:** [THRYV-58](https://zyrozhq.atlassian.net/browse/THRYV-58)
* **Epic / Parent:** [Epic 04 — Daily Habit Tracking](../epics/epic-04-daily-habit-tracking.md)
* **Depends On:** [Story 04-01 — View Today's Due Habits on Dashboard](./story-04-01-view-todays-due-habits.md)

---

### **Acceptance Criteria**

- [x] **Criterion 1:** Tapping a due habit's toggle marks it done — writes a completion entry for that habit + today's date.
- [x] **Criterion 2:** Tapping the toggle again un-marks it (removes/invalidates the completion entry) — reversible any number of times, same day.
- [x] **Criterion 3:** No entry of any kind exists for a habit that's due but has never been toggled.
- [x] **Criterion 4:** Once the day rolls over, that date's habit states become fixed — no further toggling for that date. Enforced by construction (only `today` is ever accepted by these endpoints) rather than a separate sweep — the end-of-day "missed" finalization itself is Story 04-03's job.

---

### **Technical Notes & Dependencies**

* **API Endpoints:** `POST /habits/:id/completions/:date`, `DELETE /habits/:id/completions/:date`
* **Dependencies:** Story 04-01.
* **Security / Compliance:** N/A.

---

### **Tasks**

- [x] **Backend Task:** Completion-entry schema (`habitId`, `date`, `status: done`), `POST`/`DELETE` endpoints scoped to today only (reject writes for past dates from this pair of endpoints — past-date immutability is enforced here, not just assumed).
- [x] **iOS Task:** Wire the Dashboard toggle to the check/uncheck endpoints, reflecting state instantly (optimistic UI acceptable).
- [x] **Testing Task:** Backend e2e tests: mark done, un-mark, re-mark (idempotent-safe), and a rejected write attempt against a past date.
- [x] **Migration/Seed Task:** First creation of the habit-completions collection.

---

### **Out of Scope**

* The end-of-day sweep that finalizes missed habits — [Story 04-03](./story-04-03-end-of-day-missed-sweep-streaks.md).
