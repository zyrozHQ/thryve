# User Story: Health Sync Onboarding Step

**As a** new user
**I want to** optionally enable Apple Health sync as the final onboarding step
**So that** my health data can feed the Dashboard, without being blocked if I deny or skip it

---

### **Overview & Context**
Onboarding Step 02/02, fully redesigned in `docs/spec/spec.md#05--onboarding-health-sync-screen`: renamed "Health Sync" (`STAGE 02 // SYNC PROTOCOL`), just the Apple Health Integration card (Auto-Sync toggle with a brief sync animation + live metric mirror grid) — the source's undesigned habit-picker section is dropped entirely, since habits start empty.

* **Jira:** [THRYV-17](https://zyrozhq.atlassian.net/browse/THRYV-17)
* **Epic / Parent:** [Epic 01 — Onboarding](../epics/epic-01-onboarding.md)
* **Depends On:** [Story 01-02 — Physical Baseline & Weight Goals](./story-01-02-physical-baseline-weight-goals.md)

---

### **Acceptance Criteria**

- [x] **Criterion 1:** Screen title reads "Health Sync"; eyebrow reads "STAGE 02 // SYNC PROTOCOL"; progress bar shows 100%.
- [x] **Criterion 2:** No habit-selection UI renders anywhere on this screen.
- [x] **Criterion 3:** Turning Auto-Sync on plays a brief syncing animation, then shows live Resting HR/Step Pace/Burn Goal values.
- [x] **Criterion 4:** Denying the HealthKit permission prompt (or it being unavailable) does not block Continue in any way.
- [x] **Criterion 5:** Completing this step (Continue or Skip) always lands on the Dashboard with zero pre-created habits.

---

### **Technical Notes & Dependencies**

* **API Endpoints:** None required for HealthKit itself (on-device); if sync-state persistence is decided, reuses the Profile write from Story 01-02.
* **Dependencies:** Story 01-02; Epic 03 (Habit Management) doesn't block this — habits simply don't exist yet at this point, by design.
* **Security / Compliance:** HealthKit entitlement + Info.plist usage-description strings required (iOS platform requirement).

---

### **Tasks**

- [x] **Backend Task:** None required — sync-state persistence was decided against (stays local-only per Criterion 5's "carries forward as whatever it was left at"; no Profile field added).
- [x] **iOS Task:** Build the Health Sync screen, HealthKit permission request + Auto-Sync toggle with sync animation, live metric mirror grid, Skip/Continue routing to Dashboard.
- [x] **Testing Task:** Test both the permission-granted and permission-denied paths reach the Dashboard identically (non-blocking).
- [x] **Migration/Seed Task:** N/A — no backend task was triggered.

---

### **Out of Scope**

* Habit selection — deliberately removed; see [Epic 03](../epics/epic-03-habit-management.md) for how habits actually get created.
* Android/Health Connect equivalent — iOS-only for now.
