# User Story: Edit an Exercise

**As the** app owner
**I want** to edit any field of an exercise, including its image and video URLs, with a live preview
**So that** I can fix missing or wrong media and details without touching the database by hand

---

### **Overview & Context**
Per [`docs/spec/spec.md#13-03`](../../spec/spec.md#13-03--edit-an-exercise). The iOS Exercise Video Demo plays video as a direct MP4 stream and loads images directly (Story 02-03), so only **direct, https, image or MP4 URLs** are accepted: no YouTube or page links. The URL check (`MediaUrlValidator`) built here is reused by Stories 13-06 and 13-07.

* **Jira:** [THRYV-174](https://zyrozhq.atlassian.net/browse/THRYV-174)
* **Epic / Parent:** [Epic 13 — Exercise Admin](../epics/epic-13-exercise-admin.md)
* **Depends On:** [Story 13-02 — Admin Web App & Exercise Browser](./story-13-02-admin-web-app-exercise-browser.md)

---

### **Acceptance Criteria**

- [ ] **Criterion 1:** Opening an exercise shows an edit form with every field: name, body parts, equipment, exercise type, target and synergist muscles, image URL, video URL.
- [ ] **Criterion 2:** Image and video previews render from the current URLs.
- [ ] **Criterion 3:** Saving rejects a URL that isn't https, isn't reachable, or isn't `image/*` (image field) / `video/mp4` (video field), with a clear message on that field; clearing a URL is allowed.
- [ ] **Criterion 4:** Name is required, at least one body part is required, and body parts and equipment come from the known lists.
- [ ] **Criterion 5:** Saved changes show in the iPhone app's Library and Exercise Video Demo on next load.
- [ ] **Criterion 6:** Every changed field is recorded in the exercise's `editedFields`, so it survives a re-seed.

Story is only "Done" when every criterion above is true **on the live app** — not just tests passing in isolation.

---

### **Technical Notes & Dependencies**

* **API Endpoints:** `PATCH /admin/exercises/:id` (422 Problem Details naming the field for a bad URL; 400 for other validation; 404 for an unknown id).
* **Dependencies:** Story 13-01 (`editedFields`); lists in `dataset/body_parts.json`, `equipment.json`, `muscles.json`, `synergist_muscles.json`.
* **Security / Compliance:** The validator only makes `HEAD` / 1-byte `GET` requests to https URLs, with a 5 s timeout; no media is downloaded or stored.

---

### **Tasks**

- [ ] **Backend Task:** `PATCH /admin/exercises/:id` with DTO validation; changed fields are added to `editedFields`; clearing a URL unsets it. — [THRYV-186](https://zyrozhq.atlassian.net/browse/THRYV-186)
- [ ] **Backend Task:** `MediaUrlValidator` (https, reachable, `image/*` or `video/mp4`, typed reasons). — [THRYV-187](https://zyrozhq.atlassian.net/browse/THRYV-187)
- [ ] **Web Task:** Exercise edit form with image/video preview, per-field errors and Edited badges. — [THRYV-188](https://zyrozhq.atlassian.net/browse/THRYV-188)
- [ ] **Testing Task:** PATCH e2e with the validator mocked; validator unit tests; a web form error test. — [THRYV-189](https://zyrozhq.atlassian.net/browse/THRYV-189)
- [ ] **Migration/Seed Task:** N/A.

---

### **Out of Scope**

* YouTube or embedded video; uploading media files.
* Editing `relatedExercises` or `sortPriority`.
