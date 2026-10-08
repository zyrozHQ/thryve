# User Story: View & Edit Profile

**As a** user
**I want to** view and edit my profile (name, avatar) and my physical baseline stats
**So that** I can correct or update my details after onboarding without starting over

---

### **Overview & Context**
Per `docs/spec/idea.md`'s Settings screen (renamed from "Performance & Settings" in `docs/spec/spec.md#10--progress-tab-settings-simplification`): Profile card — avatar photo, name, inline edit affordance.

* **Jira:** [THRYV-131](https://zyrozhq.atlassian.net/browse/THRYV-131)
* **Epic / Parent:** [Epic 09 — Settings & Profile](../epics/epic-09-settings-profile.md)
* **Depends On:** [Story 01-02 — Physical Baseline & Weight Goals](./story-01-02-physical-baseline-weight-goals.md) (this story edits what that one captured)

---

### **Acceptance Criteria**

- [x] **Criterion 1:** The Settings screen's Profile card shows the current avatar and name.
- [x] **Criterion 2:** Name is editable inline; avatar is replaceable via photo picker/camera. _(avatar live-verified 2026-09-29 — private bucket, signed read URLs)_
- [x] **Criterion 3:** Physical baseline values (weight, goal, height, body fat) from onboarding are viewable and editable somewhere reachable from this screen.
- [x] **Criterion 4:** Changes persist and are reflected immediately on return to Settings.

---

### **Technical Notes & Dependencies**

* **API Endpoints:** `GET /profile`, `PATCH /profile`
* **Dependencies:** Story 01-02 (same underlying Profile module).
* **Security / Compliance:** No auth — single implicit profile document.

---

### **Tasks**

- [x] **Backend Task:** Flesh out the Profile module from Story 01-02's minimal version — `GET`/`PATCH /profile` covering name, avatar, and physical-baseline fields; Cloudflare R2 upload for the avatar photo. _(done; verified against real R2 2026-09-29)_
- [x] **iOS Task:** Settings screen's Profile card — display + inline edit, avatar picker.
- [x] **Testing Task:** Backend e2e tests for profile read/update, including avatar upload/replace.
- [x] **Migration/Seed Task:** N/A — extends the existing Profile schema from Story 01-02.

---

### **Out of Scope**

* Data & Sync toggle — [Story 09-02](./story-09-02-toggle-health-sync.md).
* Notifications entry point — [Story 09-03](./story-09-03-notifications-settings-entry.md).
