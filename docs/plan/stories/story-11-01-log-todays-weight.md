# User Story: Log Today's Weight

**As a** user
**I want to** log my weight once a day
**So that** I build up a history to track my progress against

---

### **Overview & Context**
Designed with the user on 2026-09-29 — full spec: [`docs/spec/spec.md#11-01`](../../spec/spec.md#11-01--log-todays-weight). A **Weight Log** row in the Progress tab's tools group opens a Weight Log screen: today's entry at the top, past entries below.

* **Jira:** [THRYV-144](https://zyrozhq.atlassian.net/browse/THRYV-144)
* **Epic / Parent:** [Epic 11 — Weight Tracking](../epics/epic-11-weight-tracking.md)
* **Depends On:** [Story 09-01 — View & Edit Profile](./story-09-01-view-edit-profile.md) (Settings screen, Profile module)

---

### **Acceptance Criteria**

- [x] **Criterion 1:** Settings' tools group has a **Weight Log** row that opens the Weight Log screen.
- [x] **Criterion 2:** With nothing logged today, the screen offers a kg field and a Log button; logging creates today's entry.
- [x] **Criterion 3:** With today already logged, the screen shows it and lets the user edit it; saving updates the same entry — never a second one for the day.
- [x] **Criterion 4:** Past entries are listed newest first, read-only; there is no way to add, edit or delete a past day's entry, or to log a future date.
- [x] **Criterion 5:** Logging or editing today's weight also sets the profile's current weight.
- [x] **Criterion 6:** Weight is in kg; an empty, zero, negative or implausible value is rejected with a clear message.

---

### **Technical Notes & Dependencies**

* **API Endpoints:** `PUT /weight-logs/today` (`{ weightKg }`) — upserts today's entry (server-local date) and the profile's `currentWeightKg`; `GET /weight-logs` — every entry, newest first. No endpoint takes a date, so past and future days can't be written at all.
* **Data:** new `weight_logs` collection, one document per date (`date` unique).
* **Security / Compliance:** Single user, no auth (same as the rest of the app).

---

### **Tasks**

- [x] **Backend Task:** `WeightLogsModule` — schema (unique `date`), repository (upsert, list), service (today-only upsert + profile sync), controller, DTOs.
- [x] **iOS Task:** Weight Log row in Settings; Weight Log screen (today's log/edit card, read-only history).
- [x] **Testing Task:** Backend e2e (create, update-in-place, validation, list order, profile sync); iOS view-model tests (log, edit, validation, history).
- [x] **Migration/Seed Task:** First creation of the `weight_logs` collection.

---

### **Out of Scope**

* The Dashboard weight trend (a later story).
* LBS entry; editing or deleting past entries.
