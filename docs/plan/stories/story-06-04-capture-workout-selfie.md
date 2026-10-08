# User Story: Capture a Workout Selfie

**As a** user
**I want to** optionally take a selfie at any point during my workout
**So that** I have proof-of-workout for this session, without it being a mandatory step

---

### **Overview & Context**
Per `docs/spec/spec.md#03--workout-completion--selfie-spec`: the header Selfie button is available any time during the session, not gated on exercise completion. Opens the camera, then a preview step (retake/confirm) — never auto-saved. Only one selfie per session; tapping again replaces it.

* **Jira:** [THRYV-92](https://zyrozhq.atlassian.net/browse/THRYV-92)
* **Epic / Parent:** [Epic 06 — Workout Execution](../epics/epic-06-workout-execution.md)
* **Depends On:** [Story 06-01 — View Dashboard Workout Card & Open Today's Exercise List](./story-06-01-dashboard-workout-card-todays-list.md)

---

### **Acceptance Criteria**

- [x] **Criterion 1:** The Selfie button is tappable at any point during the session, regardless of exercise-completion state.
- [x] **Criterion 2:** Tapping it opens the camera, then a retake/confirm preview — never an instant auto-save.
- [x] **Criterion 3:** Confirming uploads and attaches the selfie to today's session.
- [x] **Criterion 4:** Only one selfie is retained per session — re-capturing replaces the prior one (old one deleted from storage).
- [x] **Criterion 5:** If no selfie is ever taken, nothing downstream mentions or prompts for one.

---

### **Technical Notes & Dependencies**

* **API Endpoints:** `POST /workout-sessions/today/selfie` (multipart upload), `DELETE`/replace semantics on re-upload.
* **Dependencies:** Story 06-01; Cloudflare R2 credentials configured.
* **Security / Compliance:** Validate file type/size before upload; camera permission handled as standard platform-default (per spec step 03's flagged open item).

---

### **Tasks**

- [x] **Backend Task:** Cloudflare R2 integration (upload client), `POST /workout-sessions/today/selfie` storing the R2 object key on the session, deleting the previous object on replace.
- [x] **iOS Task:** Camera capture flow, retake/confirm preview, upload wiring, header Selfie button.
- [x] **Testing Task:** Backend e2e test for upload-then-replace (confirming the old object is cleaned up, not orphaned).
- [x] **Migration/Seed Task:** N/A.

---

### **Out of Scope**

* Displaying the selfie on the Completion Summary — [Story 06-05](./story-06-05-complete-workout-summary.md).
* Camera-permission-denied UX polish — standard platform default assumed, per spec step 03.
