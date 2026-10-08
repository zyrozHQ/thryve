# User Story: Edit an Existing Habit

**As a** user
**I want to** edit an existing habit's name, icon, or schedule
**So that** I can correct or adjust it without recreating it from scratch

---

### **Overview & Context**
Same Edit Existing form as Story 03-01, in edit mode — pre-filled, reached by tapping a habit row on the Habits list.

* **Jira:** [THRYV-40](https://zyrozhq.atlassian.net/browse/THRYV-40)
* **Epic / Parent:** [Epic 03 — Habit Management](../epics/epic-03-habit-management.md)
* **Depends On:** [Story 03-01 — Create a New Habit](./story-03-01-create-habit.md)

---

### **Acceptance Criteria**

- [x] **Criterion 1:** Tapping a Habits list row opens Edit Existing pre-filled with that habit's current values.
- [x] **Criterion 2:** Any field (name, icon, Repeat/days, Time of Day, Reminders) can be changed and saved.
- [x] **Criterion 3:** Saving updates the habit and the Habits list reflects the change immediately.
- [x] **Criterion 4:** Editing a Specific Days habit's selected days only affects **future** due-dates — past completion/missed history for previously-due days is untouched (per spec step 07's "past dates read directly from stored entries" rule). **Note:** trivially true today — `PATCH /habits/:id` only ever touches the `habits` collection, and no completion/missed-entries collection exists yet (Epic 04). Not independently e2e-tested for the same reason the story's own Testing Task flagged; revisit once Epic 04 lands real tracking data to test against.

---

### **Technical Notes & Dependencies**

* **API Endpoints:** `GET /habits/:id`, `PATCH /habits/:id`
* **Dependencies:** Story 03-01.
* **Security / Compliance:** N/A.

---

### **Tasks**

- [x] **Backend Task:** `GET /habits/:id` and `PATCH /habits/:id` (via `UpdateHabitDto = PartialType(CreateHabitDto)`), same validation rules as create. Also handles the `selectedDays` clear-on-switch-to-Daily case correctly (real Mongo `$unset`, not just a dropped `undefined`).
- [x] **iOS Task:** Edit Existing screen (edit mode) — pre-fill from the existing habit, save via `PATCH`.
- [ ] **Testing Task:** Backend e2e test confirming a schedule edit doesn't retroactively alter already-stored completion/missed entries for past dates (requires Epic 04's tracking data to exist — coordinate sequencing, or stub with a fixture). **Deferred** — see Criterion 4's note; everything else in this story's own scope (create/update validation, `$unset` correctness, iOS pre-fill/save/list-refresh) is tested (11 new backend e2e + 6 new iOS XCTests).
- [x] **Migration/Seed Task:** N/A.

---

### **Out of Scope**

* Deleting a habit — [Story 03-03](./story-03-03-delete-habit.md).
