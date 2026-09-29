# 06-04 — Capture a Workout Selfie

**Status: COMPLETE (2026-09-29)** — the backend below was built first and parked on invalid R2 credentials; resumed once the user regenerated the token, switched to a private bucket with signed read URLs, and built the iOS capture flow. See "Resumed" below.

## What was done

**Backend — presigned-URL upload flow**, not a direct multipart proxy through this server:

1. `POST /workout-sessions/today/selfie/upload-url` — takes `{ contentType: 'image/jpeg' | 'image/png' }` (validated via `class-validator`'s `@IsIn`), mints a fresh R2 object key, and returns a short-lived (5 min) presigned `PutObjectCommand` URL bound to that exact content type. The client's actual photo bytes go straight from the iOS app to R2 — they never pass through this backend at all.
2. `POST /workout-sessions/today/selfie/confirm` — takes `{ key }`, calls `HeadObjectCommand` against R2 to *prove* the object actually landed (the client's "I uploaded it" claim is never trusted on its own), then atomically swaps `WorkoutSession.selfieKey`/`selfieUrl` for today's session (upserting — a selfie can be taken before any exercise is marked done) and deletes the *previous* object from storage last, best-effort (Criterion 4: never orphaned, never kept alongside the new one). Rejects with 404 if nothing was actually uploaded at that key, and with 400 (deleting the oversized object) if it exceeds a 10MB post-hoc size check — a plain presigned PUT URL, unlike a presigned POST policy, can't cap size before the fact.

This two-step shape was a mid-implementation pivot from an initial direct-multipart-upload design (`FileInterceptor` + `ParseFilePipeBuilder` on the backend itself), switched to presigned URLs per explicit direction partway through — the direct-upload version was fully built and passing tests first, then replaced.

`SelfieStorageService` (abstract: `createUploadUrl`, `confirmUpload`, `delete`) sits behind `R2SelfieStorageService` (real Cloudflare R2 client, via `@aws-sdk/client-s3` + `@aws-sdk/s3-request-presigner` — R2 is S3-compatible, so the stock AWS SDK works unmodified against R2's endpoint with `region: 'auto'`). Bound via DI token so `workout-sessions.e2e-spec.ts` can `overrideProvider` it with an in-memory fake — the automated suite never touches real R2, the same philosophy as this repo's `mongodb-memory-server` usage everywhere else.

**Credentials are in `apps/backend/.env`** (user-provided, real Cloudflare account) but **currently rejected by R2 with 403 AccessDenied** on both `ListObjects` and `PutObject`, verified with a standalone script hitting the SDK directly (bypassing this app entirely, to rule out a presigning-specific bug). Diagnosed jointly with the user:
- Bucket now exists (`thryve-local`) — created mid-session, didn't fix it.
- Token permissions confirmed "Object Read & Write, scoped to all buckets" — correct.
- Account ID confirmed matching the Cloudflare dashboard exactly — correct.
- Remaining suspect: the Access Key ID / Secret Access Key pair itself (Cloudflare only shows the secret once, so a stale/mismatched/mistyped value is the likely cause) — user is regenerating the token.
- Separately spotted: `R2_PUBLIC_URL` is currently set to the private S3 API endpoint (`https://<account_id>.r2.cloudflarestorage.com/thryve-local`), which requires signed requests — this needs to become the bucket's public `r2.dev` URL (via R2's "Public Access" toggle) or a connected custom domain before selfie URLs would actually be viewable by the iOS app.

**iOS — nothing started.** Camera capture, retake/confirm preview, and the header Selfie button all remain to be built once the presigned-URL contract is confirmed working end-to-end against real R2.

## Resumed (2026-09-29) — R2 unblocked, private bucket, iOS capture

**R2:** the user regenerated the API token (a probe confirmed the old one got 403 on every operation, the new one passes bucket/put/signed-GET/delete) and asked that images stay **private, read via signed URLs** — not a public bucket URL. So `R2_PUBLIC_URL` (the misconfiguration noted above) was removed entirely rather than fixed: only the object key is stored (`selfieKey`; the stored `selfieUrl` field is gone) and every read mints a 1-hour presigned GET URL via the new `ObjectStorageService.createDownloadUrl` — selfie confirm, Completion Summary, Session Detail. Shared with Story 09-01's avatar; full detail in `docs/workflow/09-01-view-edit-profile.md`'s update.

**iOS capture flow:**
- **Header Selfie action** (camera icon + label, top-right of Today's Exercise List), never gated on exercise state (Criterion 1).
- **Camera:** `SelfieCameraView` wraps `UIImagePickerController`, front camera when available. Its built-in **Retake / Use Photo** screen *is* Criterion 2's preview step — nothing is handed back until Use Photo; cancelling uploads nothing. (A second custom preview on top would have meant confirming twice.)
- **Permission:** `CameraPermissionRepository` (AVFoundation) — first tap asks; denied/restricted → alert with Open iOS Settings (iOS never re-prompts); no camera → message. `NSCameraUsageDescription` added in `project.yml`.
- **Upload:** `SelfieImageProcessor` downsizes to 1600px on the longer side (never upscales) and JPEG-compresses at 0.8, baking in orientation; `WorkoutSessionRepository.uploadTodaySelfie` runs the same mint → PUT (`PresignedUploader`) → confirm round trip as the avatar.
- **On screen:** "Saving selfie…" → a thumbnail + "Selfie saved — tap Selfie to replace it"; a failed upload shows an error and keeps the previous selfie. Nothing mentions a selfie before one is taken (Criterion 5).
- Completion Summary / Session Detail already rendered `selfieUrl` when present (built that way in 06-05/07-02) — no changes needed there.

## Affected files

- `apps/backend/.env.example` — added `R2_ACCOUNT_ID`, `R2_ACCESS_KEY_ID`, `R2_SECRET_ACCESS_KEY`, `R2_BUCKET_NAME`, `R2_PUBLIC_URL`.
- `apps/backend/src/core/config/configuration.ts` — added `R2Config`/`r2` block.
- `apps/backend/src/modules/workout-sessions/selfie-storage.service.ts` — new; abstract `createUploadUrl`/`confirmUpload`/`delete`.
- `apps/backend/src/modules/workout-sessions/r2-selfie-storage.service.ts` — new; real R2 implementation.
- `apps/backend/src/modules/workout-sessions/dto/create-selfie-upload-url.dto.ts`, `selfie-upload-url-response.dto.ts`, `confirm-selfie-upload.dto.ts`, `selfie-response.dto.ts` — new.
- `apps/backend/src/modules/workout-sessions/schemas/workout-session.schema.ts` — added `selfieKey` (the R2 object key behind `selfieUrl`, needed to delete the right object on replace).
- `apps/backend/src/modules/workout-sessions/workout-sessions.repository.ts` — added `setSelfie` (atomic upsert + returns the previous key).
- `apps/backend/src/modules/workout-sessions/workout-sessions.service.ts` — added `createSelfieUploadUrl`/`confirmTodaysSelfie`.
- `apps/backend/src/modules/workout-sessions/workout-sessions.controller.ts` — added both endpoints.
- `apps/backend/src/modules/workout-sessions/workout-sessions.module.ts` — binds `SelfieStorageService` → `R2SelfieStorageService`.
- `apps/backend/src/modules/workout-sessions/dto/completion-summary-response.dto.ts` — doc comment updated (selfieUrl is no longer permanently blocked).
- `apps/backend/test/workout-sessions.e2e-spec.ts` — 7 new tests, `FakeSelfieStorageService`.
- `package.json` — added `@aws-sdk/client-s3`, `@aws-sdk/s3-request-presigner`.

- Resumed (2026-09-29) — backend: `apps/backend/src/core/storage/*` (`createDownloadUrl`, `confirmUpload` → size only), config/`.env.example` (`R2_PUBLIC_URL` removed), workout-sessions schema/repository/service/detail DTO (key-only + signed URL on read), `test/workout-sessions.e2e-spec.ts` (fake `createDownloadUrl`, key-only + signed-URL assertions).
- Resumed — iOS: `Thryve/Data/Repositories/CameraPermissionRepository.swift` (new), `Thryve/Features/Workout/SelfieCameraView.swift` (new), `Thryve/Features/Workout/SelfieImageProcessor.swift` (new), `TodayExerciseListViewModel.swift` (selfie state/actions), `TodayExerciseListView.swift` (toolbar button, camera cover, denied alert, status), `WorkoutSessionRepository.swift` (`uploadTodaySelfie`), `Endpoint.swift` (selfie upload-url/confirm), `Models/WorkoutSession.swift` (response types), `WorkoutView.swift` / `AppRootNavigation.swift` / `AppRootView.swift` / `AppEnvironment.swift` (thread the camera repository), `project.yml` (`NSCameraUsageDescription`); tests: `SelfieImageProcessorTests.swift` (new), `TodayExerciseListViewModelTests.swift` (+11, fake camera/upload), stub `uploadTodaySelfie` in three other test fakes.

## Changelog

- Backend: presigned-URL selfie upload flow (mint URL → client PUTs to R2 directly → confirm), TDD'd red→green (130/130 e2e, up from 123/123; 10/10 unit unchanged)
- Mid-session design pivot: direct multipart proxy upload → presigned URLs, per explicit direction
- R2 credentials wired end-to-end but not yet valid — real-R2 verification blocked, see Follow-ups

- 2026-09-29: R2 token replaced; key-only storage + signed read URLs; iOS tests written first (red: `SelfieImageProcessor`/`CameraPermissionRepository` missing), then the capture flow to green
- Live-verified by the user on a physical iPhone: Selfie always available, camera permission prompt, front camera, Retake/Use Photo, saved thumbnail, cancel saves nothing, re-capture replaces, selfie shown on Completion Summary — **story complete**

## Tests

- Backend: `130/130` e2e passing (`nx run backend:test-e2e`) + `10/10` unit passing. All 7 new selfie tests pass against `FakeSelfieStorageService` (upload+confirm attaches to session lazily, replace-deletes-old-object, appears on Completion Summary, invalid content type → 400, confirming a never-uploaded key → 404, missing confirm key → 400, oversized object → 400 + deleted).
- **Not yet run against real Cloudflare R2** — the one thing this story's tests can't cover by design (that's what `FakeSelfieStorageService` deliberately stands in for). Manually verified the presigned-URL generation path returns a well-formed, real R2-endpoint URL; the actual PUT currently fails at R2 itself with 403 (see above), not from anything in this backend's code.
- iOS: no code, so nothing to test.

- After resuming: backend `157/157` e2e; iOS `199/199` on a physical device (up from 184) — 15 new: `TodayExerciseListViewModelTests` (11: camera opens with none/all exercises done; first tap asks then opens; declining → denied alert; previously denied → alert without asking; no camera → message; confirm uploads JPEG; second selfie replaces; failed upload keeps the previous one; cancel uploads nothing; no selfie state before one is taken) and `SelfieImageProcessorTests` (4: landscape/portrait scale to 1600 by the longer side, never upscales, output is JPEG). `SelfieCameraView`/`AVCameraPermissionRepository` (thin UIKit/AVFoundation wrappers) are covered by the on-device check.

## Follow-ups

- **Resolved 2026-09-29** — everything below was the pre-resume plan; kept for history.
- Session Detail only lists past days, so today's selfie there is worth a glance tomorrow during the walkthrough.
- ~~The Selfie status line only reflected selfies taken on this screen visit~~ — **fixed 2026-09-29** after the user reported the selfie "clearing" on returning to the list: `GET /workout-sessions/today` now returns `selfieUrl` (signed on read, `null` until one is taken) and `TodayExerciseListViewModel.onAppear` shows it (never overwriting one just taken with a failed fetch's `nil`). +2 backend e2e (159/159), +2 iOS (201/201), user-confirmed on device. The user's DB check showed the selfie was never lost — their second upload had replaced the first, by design (one per session).
- **Test-suite flake worth fixing:** `MongoMemoryServer` startup intermittently fails whole e2e suites (no individual test fails; re-runs pass). Likely fix: one shared in-memory server via Jest `globalSetup` instead of one per spec file.

- **Immediate next step once resumed:** user regenerates the R2 API token (fresh Access Key ID + Secret) and fixes `R2_PUBLIC_URL` to a genuinely public URL (r2.dev or custom domain), then re-run the direct-SDK verification script before trusting the app-level flow again.
- Once real R2 access works: manually exercise `POST .../selfie/upload-url` → real `PUT` → `POST .../selfie/confirm` once by hand (curl or Postman) to confirm an object really appears in the bucket and a real selfie URL is genuinely fetchable in a browser, before building iOS against it.
- Then the iOS Task: camera permission + capture (`AVFoundation`/`PHPickerViewController`), retake/confirm preview, direct `PUT` to the presigned URL, then call `.../confirm`; header Selfie button on Today's Exercise List, tappable regardless of exercise-completion state (Criterion 1).
- Still blocks Story 06-05's "show the selfie on Completion Summary if one was taken" sub-requirement specifically (06-05's other requirements don't depend on this and already work).
- Parked per explicit user direction ("let's do R2 integration later, park that now") to move on to the next story rather than keep debugging Cloudflare dashboard settings live.
- **Fixed 2026-09-29:** the `MongoMemoryServer` startup flake — cause was every spec starting its own `mongod` in `beforeAll` (8 at once across parallel workers), exceeding Jest's 5 s hook timeout on a cold start. Now one shared server via Jest `globalSetup`, a database per spec (`e2eMongoUri`), and a 30 s `testTimeout`; 4 consecutive runs green (cold 18 s, warm 7 s).
