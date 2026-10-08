# 13-01 — Admin API Access & Re-seed Protection

## What was done
Opens Epic 13 (Exercise Admin, release v1.1). It lays the backend groundwork the local admin web app (13-02 onward) needs.
- **Admin key:** a second secret, `ADMIN_API_KEY`, sent in `X-Admin-Key`, guards every `/api/admin/*` route. The iPhone app's `API_KEY` never grants admin access.
- **App endpoints:** the global `ApiKeyGuard` now also accepts a valid admin key, so the admin can reuse endpoints like `/planner/*`.
- **Re-seed protection:** exercises gain `source` (`dataset` | `custom`) and `editedFields`. The seed script skips custom exercises entirely and drops hand-edited fields from its `$set`, so admin edits survive a re-seed. Untouched dataset exercises update as before. No migration is needed, since missing fields read as the schema defaults.

## Affected files
- `apps/backend/src/core/auth/key-matches.ts` — new; constant-time key compare, extracted from `ApiKeyGuard` and shared by both guards.
- `apps/backend/src/core/auth/admin-key.guard.ts` — new; `AdminKeyGuard` (`X-Admin-Key`). It's skipped when no admin key is configured, the same as `ApiKeyGuard` in development and e2e.
- `apps/backend/src/core/auth/api-key.guard.ts` — accepts either key.
- `apps/backend/src/core/config/validation.schema.ts`, `configuration.ts` — `ADMIN_API_KEY` must be at least 32 characters, must differ from `API_KEY`, and is required in production; exposed as `app.adminApiKey`.
- `apps/backend/src/modules/admin/` — new `AdminModule` with `GET /admin/ping` → `{ status: 'ok' }`.
- `apps/backend/src/app.module.ts` — registers `AdminModule`.
- `apps/backend/src/modules/exercises/schemas/exercise.schema.ts` — `source` (default `dataset`) and `editedFields` (default `[]`).
- `apps/backend/src/scripts/seed-exercises.ts` — `loadProtection()` and `withoutEditedFields()`; the seed sets `source: 'dataset'` and `$setOnInsert`s `editedFields: []`.
- `apps/backend/.env.example` — documents `ADMIN_API_KEY`.
- Tests: `test/admin.e2e-spec.ts` (new), `test/seed-exercises.e2e-spec.ts`, `src/core/config/validation.schema.spec.ts`.

## Changelog
- Wrote failing tests first (10 red):
  - Admin ping with no key, the app key, a wrong key, and the admin key.
  - App endpoints with either key.
  - Seed protection: edited field kept, custom exercise untouched, untouched exercise still updated.
  - Production config rules.
- One red was my own test bug (`/planner/monday` instead of `mon`), fixed in the test.
- Implemented the shared key compare, `AdminKeyGuard`, the config rules, `AdminModule`, the schema fields, and seed protection.
- Dropped an extra `source: { $ne: 'custom' }` upsert filter: on a match miss it would attempt a duplicate-`_id` insert. The custom-id skip already covers the case.

## Tests
- `213/213` backend e2e (8 new in `admin.e2e-spec.ts`, 4 new in `seed-exercises.e2e-spec.ts`).
- `26/26` backend unit (4 new `ADMIN_API_KEY` validation cases; the "complete production config" case now includes it).
- Lint and `tsc` are clean.

## Follow-ups
- **Deploy order:** set `ADMIN_API_KEY` in Render's environment **before** deploying. Production refuses to start without it.
- Re-seed protection is verified by e2e only. Don't re-seed production just to check it.
- 13-02 builds the admin web app on `GET /api/admin/ping` (login check). 13-03 must append each changed field to `editedFields` when it saves.
