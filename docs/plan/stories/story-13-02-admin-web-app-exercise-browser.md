# User Story: Admin Web App & Exercise Browser

**As the** app owner
**I want** a local admin web app that lists every exercise with search, filters and missing-media counts
**So that** I can see the whole catalog and exactly which exercises still need an image or video

---

### **Overview & Context**
Per [`docs/spec/spec.md#13-02`](../../spec/spec.md#13-02--admin-web-app--exercise-browser). This is the project's first web frontend: a new Nx project `apps/admin` (React + Vite, per `docs/standards/frontend.md`). It's run locally with `nx serve admin`, and the Vite dev proxy forwards `/api` to the production backend, so no hosting and no CORS are needed.

* **Jira:** [THRYV-173](https://zyrozhq.atlassian.net/browse/THRYV-173)
* **Epic / Parent:** [Epic 13 — Exercise Admin](../epics/epic-13-exercise-admin.md)
* **Depends On:** [Story 13-01 — Admin API Access & Re-seed Protection](./story-13-01-admin-api-access-reseed-protection.md)

---

### **Acceptance Criteria**

- [ ] **Criterion 1:** `nx serve admin` starts the app on my laptop; API calls go through the Vite dev proxy to the production API (overridable for local), with no CORS change on the backend.
- [ ] **Criterion 2:** A login page asks for the admin key, checks it with `GET /api/admin/ping`, and keeps it in this browser tab only (`sessionStorage`); a wrong key shows an error, and Sign out clears it.
- [ ] **Criterion 3:** The exercise table lists every exercise, paginated: name, body parts, equipment, image thumbnail and a video badge, in the Library's order.
- [ ] **Criterion 4:** Search by name and the body-part filter combine.
- [ ] **Criterion 5:** A Missing filter (All / Missing image / Missing video / Missing both) shows a live count for each option that matches the database.
- [ ] **Criterion 6:** Hidden exercises are excluded by default; "Show hidden" includes them, clearly marked.

Story is only "Done" when every criterion above is true **on the live app** — not just tests passing in isolation.

---

### **Technical Notes & Dependencies**

* **API Endpoints:** `GET /admin/exercises?missing=&search=&bodyPart=&includeHidden=&page=&limit=`, `GET /admin/exercises/stats`, `GET /admin/ping`.
* **Dependencies:** Story 13-01; `PaginatedResponse` (`core/interceptors/paginated-response.ts`); body-part list from `dataset/body_parts.json`.
* **Security / Compliance:** The key lives in `sessionStorage` only (cleared when the tab closes); any 401 returns to login.

---

### **Tasks**

- [ ] **Backend Task:** `GET /admin/exercises` with missing/search/bodyPart/includeHidden filters, plus `GET /admin/exercises/stats` counts. — [THRYV-182](https://zyrozhq.atlassian.net/browse/THRYV-182)
- [ ] **Web Task:** Scaffold `apps/admin` (React + Vite, Nx), dev proxy, API client adding `X-Admin-Key`; README How to Run. — [THRYV-183](https://zyrozhq.atlassian.net/browse/THRYV-183)
- [ ] **Web Task:** Login/sign-out and the exercise table with search, body-part and Missing filters, counts, Show hidden. — [THRYV-184](https://zyrozhq.atlassian.net/browse/THRYV-184)
- [ ] **Testing Task:** Backend e2e for filters and counts; web tests (Vitest + React Testing Library) for login and filters. — [THRYV-185](https://zyrozhq.atlassian.net/browse/THRYV-185)
- [ ] **Migration/Seed Task:** N/A.

---

### **Out of Scope**

* Editing, creating or hiding exercises — Stories 13-03 / 13-04.
* Hosting the admin anywhere other than the owner's laptop.
