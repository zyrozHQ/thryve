# Epic: Daily Habit Tracking

**Epic Goal:** Surface each day's due habits on the Dashboard, let the user check them off (reversibly, same-day), and maintain accurate historical/streak data via an end-of-day sweep — the core daily-tracking data model.

---

### Overview & Context

Implements the full model from `docs/spec/spec.md#07--habit-scheduling--daily-tracking-model`: dynamic due-list computation for today/future, completion-only DB writes, past dates read from storage, an end-of-day "missed" sweep, and independent per-day streaks.

* **Execution Order:** Epic 04 of 10
* **Jira:** [THRYV-56](https://zyrozhq.atlassian.net/browse/THRYV-56)
* **Depends On:** Epic 03 (Habit Management) — habits must exist before they can be tracked. Epic 00 (Foundation & Tooling) for the Dashboard shell.

---

### Scope

- `GET` today's/a future date's due-habit list, computed dynamically from each habit's config
- Check-off toggle (reversible same-day), writes a completion entry only on actual completion
- End-of-day scheduled sweep writing "missed" entries for due-but-incomplete habits
- Streak computation, independent per selected day for Specific Days habits; minimum-of-streaks displayed on the combined Habits-tab row

---

### Stories in this Epic

- [x] [STORY-04-01 — View Today's Due Habits on Dashboard](../stories/story-04-01-view-todays-due-habits.md)
- [x] [STORY-04-02 — Check Off / Un-check a Habit for Today](../stories/story-04-02-check-off-habit.md)
- [x] [STORY-04-03 — End-of-Day Missed Habit Sweep & Streak Calculation](../stories/story-04-03-end-of-day-missed-sweep-streaks.md)

---

### Definition of Done

- [ ] The Dashboard shows the full, correctly-filtered set of today's due habits (0 to N), checkable and reversible until end of day.
- [ ] A day that passes with an incomplete due habit correctly shows as missed in history and resets that day's streak.
- [ ] Every story above is complete per its own Acceptance Criteria.

---

### Out of Scope

* Habit creation/editing/deletion — Epic 03.
* Push reminder notifications — Epic 10.
