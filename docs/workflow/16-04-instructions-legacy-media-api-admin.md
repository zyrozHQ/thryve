# 16-04 — Instructions, Tips & Legacy Media in the API and Admin

> **Status:** done — live-verified 2026-10-20 by the owner in the admin (Local) and on the iPhone; iOS tests 242/242 on the device.

## What was done
**API**
- `GET /exercises/:id` returns `instructions`, `tips` and `overview` when present.
- List rows and related exercises stay as they were, with no text, to keep payloads small.
- Uses a new `ExerciseResponseDto.detail()`. An options argument didn't work because `.map()` passes the index as the second argument; TypeScript caught it.

**Admin API**
- `GET/PATCH /admin/exercises/:id` (`AdminExerciseResponseDto.detail()`) also returns `lyftaId`, `legacyImageUrl`, `legacyVideoUrl` and `hiddenReason`.
- `PATCH` accepts `instructions` and `tips` (each line trimmed, blank lines dropped, up to 50 lines of up to 2,000 characters) and `overview`.
- An empty value clears the field. Edits join `editedFields`, so a re-seed keeps them.
- Hiding or unhiding in the admin clears the seed's `hiddenReason`: the admin's choice wins.

**Admin web edit form**
- Overview, "Instructions (one step per line)" and "Tips (one per line)" text areas.
- "Previous image/video: <url> · Use previous image/video" when a legacy URL differs from the current one. It just fills the field; Save checks and stores it like any edit.
- The badge reads "Hidden: female variant" (etc.).
- Shows the exercise's Lyfta id.

## Affected files
- Backend:
  - `apps/backend/src/modules/exercises/dto/exercise-response.dto.ts`
  - `exercises.service.ts`
  - `exercises.repository.ts` (hide/unhide `$unset hiddenReason`)
  - `modules/admin/dto/admin-exercise-response.dto.ts`, `update-admin-exercise.dto.ts`, `admin-exercises.service.ts`
- Shared: `packages/shared-types/src/exercise-catalog.ts` (`AdminExercise` optional fields).
- Admin: `apps/admin/src/features/exercises/types.ts`, `components/ExerciseForm.tsx`.
- Tests:
  - `apps/backend/test/exercises.e2e-spec.ts` (3)
  - `apps/backend/test/admin.e2e-spec.ts` (6)
  - `apps/admin/src/features/exercises/LyftaFields.test.tsx` (6)

## Changelog
- Backend tests first, then DTOs and service.
- Admin tests first (5 red), then the form.

## Tests
- Backend e2e `315/315`, unit `41/41`, admin `64/64`.
- Lint: no errors in either app; the backend's warnings were already there.

## Follow-ups
- Search doesn't look at instructions text (out of scope).
