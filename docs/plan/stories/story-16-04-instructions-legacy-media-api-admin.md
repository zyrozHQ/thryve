# User Story: Instructions, Tips & Legacy Media in the API and Admin

**Story ID:** STORY-16-04
**Epic:** [EPIC-16 — Lyfta Catalog Rebuild](../epics/epic-16-lyfta-catalog-rebuild.md)
**Added:** 2026-10-18

**As the** owner of Thryve, **I want** the API and admin to expose instructions, tips, overview and the legacy media, **so that** the app can show them and I can review or correct them in the admin.

---

### **Overview & Context**

After 16-02 the documents hold the new fields, but `ExerciseResponseDto` and the admin DTOs don't return them. `imageUrl`/`videoUrl` keep their meaning (the URL to show), so existing clients are unaffected.

* **Depends On:** Story 16-02

---

### **Acceptance Criteria**

- [x] **Criterion 1:** `GET /exercises/:id` returns `instructions`, `tips` and `overview` when present, omitted otherwise. The list endpoint (`GET /exercises`) stays as it is (no extra payload per row).
- [x] **Criterion 2:** The admin exercise detail shows and edits instructions and tips (one item per line), overview, and both legacy URLs. Edits are recorded in `editedFields`, so a re-seed keeps them.
- [x] **Criterion 3:** The admin can switch an exercise's image or video to its legacy URL with one action (useful when Lyfta's link breaks). The switch is recorded in `editedFields`.
- [x] **Criterion 4:** The admin's "Missing image/video" counts and filters still count only `imageUrl`/`videoUrl`.
- [x] **Criterion 5:** All changes are additive. The current iOS build keeps working against the new API unchanged.

Story is only "Done" when every criterion above is true **on the live app** — not just tests passing in isolation.

---

### **Technical Notes & Dependencies**

* **API Endpoints:** `GET /exercises/:id`, `GET/PATCH /admin/exercises/:id` (+ new optional fields in the DTOs, `class-validator` arrays of strings with length limits).
* **Shared types:** extend the exercise detail type in `@shared-types`.

---

### **Tasks**

- [x] **Backend Task:** response DTOs and admin update DTO; `editedFields` for the new fields.
- [x] **Backend Task:** admin "use legacy media" action (a PATCH of `imageUrl`/`videoUrl` from the legacy value is enough).
- [x] **Admin Task:** detail/edit form fields; legacy media preview and switch button.
- [x] **Testing Task:** e2e for the detail fields (present, absent), the admin edit and re-seed protection; admin RTL tests.

---

### **Implementation Decisions**

- 2026-10-19 — the "use legacy media" action is the edit form's "Use previous image/video" button; no new endpoint. Admin hide/unhide clears `hiddenReason`.

---

### **Out of Scope**

- Displaying them on iOS (16-05).
- Search over instructions text.
