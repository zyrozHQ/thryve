# Epic: Settings & Profile

**Epic Goal:** Give the user a simple Settings screen — profile editing, the Health Sync toggle (mirroring onboarding), and a Notifications entry point.

---

### Overview & Context

Covers `docs/spec/idea.md`'s Progress-tab home screen, renamed and simplified in `docs/spec/spec.md#10--progress-tab-settings-simplification` (the never-designed "Performance" section is dropped entirely).

* **Execution Order:** Epic 09 of 10
* **Jira:** [THRYV-130](https://zyrozhq.atlassian.net/browse/THRYV-130)
* **Depends On:** Epic 00 (Foundation & Tooling); Epic 01 (Onboarding) for the Physical Baseline data this screen lets the user edit.

---

### Scope

- Profile card: avatar photo, name, inline edit
- Tools group nav rows (Exercise Planner, Workout Diary — link into Epics 05/07)
- Data & Sync: Apple Health Sync toggle
- Account: Notifications nav row

---

### Stories in this Epic

- [x] [STORY-09-01 — View & Edit Profile](../stories/story-09-01-view-edit-profile.md)
- [x] [STORY-09-02 — Toggle Apple Health Data & Sync](../stories/story-09-02-toggle-health-sync.md)
- [x] [STORY-09-03 — Notifications Settings Entry Point](../stories/story-09-03-notifications-settings-entry.md)

---

### Definition of Done

- [x] The Settings screen is fully functional on the live app — profile editable, sync toggleable, notifications entry point navigable.
- [x] Every story above is complete per its own Acceptance Criteria.

---

### Out of Scope

* Any Performance/charts/stats content — deliberately dropped, per spec step 10.
* The reserved-but-undesigned placeholder slots (extra Tools/Data & Sync/Account items, "Log Out") — still undesigned, not part of this epic.
