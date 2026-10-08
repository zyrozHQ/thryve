# Epic: Habit Management

**Epic Goal:** Let the user create, edit, delete, and browse their configured habits — the manage/configure surface, separate from daily check-ins (Epic 04).

---

### Overview & Context

Covers `docs/spec/idea.md`'s "Icon-Anchored List" and "Edit Existing" screens, redesigned scheduling from `docs/spec/spec.md#07--habit-scheduling--daily-tracking-model`, and the gap-closing decisions from `docs/spec/spec.md#08--habits-tab-gap-closing`.

* **Execution Order:** Epic 03 of 10
* **Jira:** [THRYV-1](https://zyrozhq.atlassian.net/browse/THRYV-1)
* **Depends On:** Epic 00 (Foundation & Tooling).

---

### Scope

- Create/Edit form: Habit Name, 6-option Icon picker (incl. pill), Repeat (Daily / Specific Days multi-select), Time of Day, Reminders
- DELETE HABIT: edit-mode-only, confirmation prompt before deleting
- Icon-Anchored List: one row per habit config regardless of day count, no colored underline bar, empty state

---

### Stories in this Epic

- [x] [STORY-03-01 — Create a New Habit](../stories/story-03-01-create-habit.md)
- [x] [STORY-03-02 — Edit an Existing Habit](../stories/story-03-02-edit-habit.md)
- [x] [STORY-03-03 — Delete a Habit](../stories/story-03-03-delete-habit.md)
- [x] [STORY-03-04 — View Habits List](../stories/story-03-04-view-habits-list.md) — completed entirely via pull-forward from 03-01/03-02/03-03, no dedicated work of its own needed.

---

### Definition of Done

- [x] A user can create, edit, and delete a habit end-to-end on the live app, with the list reflecting changes immediately.
- [x] Zero-habits empty state renders correctly (the actual first-run state after onboarding).
- [x] Every story above is complete per its own Acceptance Criteria.

---

### Out of Scope

* Marking a habit done for today — that's a Dashboard action, covered in Epic 04.
* Monthly scheduling — explicitly dropped from scope per spec step 07.
