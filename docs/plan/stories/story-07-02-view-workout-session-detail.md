# User Story: View a Past Workout Session Detail

**As a** user
**I want to** tap a Ledger row and see that session's read-only recap
**So that** I can look back on a specific past workout, including its selfie

---

### **Overview & Context**
Per `docs/spec/idea.md`: Workout Session Detail shows the selfie (if taken) plus the same stat as the Ledger row (Exercise Count). Nothing on this screen is editable — no deleting/replacing the selfie, no re-opening the session.

* **Jira:** [THRYV-111](https://zyrozhq.atlassian.net/browse/THRYV-111)
* **Epic / Parent:** [Epic 07 — Workout History](../epics/epic-07-workout-history.md)
* **Depends On:** [Story 07-01 — Browse Workout Ledger / History](./story-07-01-browse-workout-ledger.md)

---

### **Acceptance Criteria**

- [ ] **Criterion 1:** Tapping a Ledger row (not its ⋮ menu) opens Session Detail for that session.
- [ ] **Criterion 2:** The screen shows the selfie if one was taken, Exercise Count always.
- [ ] **Criterion 3:** No edit or delete control exists anywhere on this screen.

---

### **Technical Notes & Dependencies**

* **API Endpoints:** `GET /workout-sessions/:id`
* **Dependencies:** Story 07-01.
* **Security / Compliance:** N/A.

---

### **Tasks**

- [ ] **Backend Task:** `GET /workout-sessions/:id` — read-only, resolving the selfie's R2 URL.
- [ ] **iOS Task:** Session Detail screen — read-only layout, selfie omitted (not blanked) when absent.
- [ ] **Testing Task:** Backend e2e tests for a session with and without a selfie.
- [ ] **Migration/Seed Task:** N/A.

---

### **Out of Scope**

* Any edit/delete affordance — explicitly a fixed historical record once logged.
