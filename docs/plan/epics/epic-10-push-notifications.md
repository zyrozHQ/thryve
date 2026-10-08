# Epic: Habit Reminder Notifications

**Epic Goal:** Deliver habit reminder notifications as on-device local notifications, driven by each habit's Time of Day + Remind Me Before settings.

---

### Overview & Context

Backs the Habits' Reminders feature (`docs/spec/idea.md`'s Edit Existing form). Originally planned on Firebase Cloud Messaging; switched to local notifications (user decision, 2026-09-28) — see the Tech Stack row in `docs/spec/idea.md`.

* **Execution Order:** Epic 10 of 10 (last)
* **Jira:** [THRYV-141](https://zyrozhq.atlassian.net/browse/THRYV-141)
* **Depends On:** Epic 03 (Habit Management) — reminder settings live on the habit config. Epic 00 for the backend scaffold.

---

### Scope

- On-device repeating reminders per habit, at Time of Day minus Remind Me Before, only when Enable Notifications is on
- Kept in sync with habit create/edit/delete and re-synced on launch

---

### Stories in this Epic

- [x] [STORY-10-01 — Habit Reminder Notifications (Local)](../stories/story-10-01-habit-reminder-notifications.md)

---

### Definition of Done

- [x] A habit with reminders enabled actually delivers a local notification at the configured time, on a real device.
- [x] The story above is complete per its own Acceptance Criteria.

---

### Out of Scope

* Any notification type beyond habit reminders (no workout reminders, no marketing/engagement notifications).
