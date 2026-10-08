# User Story: Habit Reminder Notifications (Local)

**As a** user
**I want to** receive a notification before a habit's scheduled time, if I've enabled reminders for it
**So that** I don't forget to do it

---

### **Overview & Context**
Per `docs/spec/idea.md`'s Edit Existing form (Reminders: Enable Notifications + "Remind Me Before" 5/10/15/30 min/1 hour dropdown) and `README.md`'s Tech Stack. **Switched from Firebase Cloud Messaging to on-device local notifications** (user decision, 2026-09-28): for a single-user, no-accounts app, `UNUserNotificationCenter` calendar triggers need no Firebase project, APNs key, device-token storage, or server-side scheduler — reminders are scheduled on the phone, fire offline, and use the phone's own timezone. **Simple repeating reminders** were chosen explicitly: a reminder still fires on a day the habit was already checked off (repeating triggers can't skip a single occurrence) — accepted as the trade-off.

* **Jira:** [THRYV-143](https://zyrozhq.atlassian.net/browse/THRYV-143)
* **Epic / Parent:** [Epic 10 — Habit Reminder Notifications](../epics/epic-10-push-notifications.md)
* **Depends On:** [Epic 03 — Habit Management](../epics/epic-03-habit-management.md) (reminder settings live on the habit config); [Story 09-03 — Notifications Settings Entry Point](./story-09-03-notifications-settings-entry.md) (`NotificationPermissionRepository`, permission status)

---

### **Acceptance Criteria**

- [x] **Criterion 1:** A habit with Enable Notifications on delivers a local notification at `timeOfDay` minus its Remind Me Before offset, repeating on every day the habit is due.
- [x] **Criterion 2:** A habit with notifications off, or a deleted habit, has no pending reminder.
- [x] **Criterion 3:** A Specific Days habit only fires on its selected day(s), matching Epic 04's due-date logic — including when the offset crosses midnight (e.g. a Monday 00:10 habit with a 30 min offset fires Sunday 23:40).
- [x] **Criterion 4:** Creating, editing, or deleting a habit updates its pending reminders immediately; on launch, pending reminders are re-synced from `GET /habits` so they can't drift from the server's habit list.
- [x] **Criterion 5:** If notification permission hasn't been asked yet, turning on a habit's reminder asks for it; if it's denied, nothing is scheduled and the habit form says so (pointing to Settings → Notifications).
- [x] **Criterion 6:** Delivery is verified on a real device.

---

### **Technical Notes & Dependencies**

* **API Endpoints:** None new — reads the existing `GET /habits`.
* **Scheduling:** One repeating `UNCalendarNotificationTrigger` per reminder: Daily → hour/minute only; Specific Days → one per selected weekday (hour/minute/weekday). Notification identifiers are derived from the habit id (e.g. `habit-<id>-<weekday>`) so a habit's reminders can be replaced/removed as a set.
* **Limit:** iOS keeps at most 64 pending notifications per app — 1 per Daily habit, 1 per selected day per Specific Days habit. Ample for one person's habits; if exceeded, schedule the first 64 and log it rather than failing.
* **Dependencies:** Epic 03, Story 09-03.
* **Security / Compliance:** Nothing leaves the device.

---

### **Tasks**

- [x] **Backend Task:** N/A — no device tokens, no server scheduler.
- [x] **iOS Task:** A `HabitReminderScheduler` (protocol + `UNUserNotificationCenter` implementation) that computes and (re)schedules each habit's reminders; call it from habit create/edit/delete and a launch-time re-sync; permission prompt + denied messaging on the Edit Existing form.
- [x] **Testing Task:** iOS unit tests for the pure schedule computation (offset subtraction, midnight/weekday rollover, Daily vs. Specific Days, reminders-off → none) and for create/edit/delete/launch calling the scheduler correctly; manual on-device delivery check.
- [x] **Migration/Seed Task:** N/A.

---

### **Out of Scope**

* Any notification type beyond habit reminders.
* Skipping a reminder on a day the habit is already done (would need rolling one-off notifications instead of repeating ones — explicitly not chosen).
* Tapping a notification to deep-link to the habit — nice-to-have, confirm at implementation time.
* Android — deferred with the rest of the Android client (would need its own local scheduling, e.g. `AlarmManager`/WorkManager).
