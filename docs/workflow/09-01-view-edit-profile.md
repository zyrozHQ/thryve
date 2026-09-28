# 09-01 — View & Edit Profile

## What was done

**Opens Epic 09 (Settings & Profile)** — the Settings screen gains a real Profile card (avatar, name, inline edit) and a path to edit the physical baseline captured during onboarding (Story 01-02), backed by a fleshed-out Profile module.

**`PATCH /profile` sits alongside, not in place of, onboarding's `POST /profile/physical-baseline`.** Onboarding's `PhysicalBaselineView` already calls the all-fields-required upsert contract; Settings needs a partial update (any subset of baseline fields, plus `name`). Both now share one repository method (`upsert`, renamed from `upsertPhysicalBaseline`) — they're the same "`$set` whatever was given" operation underneath, with different DTOs validating the same fields the same way.

**`name` and `avatarUrl` are genuinely `null` until set.** No onboarding step captures a name and no avatar exists until one is uploaded, so the response never fabricates defaults; the iOS card shows "Add your name" / a placeholder instead.

**Avatar upload reuses Story 06-04's presigned-URL design exactly** — `POST /profile/avatar/upload-url` mints an R2 key + short-lived PUT URL (content type bound into the signature, `image/jpeg`/`image/png` only), the client PUTs the bytes straight to R2, then `POST /profile/avatar/confirm` verifies the object via `HeadObject` (404 if never uploaded, 400 + delete if over the size limit) before attaching it. Replacing an avatar deletes the previous object, using the same atomic `returnDocument: 'before'` pattern as `WorkoutSessionsRepository.setSelfie` so the old key is learned without a race. Storage is the shared `core/storage/` module (`ObjectStorageService` abstraction, `R2ObjectStorageService` real implementation, a fake in e2e tests).

**iOS: no duplicated form.** The unit toggle + four metric cards were extracted from onboarding's `PhysicalBaselineView` into `PhysicalBaselineFieldsView`; the new `EditPhysicalBaselineView` (pushed from Settings) wraps that same view and `PhysicalBaselineViewModel`'s existing save logic with only its own header/SAVE chrome. `PresignedUploader` does the raw R2 PUT, deliberately outside `APIClient` (which always targets this app's own JSON API) — it's also what 06-04's future iOS capture flow will use.

## Affected files

- `apps/backend/src/core/storage/` — shared `StorageModule` (`object-storage.service.ts` abstraction, `r2-object-storage.service.ts`); shared with Story 06-04.
- `apps/backend/src/core/config/configuration.ts`, `apps/backend/.env.example` — `R2Config` / `R2_*` env vars.
- `apps/backend/src/app.module.ts` — imports `StorageModule`.
- `apps/backend/src/modules/profile/schemas/profile.schema.ts` — `name`, `avatarUrl`, `avatarKey`.
- `apps/backend/src/modules/profile/dto/` — new `update-profile.dto.ts`, `create-avatar-upload-url.dto.ts`, `confirm-avatar-upload.dto.ts`, `avatar-upload-url-response.dto.ts`, `avatar-response.dto.ts`; `profile-response.dto.ts` gains `name`/`avatarUrl`.
- `apps/backend/src/modules/profile/profile.repository.ts` — `upsert` (renamed), avatar set-and-return-previous.
- `apps/backend/src/modules/profile/profile.service.ts` / `profile.controller.ts` — `GET /profile`, `PATCH /profile`, `POST /profile/avatar/upload-url`, `POST /profile/avatar/confirm`.
- `apps/backend/test/profile.e2e-spec.ts` — 10 new tests.
- `apps/ios/Thryve/Models/Profile.swift` — `name`/`avatarUrl`, `UpdateProfileRequest`, avatar response models.
- `apps/ios/Thryve/Core/Networking/Endpoint.swift` — `.profile`, `.updateProfile`, `.createAvatarUploadUrl`, `.confirmAvatarUpload`.
- `apps/ios/Thryve/Core/Networking/PresignedUploader.swift` — new; raw PUT to a presigned URL.
- `apps/ios/Thryve/Data/Repositories/ProfileRepository.swift` — `fetchProfile`, `updateProfile`, `uploadAvatar` (full mint → PUT → confirm round trip).
- `apps/ios/Thryve/Features/Progress/ProfileCardView.swift` / `ProfileCardViewModel.swift` — new; avatar (`PhotosPicker`, JPEG), inline name edit.
- `apps/ios/Thryve/Features/Progress/EditPhysicalBaselineView.swift` — new; Settings' baseline editor.
- `apps/ios/Thryve/Features/Onboarding/PhysicalBaselineFieldsView.swift` — new, extracted from `PhysicalBaselineView.swift`.
- `apps/ios/Thryve/Features/Progress/ProgressTabView.swift` / `ProgressTabViewModel.swift` — Profile card + "edit physical baseline" row.
- `apps/ios/ThryveTests/ProfileCardViewModelTests.swift` — new, 6 tests; `PhysicalBaselineViewModelTests.swift` / `HealthSyncViewModelTests.swift` fakes gained stubs for the extended `ProfileRepository` protocol.

## Changelog

- Backend: Profile module fleshed out — `GET`/`PATCH /profile` + presigned avatar upload/confirm/replace (156/156 e2e, up from 146/146)
- iOS: Settings Profile card (avatar picker, inline name edit) + Edit Physical Baseline screen reusing onboarding's fields; 148/148 (6 new)
- Committed ahead of this log as part of `383aa12` (combined with 06-04 partial and 07-01–08-02, since the stories share files)
- Live-verified on a physical iPhone via the dev tunnel against real MongoDB Atlas: profile load, name edit, physical-baseline edit, persistence on return — all confirmed by the user. Avatar upload fails live (see Follow-ups).

## Tests

- Backend: `156/156` e2e passing (`nx run backend:test-e2e`). New coverage: `GET /profile` 404 before creation and `null` name/avatar before set; `PATCH` name-only leaves baseline untouched, partial baseline PATCH, negative value → 400; avatar upload-url + confirm attaches the URL, replace deletes the old object, unsupported content type → 400, confirming a never-uploaded key → 404, oversized object → 400 + deleted. (A first run had 71 failures from `MongoMemoryServer` startup timeouts — the same transient flake as 05-04; a clean re-run passed.)
- iOS: `148/148` passing, **run on a physical device** — 6 new `ProfileCardViewModelTests`: loads profile on appear, surfaces an error on load failure, name update reflects immediately, blank name ignored, avatar upload reflects the new URL without a refetch, avatar upload failure surfaces an error without crashing.

## Follow-ups

- **Avatar upload blocked on R2 credentials — same blocker as Story 06-04.** Live on-device: `POST /profile/avatar/upload-url` returns 201, but the direct PUT to R2 fails (403 — the API token is being regenerated), so `confirm` is never called and `avatarUrl` stays `null`. Nothing in this story's code is expected to change once the token is fixed; re-test the avatar picker then.
- **Not checked off in `docs/plan/todo.md`** — Criteria 1, 3, 4 and the name half of Criterion 2 are live-verified; the avatar half of Criterion 2 waits on R2.
- The avatar upload's R2 PUT failure currently surfaces only as a generic `invalidResponse` error — fine for now, but worth a clearer message if R2 problems recur.
