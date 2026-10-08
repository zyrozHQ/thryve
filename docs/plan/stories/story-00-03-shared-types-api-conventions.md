# User Story: Shared Types Package & API Response Conventions

**As a** developer
**I want to** a `packages/shared-types` package exporting the project's response envelope and RFC 9457 error types
**So that** the backend (and future iOS networking layer, via generated/mirrored types) share one consistent contract instead of drifting per-module

---

### **Overview & Context**
Codifies `docs/standards/api.md`'s response shapes as actual TypeScript types, per `docs/standards/monorepo.md`'s "Shared TypeScript Types" convention — `ApiSuccess<T>`, pagination `meta`, and the Problem Details error shape.

* **Jira:** [THRYV-5](https://zyrozhq.atlassian.net/browse/THRYV-5)
* **Epic / Parent:** [Epic 00 — Foundation & Tooling](../epics/epic-00-foundation-tooling.md)
* **Depends On:** [Story 00-02 — Backend Application Scaffold & Health Check](./story-00-02-backend-scaffold-health-check.md)

---

### **Acceptance Criteria**

- [x] **Criterion 1:** `packages/shared-types` exports `ApiSuccess<T>` (`{ data: T; meta?: {...} }`) and `ApiProblemDetails` (RFC 9457 shape) types.
- [x] **Criterion 2:** The backend's response interceptor and exception filter use these shared types, not ad-hoc inline shapes.
- [x] **Criterion 3:** Importing `@shared-types` from `backend/` resolves correctly via the `tsconfig.base.json` path alias.

---

### **Technical Notes & Dependencies**

* **API Endpoints:** None directly — this is a types package, not an endpoint.
* **Dependencies:** Story 00-02 (the interceptor/filter it types already need to exist).
* **Security / Compliance:** N/A.

---

### **Tasks**

- [x] **Backend Task:** Wire `core/interceptors/response.interceptor.ts` and `core/exceptions/http-exception.filter.ts` to use the shared types instead of inline shapes.
- [x] **iOS Task:** N/A for this story — iOS mirrors these shapes in its own Swift networking layer later (Story 00-04 and beyond), not by importing TS types directly.
- [x] **Testing Task:** Extend `backend/test/health.e2e-spec.ts`'s assertions to type-check against the shared `ApiSuccess<T>` shape.
- [x] **Migration/Seed Task:** N/A.

---

### **Out of Scope**

* Generating an OpenAPI client for iOS — not decided as a project requirement.
* Any domain-specific types (Exercise, Habit, etc.) — added by their own feature stories as those modules are built.
