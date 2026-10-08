# User Story: Missing-Media Report & URL Import Scripts

**As the** app owner
**I want** a report of every exercise missing media and a way to import the URLs I find
**So that** I can fill the gaps in bulk, with every URL checked before it goes anywhere near the app

---

### **Overview & Context**
Per [`docs/spec/spec.md#13-06`](../../spec/spec.md#13-06--missing-media-report--url-import-scripts). The user chose **not** to use web search or scraping. Instead, one script exports what's missing to a CSV. The owner fills in URLs, and a second script validates them and stores the valid ones as **pending suggestions**. Nothing reaches the app until it's approved in the admin (Story 13-07). At the time of writing: 320 exercises have no image, 2,131 have no video, and 271 have neither.

* **Jira:** [THRYV-177](https://zyrozhq.atlassian.net/browse/THRYV-177)
* **Epic / Parent:** [Epic 13 — Exercise Admin](../epics/epic-13-exercise-admin.md)
* **Depends On:** [Story 13-01 — Admin API Access & Re-seed Protection](./story-13-01-admin-api-access-reseed-protection.md); `MediaUrlValidator` from [Story 13-03](./story-13-03-edit-exercise.md)

---

### **Acceptance Criteria**

- [ ] **Criterion 1:** `nx run backend:media-report` writes a CSV of every visible exercise missing an image or video: id, name, body parts, equipment, missing image, missing video, plus empty image URL / video URL columns to fill in.
- [ ] **Criterion 2:** `nx run backend:media-import --file=<csv>` reads the filled rows, validates each URL with the same rules as 13-03, and stores valid ones as pending suggestions; it never writes to exercises.
- [ ] **Criterion 3:** Invalid URLs are listed in a summary with the reason and aren't stored.
- [ ] **Criterion 4:** `--dry-run` validates and reports without writing anything.
- [ ] **Criterion 5:** Importing the same file twice doesn't create duplicate suggestions.
- [ ] **Criterion 6:** Both scripts run against production via `MONGODB_URI`, the same way the seed script does.

Story is only "Done" when every criterion above is true **on the live app** — not just tests passing in isolation.

---

### **Technical Notes & Dependencies**

* **API Endpoints:** None. These are CLI scripts using a Nest application context, like `src/scripts/seed-exercises.ts`.
* **Data:** New `media_suggestions` collection: `exerciseId`, `field` (`image` | `video`), `url`, `status` (`pending` | `approved` | `rejected`), `checkedAt`, `source: 'csv-import'`; unique on `exerciseId + field + url`.
* **Security / Compliance:** Only media the owner has the right to use should be imported. URLs are hot-linked (not copied) the same way as the existing dataset media.

---

### **Tasks**

- [ ] **Backend Task:** `media_suggestions` schema and repository. — [THRYV-197](https://zyrozhq.atlassian.net/browse/THRYV-197)
- [ ] **Backend Task:** `media-report` script and Nx target (CSV). — [THRYV-198](https://zyrozhq.atlassian.net/browse/THRYV-198)
- [ ] **Backend Task:** `media-import` script and Nx target, with validation, `--dry-run` and a summary. — [THRYV-199](https://zyrozhq.atlassian.net/browse/THRYV-199)
- [ ] **Testing Task:** Report and import script tests against the in-memory MongoDB. — [THRYV-200](https://zyrozhq.atlassian.net/browse/THRYV-200)
- [ ] **Migration/Seed Task:** First creation of the `media_suggestions` collection and its unique index. — [THRYV-201](https://zyrozhq.atlassian.net/browse/THRYV-201)

---

### **Out of Scope**

* Searching the web or scraping sites for media.
* Copying media into R2.
* Approving suggestions — [Story 13-07](./story-13-07-review-media-suggestions.md).
