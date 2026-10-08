# User Story: Admin API Access & Re-seed Protection

**As the** app owner
**I want** admin-only API access with its own key, and catalog edits that survive a re-seed
**So that** I can curate exercises safely without exposing write access through the iPhone app's key

---

### **Overview & Context**
Per [`docs/spec/spec.md#13-01`](../../spec/spec.md#13-01--admin-api-access--re-seed-protection). Today every endpoint sits behind one global `ApiKeyGuard` (`X-API-Key`). A website can't safely ship that key, and the admin needs write access the app doesn't. `seed-exercises.ts` upserts every dataset record with `$set`, so a re-seed would overwrite hand-edited fields. This story adds a second key for `/admin/*` and makes the seed skip edited fields and custom exercises.

* **Jira:** [THRYV-172](https://zyrozhq.atlassian.net/browse/THRYV-172)
* **Epic / Parent:** [Epic 13 — Exercise Admin](../epics/epic-13-exercise-admin.md)
* **Depends On:** [Story 02-01 — Exercise Dataset Seeded into MongoDB](./story-02-01-exercise-dataset-seeded.md)

---

### **Acceptance Criteria**

- [x] **Criterion 1:** In production the backend refuses to start without `ADMIN_API_KEY` (at least 32 characters, different from `API_KEY`).
- [x] **Criterion 2:** Every `/api/admin/*` request returns 401 Problem Details unless `X-Admin-Key` matches `ADMIN_API_KEY`; the app's `API_KEY` never grants admin access.
- [x] **Criterion 3:** `GET /api/admin/ping` returns 200 with the admin key.
- [x] **Criterion 4:** The existing app endpoints (e.g. `/api/planner/*`) also accept the admin key, so the admin web app can reuse them.
- [x] **Criterion 5:** Exercises gain `source` (`dataset` | `custom`) and `editedFields`; re-running the seed never overwrites a field listed in `editedFields` and never touches `custom` exercises.
- [x] **Criterion 6:** Re-seeding an untouched exercise still updates it from the dataset, as before.

Story is only "Done" when every criterion above is true **on the live app** — not just tests passing in isolation.

---

### **Technical Notes & Dependencies**

* **API Endpoints:** `GET /admin/ping`. Admin routes live in a new `AdminModule`.
* **Dependencies:** `core/auth/api-key.guard.ts` (pattern and timing-safe compare), `core/config/validation.schema.ts`, `src/scripts/seed-exercises.ts`.
* **Security / Compliance:** The admin key is never stored in any client bundle; it's set in Render's environment and typed into the local admin. No CORS change: the admin uses the Vite dev proxy.

---

### **Tasks**

- [x] **Backend Task:** `ADMIN_API_KEY` config validation, `AdminKeyGuard` (`X-Admin-Key`), `AdminModule` with `GET /admin/ping`; the global `ApiKeyGuard` also accepts a valid admin key. — [THRYV-179](https://zyrozhq.atlassian.net/browse/THRYV-179)
- [x] **Backend Task:** `source` and `editedFields` on the `Exercise` schema; the seed skips edited fields and `custom` documents. — [THRYV-180](https://zyrozhq.atlassian.net/browse/THRYV-180)
- [x] **Testing Task:** Admin guard e2e (none / app key / admin key), production config validation, seed protection e2e. — [THRYV-181](https://zyrozhq.atlassian.net/browse/THRYV-181)
- [x] **Migration/Seed Task:** N/A. Existing documents read as `source: dataset` with no edited fields.

---

### **Out of Scope**

* Multiple admin users or roles; rotating keys from the UI.
* The admin web app itself — [Story 13-02](./story-13-02-admin-web-app-exercise-browser.md).
