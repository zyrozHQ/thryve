# User Story: Habit Reminder Notifications via FCM

**As a** user
**I want to** receive a push notification before a habit's scheduled time, if I've enabled reminders for it
**So that** I don't forget to do it

---

### **Overview & Context**
Per `docs/spec/idea.md`'s Edit Existing form (Reminders: Enable Notifications + "Remind Me Before" 5/10/15/30 min/1 hour dropdown) and `README.md`'s Tech Stack (Firebase Cloud Messaging, both platforms — iOS only in current scope).

* **Epic / Parent:** [Epic 10 — Push Notifications](../epics/epic-10-push-notifications.md)
* **Depends On:** [Epic 03 — Habit Management](../epics/epic-03-habit-management.md) (reminder settings live on the habit config); [Story 00-02 — Backend Application Scaffold & Health Check](./story-00-02-backend-scaffold-health-check.md)

---

### **Acceptance Criteria**

- [ ] **Criterion 1:** A habit with Enable Notifications on and a Remind Me Before value delivers a push notification at `timeOfDay` minus that offset.
- [ ] **Criterion 2:** A habit with notifications off never triggers a push.
- [ ] **Criterion 3:** A Specific Days habit only triggers on its selected day(s), matching the same due-date logic as Epic 04.
- [ ] **Criterion 4:** Notification delivery is verified on a real device (simulator push is unreliable/unsupported for FCM).

---

### **Technical Notes & Dependencies**

* **API Endpoints:** `POST /devices/register` (FCM token registration); no other new endpoint — dispatch is server-scheduled.
* **Dependencies:** Epic 03, Story 00-02, a configured Firebase project.
* **Security / Compliance:** Device tokens stored server-side; no other PII beyond what's already in the Profile.

---

### **Tasks**

- [ ] **Backend Task:** FCM Admin SDK integration, device-token registration endpoint/collection, a scheduled job (`@nestjs/schedule`) matching each habit's `timeOfDay`/`remindBeforeMinutes`/`selectedDays` against the current time and dispatching via FCM.
- [ ] **iOS Task:** FCM SDK integration, push-permission request, token registration on launch/login-equivalent, notification-tap handling (deep-link to the relevant habit, if desired — confirm scope at implementation time).
- [ ] **Testing Task:** Backend unit tests for the dispatch-matching logic (time/offset/day-of-week correctness); manual device verification for actual delivery (FCM can't be meaningfully e2e-tested in CI).
- [ ] **Migration/Seed Task:** First creation of a `device-tokens` collection.

---

### **Out of Scope**

* Any notification type beyond habit reminders.
* Android/FCM-on-Android — deferred with the rest of the Android client.
