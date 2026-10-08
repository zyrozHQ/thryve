# User Story: Review Media Suggestions

**As the** app owner
**I want** to review imported media suggestions with a preview and approve or reject each
**So that** only media I've actually looked at goes live in the app

---

### **Overview & Context**
Per [`docs/spec/spec.md#13-07`](../../spec/spec.md#13-07--review-media-suggestions). This is the admin side of Story 13-06's import. An approval writes the URL into the exercise exactly as a manual edit would (Story 13-03), including recording it in `editedFields` so it survives a re-seed.

* **Jira:** [THRYV-178](https://zyrozhq.atlassian.net/browse/THRYV-178)
* **Epic / Parent:** [Epic 13 — Exercise Admin](../epics/epic-13-exercise-admin.md)
* **Depends On:** [Story 13-06 — Missing-Media Report & URL Import Scripts](./story-13-06-missing-media-report-url-import.md); [Story 13-03 — Edit an Exercise](./story-13-03-edit-exercise.md)

---

### **Acceptance Criteria**

- [ ] **Criterion 1:** A Media suggestions page lists pending suggestions with the exercise name, field, URL and a preview, plus a pending count.
- [ ] **Criterion 2:** Approve writes the URL into the exercise, records the field in `editedFields`, and marks the suggestion approved; the exercise drops out of the matching Missing filter.
- [ ] **Criterion 3:** Reject marks the suggestion rejected and it no longer shows as pending.
- [ ] **Criterion 4:** "Approve all on this page" works after a confirmation.
- [ ] **Criterion 5:** The URL is re-checked on approve; if it's now broken, an error shows and the suggestion stays pending.
- [ ] **Criterion 6:** If the exercise already has that field filled, approving asks before replacing it.

Story is only "Done" when every criterion above is true **on the live app** — not just tests passing in isolation.

---

### **Technical Notes & Dependencies**

* **API Endpoints:** `GET /admin/media-suggestions?status=&page=&limit=`, `POST /admin/media-suggestions/:id/approve` (409 when the field is already filled unless `replace=true`), `POST /admin/media-suggestions/:id/reject`, `POST /admin/media-suggestions/approve-batch`.
* **Dependencies:** Story 13-06 (`media_suggestions`), Story 13-03 (`MediaUrlValidator`, edit semantics).
* **Security / Compliance:** N/A.

---

### **Tasks**

- [ ] **Backend Task:** Media-suggestions list, approve, reject and batch-approve endpoints. — [THRYV-202](https://zyrozhq.atlassian.net/browse/THRYV-202)
- [ ] **Web Task:** Media suggestions review page with previews, approve/reject, approve-all and the replace confirmation. — [THRYV-203](https://zyrozhq.atlassian.net/browse/THRYV-203)
- [ ] **Testing Task:** Suggestion review e2e and web tests. — [THRYV-204](https://zyrozhq.atlassian.net/browse/THRYV-204)
- [ ] **Migration/Seed Task:** N/A — the collection is created in 13-06.

---

### **Out of Scope**

* Editing a suggested URL in the queue (reject it and edit the exercise directly instead).
* Automatically approving suggestions.
