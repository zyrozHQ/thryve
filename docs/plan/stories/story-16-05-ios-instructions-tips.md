# User Story: Instructions & Tips on iOS Exercise Detail

**Story ID:** STORY-16-05
**Epic:** [EPIC-16 — Lyfta Catalog Rebuild](../epics/epic-16-lyfta-catalog-rebuild.md)
**Added:** 2026-10-18

**As a** user, **I want** to read how to do an exercise and its key tips on the Exercise Detail screen, **so that** I can do it correctly without looking it up elsewhere.

---

### **Overview & Context**

Exercise Detail (`ExerciseDetailView`, Story 02-03, also opened from Today's list in 06-03) shows the video or image, the target-muscles card and related exercises. The spec left out Description/Instructions/Key Tips because the old data had none (`docs/spec/spec.md#09`). Lyfta has instructions for 4,839 exercises and tips for 4,865.

* **Depends On:** Story 16-04

---

### **Acceptance Criteria**

- [x] **Criterion 1:** Under the target-muscles card, an **Instructions** section shows the numbered steps and a **Key Tips** section shows the tips as bullets.
- [x] **Criterion 2:** A section with no data is hidden entirely, never shown empty.
- [x] **Criterion 3:** The overview, if present, shows as a short paragraph above Instructions. Long text wraps; nothing is truncated.
- [x] **Criterion 4:** The same sections appear when the detail is opened from the Library, the Planner and Today's list.
- [x] **Criterion 5:** The styling follows `docs/spec/design-system.md` (section headers and card styling like the target-muscles card), in light and dark mode.

Story is only "Done" when every criterion above is true **on the live app** (physical iPhone) — not just tests passing in isolation.

---

### **Technical Notes & Dependencies**

* **API Endpoints:** `GET /exercises/:id` (16-04).
* **iOS:** `Exercise` model gains optional `instructions`, `tips`, `overview` (decoding stays tolerant of their absence); `ExerciseDetailViewModel` gets `has…` flags like `hasTargetMuscles`.
* **Spec:** update `docs/spec/idea.md` and `docs/spec/spec.md#09` (Instructions/Key Tips now exist).

---

### **Tasks**

- [x] **iOS Task:** model fields, view-model flags, the three sections in `ExerciseDetailView`.
- [x] **Testing Task:** view-model tests for the flags and decoding with and without the fields.
- [x] **Docs Task:** spec updates.

---

### **Implementation Decisions**

- 2026-10-19 — the screen fetches `GET /exercises/:id` for the text (list rows don't carry it).

---

### **Out of Scope**

- Variations, the beginner note and YouTube videos.
- Translating the text.
