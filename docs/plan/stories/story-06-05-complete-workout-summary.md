# User Story: Complete a Workout & View Completion Summary

**As a** user
**I want to** complete today's workout once every exercise is done, and see a summary
**So that** I get closure on the session and it's logged to my history

---

### **Overview & Context**
Per `docs/spec/spec.md#03` and `#06`: COMPLETE WORKOUT is disabled/hidden until every exercise is DONE; un-marking any exercise afterward re-disables it. Tapping it opens the Completion Summary (Exercise Count + selfie if taken), whose Done action logs the session to the Ledger. Re-completing after edits **updates the same day's Ledger entry in place** — never a duplicate.

* **Jira:** [THRYV-93](https://zyrozhq.atlassian.net/browse/THRYV-93)
* **Epic / Parent:** [Epic 06 — Workout Execution](../epics/epic-06-workout-execution.md)
* **Depends On:** [Story 06-02 — Mark an Exercise Done / Undone](./story-06-02-mark-exercise-done.md); [Story 06-04 — Capture a Workout Selfie](./story-06-04-capture-workout-selfie.md)

---

### **Acceptance Criteria**

- [x] **Criterion 1:** COMPLETE WORKOUT is disabled/hidden until every exercise is DONE.
- [x] **Criterion 2:** Un-marking any exercise after all were DONE immediately re-disables it.
- [x] **Criterion 3:** Tapping it (when enabled) opens the Completion Summary showing Exercise Count and the selfie if one was taken (omitted, not blanked, if none).
- [x] **Criterion 4:** Completion Summary's Done action logs the session and navigates to the Workout Ledger. _(Amended 2026-09-29 by user decision: Done returns to Today's Exercise List instead of the Ledger; the session is logged either way and appears in the Ledger from the next day.)_
- [x] **Criterion 5:** Re-completing after edits (un-mark → re-mark → Complete Workout again) updates the same day's Ledger entry — never creates a duplicate.

---

### **Technical Notes & Dependencies**

* **API Endpoints:** `POST /workout-sessions/today/complete`
* **Dependencies:** Story 06-02, Story 06-04.
* **Security / Compliance:** N/A.

---

### **Tasks**

- [x] **Backend Task:** `POST /workout-sessions/today/complete` — validates all exercises DONE, upserts (not inserts) today's Ledger entry with Exercise Count + selfie reference.
- [x] **iOS Task:** COMPLETE WORKOUT gating logic, Completion Summary screen, navigation to the Ledger on Done. _(Amended 2026-09-29 by user decision: Done returns to Today's Exercise List instead of the Ledger; the session is logged either way and appears in the Ledger from the next day.)_
- [x] **Testing Task:** Backend e2e tests: gate rejection when incomplete, successful completion, and the update-in-place re-completion case (never a second Ledger row for one day).
- [x] **Migration/Seed Task:** First creation of the `workout-sessions`/Ledger collection.

---

### **Out of Scope**

* Browsing the Ledger itself — [Epic 07](../epics/epic-07-workout-history.md).
* Duration/Total Weight Moved stats — dropped from scope per spec step 03; cardio sessions out of scope.
