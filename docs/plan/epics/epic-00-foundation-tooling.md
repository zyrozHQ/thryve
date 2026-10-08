# Epic: Foundation & Tooling

**Epic Goal:** Stand up the monorepo, the backend application skeleton, shared type conventions, and the iOS app's navigation shell — the base every later epic builds on top of. Nothing user-facing ships here beyond an empty, navigable 4-tab app.

---

### Overview & Context

Before any feature module can exist, the repo needs a working Nx/pnpm workspace, a NestJS backend that boots, connects to MongoDB Atlas, and answers a health check with the project's RFC 9457/response-envelope conventions — and the iOS app needs a project that launches into the real 4-tab structure (Workout/Habits/Library/Progress) rather than a single view. See `docs/standards/monorepo.md`, `docs/standards/backend.md`, `docs/standards/ios.md`, and `docs/spec/idea.md`'s navigation map.

* **Execution Order:** Epic 00 of 10 (first)
* **Jira:** [THRYV-2](https://zyrozhq.atlassian.net/browse/THRYV-2)
* **Depends On:** None

---

### Scope

- Nx/pnpm workspace initialization, `packages/shared-types`
- NestJS backend scaffold: core config/database/exceptions/interceptors, `/health` endpoint
- iOS project scaffold: SwiftUI app target, MVVM base, 4-tab navigation shell with empty screen containers

---

### Stories in this Epic

- [x] [STORY-00-01 — Nx/pnpm Monorepo Workspace Initialized](../stories/story-00-01-nx-pnpm-workspace.md)
- [x] [STORY-00-02 — Backend Application Scaffold & Health Check](../stories/story-00-02-backend-scaffold-health-check.md)
- [x] [STORY-00-03 — Shared Types Package & API Response Conventions](../stories/story-00-03-shared-types-api-conventions.md)
- [x] [STORY-00-04 — iOS App Shell & 4-Tab Navigation](../stories/story-00-04-ios-app-shell-navigation.md)

---

### Definition of Done

- [x] `nx serve backend` boots locally and `/health` returns a live MongoDB Atlas connectivity check.
- [x] The iOS app launches (**on a connected physical device — real-device-only policy, never the simulator**) into the 4-tab shell (Workout/Habits/Library/Progress), each an empty container ready for later epics' screens.
- [x] Every story above is complete per its own Acceptance Criteria.

---

### Out of Scope

* Any actual feature screen content (Dashboard widgets, Library list, etc.) — those belong to their own epics.
* Authentication — this app has none, per `README.md`'s Tech Stack.
* Android — out of scope per the current iOS-only focus decision (`docs/spec/spec.md#06--workout-tab-dashboard--todays-list-refinements`).
