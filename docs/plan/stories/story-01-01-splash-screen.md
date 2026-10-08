# User Story: Splash Screen

**As a** user
**I want to** see a branded launch/boot sequence when I open the app
**So that** the app feels polished and I know it's loading before it takes me to onboarding or the Dashboard

---

### **Overview & Context**
Per `docs/spec/idea.md`'s "5. Splash" pillar: a "boot sequence" screen (wordmark, tagline, centerpiece logo, animated progress bar with cycling status lines, ambient HUD effects) shown on **every** launch — first launch routes to Onboarding after, every other launch routes straight to Dashboard.

* **Jira:** [THRYV-15](https://zyrozhq.atlassian.net/browse/THRYV-15)
* **Epic / Parent:** [Epic 01 — Onboarding](../epics/epic-01-onboarding.md)
* **Depends On:** [Story 00-04 — iOS App Shell & 4-Tab Navigation](./story-00-04-ios-app-shell-navigation.md)

---

### **Acceptance Criteria**

- [x] **Criterion 1:** Splash renders on every app launch (wordmark "THRYVE HABBIT", tagline, logo, progress bar, status lines).
- [x] **Criterion 2:** On first launch ever, Splash routes to Onboarding (Story 01-02) after completing.
- [x] **Criterion 3:** On every subsequent launch, Splash routes straight to the Dashboard.
- [x] **Criterion 4:** "First launch" state persists correctly across app restarts (not re-triggered by a simple relaunch).

---

### **Technical Notes & Dependencies**

* **API Endpoints:** None — purely a client-side launch screen and local "has onboarded" flag.
* **Dependencies:** Story 00-04.
* **Security / Compliance:** N/A.

---

### **Tasks**

- [x] **Backend Task:** N/A.
- [x] **iOS Task:** Build the Splash view (animation/status-line sequence), a local persisted "has completed onboarding" flag (e.g. `UserDefaults`), and the launch-routing logic (Splash → Onboarding vs. Splash → Dashboard).
- [x] **Testing Task:** Test both launch-routing branches (first-launch vs. returning-user) against the persisted flag.
- [x] **Migration/Seed Task:** N/A.

---

### **Out of Scope**

* Onboarding's actual content — Stories 01-02/01-03.
* Any backend-tracked "user has onboarded" state — this is a local/device flag, single-user app, no accounts.
