# 13-03 — Edit an Exercise

## What was done
Lets the admin edit any exercise from a form with every field (name, body parts, equipment, exercise type, target and synergist muscles, image URL, video URL) and live image/video previews.
- **Save:** `PATCH /admin/exercises/:id` validates the DTO against the known body-part/equipment/muscle lists (name and at least one body part required). Only fields that actually changed are written, and each one joins `editedFields`, so a re-seed leaves it alone (13-01). Clearing a URL unsets it.
- **Media URL check:** `MediaUrlValidator` accepts only https URLs that are reachable and return `image/*` (image) or `video/mp4` (video), using `HEAD` / 1-byte `GET` with a 5 s timeout. A failure returns 422 Problem Details whose `errors` name the field, and the form shows the message on that field.

## Affected files
- `apps/backend/src/modules/admin/media-url.validator.ts` (+ `.spec.ts`) — new; typed failure reasons.
- `apps/backend/src/modules/admin/admin-exercises.service.ts` — change detection, URL checks, `editedFields` append.
- `apps/backend/src/modules/admin/dto/update-admin-exercise.dto.ts` — new.
- `apps/backend/src/modules/exercises/exercises.repository.ts` — `updateForAdmin` (set/unset/`$addToSet` edited fields), `findByIdIncludingHidden`.
- `apps/backend/src/core/exceptions/http-exception.filter.ts` — passes a service's own field-level `errors` (and an optional `type`) through to the Problem Details response.
- `apps/admin/src/features/exercises/ExerciseEditPage.tsx`, `components/ExerciseForm.tsx` — form, previews, per-field errors, Edited badges.

## Changelog
- Wrote failing PATCH e2e (validator mocked) and validator unit tests, then implemented the validator and the PATCH endpoint.
- Extended the exception filter so a 422 can name the failing field.
- Built the edit form with previews and per-field errors.

## Tests
- Part of the combined commit `3b4a72b` (`268/268` e2e, `41/41` unit, `47/47` admin).
- This story's share: 10 e2e (`GET / PATCH /api/admin/exercises/:id`), 10 unit in `media-url.validator.spec.ts`, 8 in `ExerciseEditPage.test.tsx`.
- Live-verified by the user on 2026-10-18.

## Follow-ups
- 13-06's import script and 13-07's approve re-use `MediaUrlValidator`; keep its rules in one place.
