# User Story: Create a New Habit

**As a** user
**I want to** create a new habit with a name, icon, and schedule
**So that** I can start tracking something I want to build consistency on (hydration, reading, meditation, etc.)

---

### **Overview & Context**
The Edit Existing form in create mode, per `docs/spec/idea.md` and `docs/spec/spec.md#07--habit-scheduling--daily-tracking-model`/`#08--habits-tab-gap-closing`: Habit Name, 6-option Icon picker (water drop, flame, dumbbell, meditating figure, book, pill), Repeat (Daily or Specific Days multi-select day chips), Time of Day, Reminders (Enable Notifications + Remind Me Before). DELETE HABIT is hidden in create mode.

* **Epic / Parent:** [Epic 03 — Habit Management](../epics/epic-03-habit-management.md)
* **Depends On:** [Story 00-02 — Backend Application Scaffold & Health Check](./story-00-02-backend-scaffold-health-check.md); [Story 00-04 — iOS App Shell & 4-Tab Navigation](./story-00-04-ios-app-shell-navigation.md)

---

### **Acceptance Criteria**

- [ ] **Criterion 1:** Tapping the Habits list's **+** button opens a blank Edit Existing form (create mode).
- [ ] **Criterion 2:** Icon picker offers exactly 6 options (incl. pill), single-select, explicit pick.
- [ ] **Criterion 3:** Repeat offers Daily or Specific Days; Specific Days shows a day-of-week multi-select requiring ≥1 day before save.
- [ ] **Criterion 4:** Time of Day is settable regardless of Repeat type.
- [ ] **Criterion 5:** Reminders' "Remind Me Before" dropdown disables when Enable Notifications is off.
- [ ] **Criterion 6:** DELETE HABIT does not render anywhere on this screen in create mode.
- [ ] **Criterion 7:** Saving creates the habit and it immediately appears on the Habits list.

---

### **Technical Notes & Dependencies**

* **API Endpoints:** `POST /habits`
* **Dependencies:** Story 00-02, Story 00-04.
* **Security / Compliance:** N/A — no auth.

---

### **Tasks**

- [ ] **Backend Task:** Habits module scaffold — schema (`name`, `icon` enum, `repeat` enum, `selectedDays[]`, `timeOfDay`, `remindersEnabled`, `remindBeforeMinutes`), repository/service/controller, `CreateHabitDto` with class-validator rules (≥1 selected day when `repeat === 'specificDays'`).
- [ ] **iOS Task:** Edit Existing screen (create mode) — form fields, icon picker, day-chip multi-select, save action.
- [ ] **Testing Task:** Backend e2e tests for `POST /habits` including the validation failure case (Specific Days with zero days selected).
- [ ] **Migration/Seed Task:** First creation of the `habits` collection.

---

### **Out of Scope**

* Editing/deleting an existing habit — Stories 03-02/03-03.
* Monthly scheduling — dropped from scope per spec step 07.
