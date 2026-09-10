# Epic: Push Notifications

**Epic Goal:** Deliver habit reminder notifications via Firebase Cloud Messaging, driven by each habit's Time of Day + Remind Me Before settings.

---

### Overview & Context

Backs the Habits' Reminders feature (`docs/spec/idea.md`'s Edit Existing form, Tech Stack's FCM decision).

* **Execution Order:** Epic 10 of 10 (last)
* **Depends On:** Epic 03 (Habit Management) — reminder settings live on the habit config. Epic 00 for the backend scaffold.

---

### Scope

- FCM device-token registration
- Scheduled dispatch matching each habit's Time of Day, offset by Remind Me Before, only when Enable Notifications is on

---

### Stories in this Epic

- [ ] [STORY-10-01 — Habit Reminder Notifications via FCM](../stories/story-10-01-habit-reminder-notifications.md)

---

### Definition of Done

- [ ] A habit with reminders enabled actually delivers a push notification at the configured time, on a real device.
- [ ] The story above is complete per its own Acceptance Criteria.

---

### Out of Scope

* Any notification type beyond habit reminders (no workout reminders, no marketing/engagement notifications).
