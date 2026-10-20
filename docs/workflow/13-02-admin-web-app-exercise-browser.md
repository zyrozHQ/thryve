# 13-02 — Admin Web App & Exercise Browser

## What was done
Adds the local-only admin web app (`apps/admin`, React + Vite, Nx-managed) on top of 13-01's admin key, plus the backend endpoints its exercise browser needs.
- **Login:** the admin key is checked with `GET /api/admin/ping` and kept in `sessionStorage` only. A wrong key shows an error; Sign out or any 401 returns to login.
- **Instance switch** (added during the build, beyond the original criteria): the login page and nav pick **Local** (`http://localhost:3000`) or **Production** (`https://thryve.zyrozhq.com`, red banner). Each instance has its own Vite dev-proxy prefix (`/instance/<name>/api`), so the backend needs no CORS change, and each instance's key is stored separately. This replaces Criterion 1's "production by default, overridable for local" with an explicit choice.
- **Exercise browser:** a paginated table (name, body parts, equipment, thumbnail, video badge) in the Library's order, with name search + body-part filter combined, a Missing filter (All / Missing image / Missing video / Missing both) with live counts from `GET /admin/exercises/stats`, and a "Show hidden" toggle that marks hidden rows.

## Affected files
- `apps/admin/` — new app: `vite.config.ts` (per-instance dev proxy), `project.json`, `src/core/api/client.ts` (adds `X-Admin-Key`, 401 → login), `src/core/auth/AuthContext.tsx`, `src/core/instance/instances.ts`, `src/core/storage/adminKey.ts`, `src/features/auth/` (login page, instance switch), `src/features/exercises/ExercisesPage.tsx` + `components/ExerciseFilterBar.tsx`, `ExerciseTable.tsx`, `src/routes/`, `src/test/` (fake API, render helper).
- `apps/backend/src/modules/admin/admin-exercises.controller.ts`, `admin-exercises.service.ts`, `dto/admin-exercises-query.dto.ts`, `dto/admin-exercise-response.dto.ts` — `GET /admin/exercises` (missing/search/bodyPart/includeHidden/page/limit) and `GET /admin/exercises/stats`.
- `apps/backend/src/modules/exercises/exercises.repository.ts` — admin listing with hidden exercises on request, missing-media counts.
- `packages/shared-types/src/exercise-catalog.ts` — shared body-part/equipment/muscle lists and `ExerciseSource`.
- `package.json` — `serve:admin`, `test:admin`; React, Vite, Vitest, Testing Library, Tailwind dev deps.
- `README.md` — "Admin web app (local only)" How to Run section.

## Changelog
- Wrote failing backend e2e for the listing filters and stats counts, and web tests for login and filters, then implemented.
- Scaffolded `apps/admin` with the API client and login flow.
- Built the exercise table, filter bar and counts.
- Added the Local/Production instance switch with per-instance proxy prefixes and keys.

## Tests
- Shipped in the combined 13-02..13-07 commit (`3b4a72b`): `268/268` backend e2e, `41/41` backend unit, `47/47` admin.
- This story's share: 8 e2e in `admin.e2e-spec.ts` (`GET /api/admin/exercises and /stats`), 5 in `LoginPage.test.tsx`, 8 in `InstanceSwitch.test.tsx`, 6 in `ExercisesPage.test.tsx`.
- Live-verified by the user on 2026-10-18 (admin app against the local backend).

## Follow-ups
- Live check was run against the **Local** instance. Production still needs `ADMIN_API_KEY` set in Render before the backend with Epic 13 is deployed (see 13-01).
