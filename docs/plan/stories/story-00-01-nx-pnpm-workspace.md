# User Story: Nx/pnpm Monorepo Workspace Initialized

**As a** developer
**I want to** have a working Nx/pnpm monorepo workspace
**So that** every later backend module has consistent tooling, caching, and generators to build on

---

### **Overview & Context**
The very first piece of infrastructure — establishes the repo layout `README.md`'s Tech Stack commits to (top-level `ios/`, `android/`, `backend/` siblings; `backend/` the only Nx-managed app) per `docs/standards/monorepo.md`.

* **Epic / Parent:** [Epic 00 — Foundation & Tooling](../epics/epic-00-foundation-tooling.md)
* **Depends On:** None

---

### **Acceptance Criteria**

- [ ] **Criterion 1:** `pnpm install` at repo root installs the full workspace with no errors.
- [ ] **Criterion 2:** `nx.json` and `tsconfig.base.json` exist with the `@shared-types` path alias configured.
- [ ] **Criterion 3:** `nx graph` runs and shows the workspace's project graph.
- [ ] **Criterion 4:** `.nvmrc` (or Volta `engines`) pins the Node version.

Story is only "Done" when every criterion above is true **on the live app** — not just tests passing in isolation.

---

### **Technical Notes & Dependencies**

* **API Endpoints:** None — this story has no HTTP surface.
* **Dependencies:** None.
* **Security / Compliance:** N/A.

---

### **Tasks**

- [ ] **Backend Task:** N/A — this is workspace tooling, not a feature module.
- [ ] **iOS Task:** N/A — `ios/` stays outside the Nx graph per `docs/standards/monorepo.md`.
- [ ] **Testing Task:** Verify `nx run-many -t lint` and `nx format:write` run cleanly against an empty workspace.
- [ ] **Migration/Seed Task:** N/A.

---

### **Out of Scope**

* Creating the actual `backend/` app — [Story 00-02](./story-00-02-backend-scaffold-health-check.md).
* `packages/shared-types`' actual content — [Story 00-03](./story-00-03-shared-types-api-conventions.md).
