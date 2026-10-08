# User Story: Toggle Apple Health Data & Sync

**As a** user
**I want to** turn Apple Health sync on or off from Settings, not just during onboarding
**So that** I can change my mind later without re-running onboarding

---

### **Overview & Context**
Per `docs/spec/idea.md`'s Settings screen: a Data & Sync section with an Apple Health Sync toggle, mirroring the sync set up during onboarding (`docs/spec/spec.md#05--onboarding-health-sync-screen`).

* **Jira:** [THRYV-132](https://zyrozhq.atlassian.net/browse/THRYV-132)
* **Epic / Parent:** [Epic 09 — Settings & Profile](../epics/epic-09-settings-profile.md)
* **Depends On:** [Story 01-03 — Health Sync Onboarding Step](./story-01-03-health-sync-onboarding-step.md)

---

### **Acceptance Criteria**

- [x] **Criterion 1:** The Data & Sync toggle reflects the current sync state accurately.
- [x] **Criterion 2:** Turning it on/off here has the same effect as the onboarding toggle (same underlying state).
- [x] **Criterion 3:** Toggling off here correctly stops the Dashboard's HealthKit-sourced widgets from updating (Story 08-01), without crashing them.

---

### **Technical Notes & Dependencies**

* **API Endpoints:** Reuses whatever persistence path Story 08-01 settled on (on-device vs. server); if server-side, `PATCH /profile` (sync flag).
* **Dependencies:** Story 01-03, Story 08-01 (for the persistence decision).
* **Security / Compliance:** HealthKit permission re-prompting handled as standard platform default.

---

### **Tasks**

- [x] **Backend Task:** Only if sync state is server-persisted (per Story 08-01's resolution) — otherwise N/A. _(N/A — 08-01 settled on on-device HealthKit reads; flag persisted on-device, see [log](../../workflow/09-02-toggle-health-sync.md))_
- [x] **iOS Task:** Data & Sync toggle UI, wired to the same underlying HealthKit-authorization state as onboarding.
- [x] **Testing Task:** iOS test confirming toggling here and toggling during onboarding converge on the same state.
- [x] **Migration/Seed Task:** N/A.

---

### **Out of Scope**

* Any new HealthKit metric beyond what Story 08-01 already surfaces.
