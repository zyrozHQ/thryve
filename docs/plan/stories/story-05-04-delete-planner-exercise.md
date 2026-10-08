# User Story: Delete an Exercise from a Day's Plan

**As a** user
**I want to** remove an exercise from a day's plan
**So that** I can correct a mistake or change my mind about that day's workout

---

### **Overview & Context**
Per `docs/spec/idea.md`'s Planner card: each exercise card has a **DELETE** button.

* **Jira:** [THRYV-74](https://zyrozhq.atlassian.net/browse/THRYV-74)
* **Epic / Parent:** [Epic 05 — Weekly Exercise Planning](../epics/epic-05-weekly-exercise-planning.md)
* **Depends On:** [Story 05-02 — Add an Exercise to a Day's Plan](./story-05-02-add-exercise-to-plan.md)

---

### **Acceptance Criteria**

- [x] **Criterion 1:** Tapping DELETE on a Planner card removes it from that day's plan.
- [x] **Criterion 2:** Remaining cards' order is preserved (no gaps/re-indexing issues).
- [x] **Criterion 3:** The exercise can be re-added later via Story 05-02 (deleting doesn't block a future duplicate-add for that day).

---

### **Technical Notes & Dependencies**

* **API Endpoints:** `DELETE /planner/:day/exercises/:entryId`
* **Dependencies:** Story 05-02.
* **Security / Compliance:** N/A.

---

### **Tasks**

- [x] **Backend Task:** `DELETE /planner/:day/exercises/:entryId` — `204 No Content` on success.
- [x] **iOS Task:** DELETE button wiring on the Planner card.
- [x] **Testing Task:** Backend e2e test confirming deletion and that the entry no longer blocks a re-add.
- [x] **Migration/Seed Task:** N/A.

---

### **Out of Scope**

* Bulk/multi-delete — not specified, single-item delete only.
