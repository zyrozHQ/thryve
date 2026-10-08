# User Story: Mandatory Workout Selfie

**As a** user
**I want** a workout to require a selfie before I can complete it
**So that** every completed workout has proof and a photo for its share card

---

### **Overview & Context**
Per [`docs/spec/spec.md#12-01`](../../spec/spec.md#12-01--mandatory-workout-selfie). This **changes** Story 06-04's "optional selfie" rule (spec §03): COMPLETE WORKOUT now needs every exercise DONE **and** an uploaded selfie. It's camera only; a denied permission shows an Open Settings prompt, and a failed upload shows Retry. The backend enforces the rule too.

* **Jira:** [THRYV-156](https://zyrozhq.atlassian.net/browse/THRYV-156)
* **Epic / Parent:** [Epic 12 — Workout Sharing](../epics/epic-12-workout-sharing.md)
* **Depends On:** [Story 06-04 — Capture a Workout Selfie](./story-06-04-capture-workout-selfie.md), [Story 06-05 — Complete a Workout & View Completion Summary](./story-06-05-complete-workout-summary.md)

---

### **Acceptance Criteria**

- [ ] **Criterion 1:** COMPLETE WORKOUT is disabled until every exercise is DONE **and** today's selfie has uploaded successfully.
- [ ] **Criterion 2:** With every exercise DONE and no selfie, a "Take a selfie to complete" hint shows above the button, and tapping it opens the camera.
- [ ] **Criterion 3:** While the selfie uploads, an uploading state shows, and COMPLETE WORKOUT stays disabled until it succeeds.
- [ ] **Criterion 4:** A failed upload shows an error with Retry, which re-sends the same photo without retaking it.
- [ ] **Criterion 5:** With camera access denied, the user sees "Camera access is needed to complete your workout" with an Open Settings button; there's no photo-library option.
- [ ] **Criterion 6:** `POST /workout-sessions/today/complete` returns 409 when today's session has no selfie.
- [ ] **Criterion 7:** Sessions logged before this change without a selfie still render in the Workout Diary and Session Detail.

Story is only "Done" when every criterion above is true **on the live app** — not just tests passing in isolation.

---

### **Technical Notes & Dependencies**

* **API Endpoints:** `POST /workout-sessions/today/complete` gains a selfie check (409 Problem Details, like the existing "not every exercise is marked done" conflict). Selfie upload is unchanged: `POST /workout-sessions/today/selfie/upload-url`, then `POST /workout-sessions/today/selfie/confirm`.
* **Dependencies:** The existing `CameraPermissionRepository` (`.denied` / `.unavailable`), `isUploadingSelfie`, `selfieErrorMessage` and `isShowingCameraDeniedAlert` in `TodayExerciseListViewModel`. Open Settings uses `UIApplication.openSettingsURLString`.
* **Security / Compliance:** None new. Existing selfie size and type validation stays.

---

### **Tasks**

- [ ] **Backend Task:** In `WorkoutSessionsService.completeToday()`, throw `ConflictException` when today's session has no `selfieKey`, checked after the existing "every exercise done" rule.
- [ ] **iOS Task:** Gate COMPLETE WORKOUT on all-done **and** an uploaded `selfieUrl` in `TodayExerciseListViewModel`; add the "Take a selfie to complete" hint (all done, no selfie), which starts the same capture flow as the header button.
- [ ] **iOS Task:** Keep the captured JPEG after a failed upload so a **Retry** action re-sends it without reopening the camera.
- [ ] **iOS Task:** Update the camera-denied alert copy to "Camera access is needed to complete your workout", with **Open Settings** (app Settings deep link) and Cancel.
- [ ] **Testing Task:** Backend e2e: complete with every exercise done but no selfie → 409; with a selfie → 201; the existing re-completion test still passes.
- [ ] **Testing Task:** iOS XCTests on the view model: the gate across (exercises done × selfie none/uploading/uploaded/failed); hint visibility; Retry re-sends the kept data; the denied status sets the alert.
- [ ] **Migration/Seed Task:** N/A. Existing sessions without a selfie are left as they are.

---

### **Out of Scope**

* The share card itself — [Story 12-02](./story-12-02-share-workout-card.md).
* Choosing a photo from the library; backfilling selfies for older sessions.
