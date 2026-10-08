# User Story: Share Workout Card

**As a** user
**I want to** share a branded image of my completed workout
**So that** I can post it to my story or send it to friends straight from the app

---

### **Overview & Context**
Per [`docs/spec/spec.md#12-02`](../../spec/spec.md#12-02--share-workout-card). The Completion Summary gains a **Share** action that renders a 9:16 card on the device (the selfie, "N exercises completed", and a Thryve watermark) and opens the iOS share sheet. **The card's visual layout comes from a design the user will supply. This story is blocked until it arrives.**

* **Jira:** [THRYV-157](https://zyrozhq.atlassian.net/browse/THRYV-157)
* **Epic / Parent:** [Epic 12 — Workout Sharing](../epics/epic-12-workout-sharing.md)
* **Depends On:** [Story 12-01 — Mandatory Workout Selfie](./story-12-01-mandatory-workout-selfie.md); the user's card design

---

### **Acceptance Criteria**

- [ ] **Criterion 1:** The Completion Summary has a Share action; no other screen does.
- [ ] **Criterion 2:** Share renders a 9:16 (1080×1920) card with the selfie, "N exercises completed", and a Thryve watermark, matching the supplied design.
- [ ] **Criterion 3:** The card opens in the iOS share sheet, and Save Image adds it to Photos.
- [ ] **Criterion 4:** Cancelling or finishing the share returns to the Completion Summary; Done still goes to the Workout Diary.
- [ ] **Criterion 5:** The card works when the Summary is reached after an app relaunch, using the selfie downloaded from its signed URL.
- [ ] **Criterion 6:** While the card is being prepared, the Share button shows a preparing state; a failure shows "Couldn't prepare the image. Try again."

Story is only "Done" when every criterion above is true **on the live app** — not just tests passing in isolation.

---

### **Technical Notes & Dependencies**

* **API Endpoints:** None new. The selfie comes from memory or the existing signed `selfieUrl` on the completion summary response.
* **Dependencies:** SwiftUI `ImageRenderer` (iOS 16+) to render a card view to a `UIImage`; `ShareLink` or `UIActivityViewController` for the share sheet; `NSPhotoLibraryAddUsageDescription` in `project.yml`'s Info.plist properties so Save Image works.
* **Security / Compliance:** The card isn't uploaded or stored anywhere; it exists only for the share.

---

### **Tasks**

- [ ] **Backend Task:** N/A.
- [ ] **iOS Task:** `WorkoutShareCardView`, built from the user's design with design-system tokens and a Thryve watermark asset, rendered off-screen at 1080×1920 via `ImageRenderer`.
- [ ] **iOS Task:** Share action on `CompletionSummaryView`: get the selfie (local image, else download `selfieUrl`), render the card, and present the share sheet with preparing and error states.
- [ ] **iOS Task:** Add `NSPhotoLibraryAddUsageDescription` to `apps/ios/project.yml` and regenerate.
- [ ] **Testing Task:** iOS XCTests: the card renders at 1080×1920 with the right exercise count; the view model covers the selfie source (local vs. downloaded) and the preparing, error and ready states.
- [ ] **Migration/Seed Task:** N/A.

---

### **Out of Scope**

* Sharing from the Workout Diary, Session Detail or past days.
* Direct Instagram Stories integration; captions or links; date, exercise names or other stats on the card.
