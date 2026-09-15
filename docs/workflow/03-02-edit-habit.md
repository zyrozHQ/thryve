# 03-02 — Edit an Existing Habit

## What was done

Extended the shared Edit Existing form (built in Story 03-01) to also work in edit mode — reached by tapping a row on the redesigned Habits list. `HabitFormViewModel` now takes an optional `existingHabit` and pre-fills every field from it (name, icon, repeat/selected days, time of day, reminders); saving in that mode calls `PATCH /habits/:id` instead of `POST /habits`, reusing the same request payload shape.

The backend got `GET /habits/:id` (mirrors `ExercisesRepository.findById`'s malformed-id-safe pattern — 404, never a 500, for a garbage id) and `PATCH /habits/:id` via `UpdateHabitDto = PartialType(CreateHabitDto)`. Wiring in `PartialType` surfaced a real toolchain gap: `@nestjs/mapped-types@12.0.0` ships pure ESM (`"type": "module"`), which this repo's ts-jest/CommonJS Jest setup can't `require()` — pinned to `2.1.1` instead, the last version compatible with Nest 11's peer range that still resolves as CommonJS.

The update logic itself needed real care around `selectedDays`: Mongoose's default `$set`-only update silently drops `undefined`-valued keys instead of removing them, which would leave a stale `selectedDays` array on a habit switched from Specific Days back to Daily — invisible in most manual testing (the DTO's own "omit when falsy" convention would even hide it from a same-repeat-mode response), but a real bug once a client trusted `repeat` alone to mean "no days." `HabitsRepository.update()` now splits the update into an explicit `$set`/`$unset` pair whenever `selectedDays` is present-but-`undefined` in the input, and there's a dedicated e2e test asserting the field is actually gone (not just omitted) after such a switch.

On the iOS side, `HabitsView`'s rows are now `NavigationLink`s (matching `LibraryView`'s row-tap pattern) pushing the same `HabitFormView` in edit mode; `HabitsViewModel.habitUpdated()` replaces the edited habit in place (by id) so the list reflects the change immediately without a re-fetch.

## Affected files

- `apps/backend/src/modules/habits/dto/create-habit.dto.ts` — adds `UpdateHabitDto extends PartialType(CreateHabitDto)`, with a doc comment on the one real limitation of reusing `CreateHabitDto`'s `@ValidateIf` for a sparse PATCH (see below).
- `apps/backend/src/modules/habits/habits.repository.ts` — `findById` (malformed-id-safe) and `update` (the `$set`/`$unset` split for `selectedDays`).
- `apps/backend/src/modules/habits/habits.service.ts` — `findById` (404) and `update` (resolves `selectedDays` against whichever `repeat` the update ends up with — the incoming one, or the existing one if `repeat` isn't part of this request — then always assigns it, even to `undefined`, so the repository's `$unset` logic has something to key off).
- `apps/backend/src/modules/habits/habits.controller.ts` — `GET /habits/:id`, `PATCH /habits/:id`.
- `apps/backend/test/habits.e2e-spec.ts` — 11 new tests (single-habit lookup + 404s for `GET /habits/:id`; partial-field update, Daily→Specific Days, Specific Days→Daily actually clearing the field, validation failure, and 404s for `PATCH /habits/:id`).
- `apps/ios/Thryve/Core/Networking/Endpoint.swift` — `updateHabit(id:_:)`.
- `apps/ios/Thryve/Data/Repositories/HabitRepository.swift` — `updateHabit(id:_:)`, reusing `CreateHabitRequest` as the PATCH body shape.
- `apps/ios/Thryve/Features/Habits/HabitFormViewModel.swift` — `existingHabit`/`isEditMode`, pre-fill in `init`, `save()` branches to `updateHabit` vs `createHabit`.
- `apps/ios/Thryve/Features/Habits/HabitFormView.swift` — dynamic navigation title ("Edit Habit" vs "New Habit"); DELETE HABIT still absent in both modes (Story 03-03's scope).
- `apps/ios/Thryve/Features/Habits/HabitsViewModel.swift` — `habitUpdated(_:)`.
- `apps/ios/Thryve/Features/Habits/HabitsView.swift` — rows wrapped in `NavigationLink(value:)`, `.navigationDestination(for: Habit.self)` pushing edit mode.
- `apps/ios/ThryveTests/HabitFormViewModelTests.swift` — 4 new tests (edit-mode pre-fill, create-mode `isEditMode == false`, save calls `updateHabit` not `createHabit`, update failure sets an error).
- `apps/ios/ThryveTests/HabitsViewModelTests.swift` — 2 new tests (`habitUpdated` replaces in place; unknown id is a no-op).
- `package.json` — `@nestjs/mapped-types` pinned to `2.1.1` (not `^12.0.0`'s ESM-only latest — see What was done).
- `docs/plan/stories/story-03-02-edit-habit.md` — Criteria 1–4 and 3 of 4 Tasks checked; Criterion 4 and the Testing Task both annotated as trivially-true-but-not-independently-tested until Epic 04 exists to test against.

## Changelog

- Backend: `GET /habits/:id` + `PATCH /habits/:id`, TDD'd against 11 new e2e tests; hit and fixed the `@nestjs/mapped-types` ESM/Jest incompatibility along the way
- iOS: edit-mode pre-fill + PATCH-on-save in `HabitFormViewModel`, row-tap navigation in `HabitsView`, in-place list update in `HabitsViewModel` — TDD'd against 6 new XCTests
- Ran the full backend suite (48/48 e2e + lint + build) and iOS suite (61/61) after implementation; live-verified on a connected physical iPhone — tapped an existing habit, edited it, confirmed the list updated in place — user-confirmed

## Tests

- Backend: `48/48` e2e passing (`nx run backend:test-e2e -- --testPathPattern=habits` → 22/22 for this module) + `nx run-many -t lint test test-e2e build -p backend` all green
- iOS: `61/61` XCTests passing on a connected physical iPhone (6 new: 4 `HabitFormViewModelTests` + 2 `HabitsViewModelTests`), live-verified on-device by the user

## Follow-ups

- Criterion 4 (editing a schedule doesn't retroactively alter past completion/missed history) has no dedicated test yet — there's no tracking-entries collection to assert against until Epic 04 (Daily Habit Tracking) exists. Worth a real e2e test once that collection lands, per this story's own Testing Task note.
- `UpdateHabitDto`'s `@ValidateIf` inherits `CreateHabitDto`'s limitation: a genuinely sparse PATCH that changes only `selectedDays` without resending `repeat` would bypass the ≥1-day validation. Not a practical risk today — this app's only client always resends the full form state — but worth remembering if a second client (or a more surgical PATCH UI) is ever built.
- DELETE HABIT is still absent from `HabitFormView` in both modes — Story 03-03's job.
