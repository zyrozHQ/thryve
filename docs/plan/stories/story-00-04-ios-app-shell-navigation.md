# User Story: iOS App Shell & 4-Tab Navigation

**As a** user
**I want to** open the app and see its real 4-tab structure
**So that** I can navigate between Workout, Habits, Library, and Progress from day one, with every later feature slotting into a screen that already exists

---

### **Overview & Context**
Establishes the SwiftUI project and MVVM base (`docs/standards/ios.md`) and the bottom tab bar confirmed in `docs/spec/idea.md`'s "App launch flow & navigation": Workout (`fitness_center`, active by default), Habits (`check_circle`), Library (`menu_book`), Progress (`insights`). Each tab's root screen is an empty container at this stage — later epics fill them in.

* **Jira:** [THRYV-6](https://zyrozhq.atlassian.net/browse/THRYV-6)
* **Epic / Parent:** [Epic 00 — Foundation & Tooling](../epics/epic-00-foundation-tooling.md)
* **Depends On:** [Story 00-02 — Backend Application Scaffold & Health Check](./story-00-02-backend-scaffold-health-check.md) (so the networking layer has something real to point at, even if unused this story).

---

### **Acceptance Criteria**

- [x] **Criterion 1:** Launching the app (**on a connected physical iPhone — project policy is real-device-only, never the simulator**; see AGENTS.md's iOS gotchas) shows a 4-tab bottom bar in the order Workout/Habits/Library/Progress, with the correct icons.
- [x] **Criterion 2:** Workout is the active/default tab on launch.
- [x] **Criterion 3:** Each tab shows an empty placeholder screen with the correct title — no crashes, no dead taps.
- [x] **Criterion 4:** A basic networking layer exists and successfully calls the backend's `/health` endpoint (visible in a debug log or simple placeholder), proving the app-to-backend connection works.

---

### **Technical Notes & Dependencies**

* **API Endpoints:** `GET /health` (smoke-test only, per Criterion 4).
* **Dependencies:** Story 00-02.
* **Security / Compliance:** N/A — no auth in this app.

---

### **Tasks**

- [x] **Backend Task:** None new — reuses `/health` from Story 00-02.
- [x] **iOS Task:** Xcode project setup (`apps/ios/`), SwiftUI `TabView` shell, MVVM base folder structure per `docs/standards/ios.md`, a minimal networking client (`URLSession`-based) that hits `/health`.
- [x] **Testing Task:** Basic XCTest/Swift Testing smoke test confirming the tab bar renders with 4 tabs in the correct order (per `AGENTS.md`'s note that iOS's formal TDD cycle isn't fully defined yet — this is a best-effort test, not a strict red/green cycle).
- [ ] **Migration/Seed Task:** N/A.

---

### **Out of Scope**

* Onboarding/Splash (comes before the tab shell on first launch) — [Epic 01](../epics/epic-01-onboarding.md).
* Any real screen content within the 4 tabs — every later epic.
