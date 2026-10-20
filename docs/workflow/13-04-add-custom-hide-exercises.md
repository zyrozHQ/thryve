# 13-04 — Add Custom & Hide/Unhide Exercises

## What was done
- **New exercise:** `POST /admin/exercises` creates an exercise with `source: 'custom'` from the same form as edit (name, body part and exercise type required). It appears in the admin with a "Custom" badge and in the iPhone Library; the seed never touches it (13-01).
- **Hide / unhide:** `POST /admin/exercises/:id/hide` and `/unhide` set or clear `deletedAt`, so the app's existing soft-delete filter removes the exercise from the Library, search, Related Exercises and the Planner add flow. Hide asks for confirmation in the admin.
- **Already-planned hidden exercises:** planner day and entry lookups now use `findByIdsIncludingHidden` / `findByIdIncludingHidden`, so a hidden exercise already on a Planner day still renders as a normal card. Adding a hidden exercise is still blocked.

## Affected files
- `apps/backend/src/modules/admin/admin-exercises.controller.ts`, `admin-exercises.service.ts` — create, `setHidden`.
- `apps/backend/src/modules/admin/dto/create-admin-exercise.dto.ts` — new.
- `apps/backend/src/modules/exercises/exercises.repository.ts` — `setHidden`, the `...IncludingHidden` lookups.
- `apps/backend/src/modules/planner/planner.service.ts` — planner lookups include hidden exercises.
- `apps/admin/src/features/exercises/NewExercisePage.tsx` — new; Custom badge and Hide/Unhide in the table and edit page.

## Changelog
- Wrote failing e2e for create, hide and unhide, a planner day containing a hidden exercise, and the seed skipping custom exercises; then implemented.
- Switched the planner's exercise lookups to include hidden exercises.
- Built the New exercise page, Custom badge and Hide (with confirmation) / Unhide actions.

## Tests
- Part of the combined commit `3b4a72b` (`268/268` e2e, `41/41` unit, `47/47` admin).
- This story's share: 8 e2e (`POST /api/admin/exercises and hide/unhide`), 6 in `CustomAndHide.test.tsx`.
- Live-verified by the user on 2026-10-18.

## Follow-ups
- None.
