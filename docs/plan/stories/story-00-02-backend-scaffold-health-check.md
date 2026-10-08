# User Story: Backend Application Scaffold & Health Check

**As a** developer
**I want to** a running NestJS backend with a `/health` endpoint that confirms real MongoDB Atlas connectivity
**So that** every later feature module has a working, correctly-configured application to be added into

---

### **Overview & Context**
Stands up `backend/` per `docs/standards/backend.md`'s folder structure — `core/config`, `core/database`, `core/exceptions`, `core/interceptors`, `core/middleware` — and proves the whole chain (env config → DB connection → global pipes → response shape) actually works end-to-end via one real endpoint.

* **Jira:** [THRYV-4](https://zyrozhq.atlassian.net/browse/THRYV-4)
* **Epic / Parent:** [Epic 00 — Foundation & Tooling](../epics/epic-00-foundation-tooling.md)
* **Depends On:** [Story 00-01 — Nx/pnpm Monorepo Workspace Initialized](./story-00-01-nx-pnpm-workspace.md)

---

### **Acceptance Criteria**

- [x] **Criterion 1:** `nx serve backend` boots without errors against a real MongoDB Atlas connection string from `.env`.
- [x] **Criterion 2:** `GET /health` returns `200` with `{ data: { status: "ok", db: "connected" } }` when MongoDB is reachable.
- [x] **Criterion 3:** `GET /health` returns a non-2xx RFC 9457 Problem Details response when the DB is unreachable.
- [x] **Criterion 4:** Global `ValidationPipe({ whitelist: true })` and the RFC 9457 exception filter are wired at the app level, not per-controller.
- [x] **Criterion 5:** `.env.example` and `.env.test` exist and are documented in `README.md`'s "How to Run."

---

### **Technical Notes & Dependencies**

* **API Endpoints:** `GET /health`
* **Dependencies:** Story 00-01. A provisioned MongoDB Atlas cluster (external, not code).
* **Security / Compliance:** No auth on this app (single-user, no login) — `/health` is intentionally public.

---

### **Tasks**

- [x] **Backend Task:** `nx g @nx/nest:app backend`; add `core/config`, `core/database` (Mongoose `forRootAsync`), `core/exceptions` (RFC 9457 filter per `docs/standards/api.md`), `core/interceptors` (`{ data }` envelope), `core/middleware` (request-ID); `/health` via `@nestjs/terminus` with a Mongoose connectivity indicator.
- [x] **iOS Task:** N/A.
- [x] **Testing Task:** `backend/test/health.e2e-spec.ts` — write first (red), then implement to green, per `AGENTS.md`'s TDD cycle. Cover both the connected and DB-unreachable cases.
- [x] **Migration/Seed Task:** N/A — no schemas exist yet.

---

### **Out of Scope**

* Any feature module (Exercises, Habits, Workouts, etc.) — later epics.
* Swagger/OpenAPI docs — not decided as a project requirement yet.
