# User Story: Delete a Habit

**As a** user
**I want to** delete a habit I no longer want to track, with a confirmation step
**So that** I don't accidentally lose a habit's full history, but can still remove it when I mean to

---

### **Overview & Context**
Per `docs/spec/spec.md#08--habits-tab-gap-closing`: DELETE HABIT is hidden entirely in create mode, shown only in edit mode, and requires a confirmation prompt before deleting — an irreversible, full removal of the habit and its history (a deliberate exception to `docs/standards/backend.md`'s soft-delete-by-default convention).

* **Jira:** [THRYV-41](https://zyrozhq.atlassian.net/browse/THRYV-41)
* **Epic / Parent:** [Epic 03 — Habit Management](../epics/epic-03-habit-management.md)
* **Depends On:** [Story 03-02 — Edit an Existing Habit](./story-03-02-edit-habit.md)

---

### **Acceptance Criteria**

- [x] **Criterion 1:** DELETE HABIT renders only in edit mode (never in create mode — covered by Story 03-01, re-verified here).
- [x] **Criterion 2:** Tapping DELETE HABIT shows a confirmation prompt before anything is deleted.
- [x] **Criterion 3:** Confirming deletes the habit and all its tracking history (completion/missed entries); the habit disappears from the Habits list immediately. **Note:** "all its tracking history" is trivially satisfied today — no completion/missed-entries collection exists yet (Epic 04), so there's nothing beyond the habit document itself to cascade-delete. Revisit once that collection exists.
- [x] **Criterion 4:** Canceling the confirmation leaves the habit untouched.

---

### **Technical Notes & Dependencies**

* **API Endpoints:** `DELETE /habits/:id`
* **Dependencies:** Story 03-02.
* **Security / Compliance:** N/A. Note the deliberate hard-delete (not the repository pattern's default soft-delete) — document this exception directly in the Habits repository's code comments.

---

### **Tasks**

- [x] **Backend Task:** `DELETE /habits/:id` — hard delete of the habit **and** cascade-delete its completion/missed entries (Epic 04's collection). `204 No Content` on success. **Deferred:** the cascade-delete half — that collection doesn't exist yet; revisit once Epic 04 lands it.
- [x] **iOS Task:** DELETE HABIT button (edit mode only) + confirmation alert/modal.
- [x] **Testing Task:** Backend e2e test confirming both the habit and its associated tracking entries are gone after deletion. Habit-deletion half fully tested (4 new e2e tests); the tracking-entries half is N/A until Epic 04 exists.
- [x] **Migration/Seed Task:** N/A.

---

### **Out of Scope**

* Soft-delete/undo — deliberately not supported, per spec step 08's "irreversible" decision.
