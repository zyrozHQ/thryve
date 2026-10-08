# User Story: Physical Baseline & Weight Goals

**As a** new user
**I want to** enter my current weight, goal weight, height, and body fat during onboarding
**So that** the app has a starting baseline and can tell me whether I'm on a cut, bulk, or maintenance protocol

---

### **Overview & Context**
Onboarding Step 01/02 per `docs/spec/idea.md`: Current Weight and Target Goal Weight cards (stepper + range slider), a live-computed CUT/BULK/MAINTENANCE delta badge, Height/Body Fat compact card, a KG/CM ↔ LBS/IN unit toggle affecting every value live, and Skip/Continue footer actions.

* **Jira:** [THRYV-16](https://zyrozhq.atlassian.net/browse/THRYV-16)
* **Epic / Parent:** [Epic 01 — Onboarding](../epics/epic-01-onboarding.md)
* **Depends On:** [Story 01-01 — Splash Screen](./story-01-01-splash-screen.md)

---

### **Acceptance Criteria**

- [x] **Criterion 1:** User can set Current Weight and Target Goal Weight via stepper (±0.5) and slider (45–160kg).
- [x] **Criterion 2:** The goal label live-updates as CUT PROTOCOL / BULK PROTOCOL / MAINTENANCE based on target vs. current.
- [x] **Criterion 3:** Height and Est. Body Fat are settable via ±1 steppers.
- [x] **Criterion 4:** The KG/CM ↔ LBS/IN toggle converts every value on screen live, without losing precision.
- [x] **Criterion 5:** Skip jumps straight to the Dashboard; Continue proceeds to Health Sync (Story 01-03).
- [x] **Criterion 6:** Entered data persists to the backend profile (not just local state).

---

### **Technical Notes & Dependencies**

* **API Endpoints:** `POST /profile/physical-baseline` (or equivalent on the single implicit profile document — finalized alongside Epic 09's profile work, but this story needs write access now).
* **Dependencies:** Story 01-01; Story 00-02 (backend must be reachable).
* **Security / Compliance:** No auth — single implicit profile, no per-user scoping needed.

---

### **Tasks**

- [x] **Backend Task:** Minimal Profile module (schema: weight, goalWeight, height, bodyFat, units) with a write endpoint — full profile module fleshed out in Epic 09; this story only needs the fields it captures.
- [x] **iOS Task:** Build the Physical Baseline screen (steppers, sliders, unit toggle, live CUT/BULK/MAINTENANCE label), wire Skip/Continue.
- [x] **Testing Task:** Backend e2e test for the profile write endpoint; iOS test for the CUT/BULK/MAINTENANCE label's derivation logic across boundary cases (target == current, etc.).
- [x] **Migration/Seed Task:** Profile schema creation (first use of this collection).

---

### **Out of Scope**

* Editing this data after onboarding — Epic 09's profile editing.
* Health Sync — Story 01-03.
