# 03-03 — Delete a Habit

## What was done

Added the last piece of the shared Edit Existing form: DELETE HABIT, rendered only in edit mode, behind a native confirmation alert ("This permanently deletes '\<name\>' and all its history. This can't be undone."). Confirming calls `DELETE /habits/:id` (hard delete — habits deliberately skip this repo's usual soft-delete convention, per spec step 08's "irreversible" decision, already documented on the schema back in Story 03-01) and removes the habit from the Habits list immediately; canceling the alert leaves everything untouched.

On the iOS side, this needed a small `APIClient` refactor: every prior endpoint decoded a JSON response body, but `DELETE /habits/:id` returns `204 No Content` with no body at all. `send<T: Decodable>` and a new `sendNoContent` now share a private `perform()` that does the actual request/status-check/logging, differing only in whether the caller wants the body decoded.

**Epic 03 (Habit Management) is now fully complete.** Closing this story out also finished Story 03-04 (View Habits List) for real this time — its last open item, Criterion 5 ("tapping a row opens Edit Existing pre-filled"), was actually completed back in Story 03-02 when row-tap navigation was wired up, but 03-04's own file hadn't been updated to reflect that until now. All four Epic 03 stories and the epic's own Definition of Done are checked off.

## Affected files

- `apps/backend/src/modules/habits/habits.repository.ts` — `delete(id)`, hard `deleteOne`, malformed-id-safe (returns `false` rather than hitting the DB), with a doc comment flagging that cascade-deleting Epic 04's tracking entries isn't possible yet since that collection doesn't exist.
- `apps/backend/src/modules/habits/habits.service.ts` — `remove(id)`, 404 via `NotFoundException` when nothing was actually deleted.
- `apps/backend/src/modules/habits/habits.controller.ts` — `DELETE /habits/:id`, `@HttpCode(204)`.
- `apps/backend/test/habits.e2e-spec.ts` — 4 new tests (204 + gone from `GET /habits` after, 404 for unknown/malformed id, deleting one habit doesn't touch another).
- `apps/ios/Thryve/Core/Networking/APIClient.swift` — refactored `send`'s request-building/logging/status-check into a private `perform()`, shared with the new `sendNoContent` (for endpoints with no response body to decode).
- `apps/ios/Thryve/Core/Networking/Endpoint.swift` — `deleteHabit(id:)`.
- `apps/ios/Thryve/Data/Repositories/HabitRepository.swift` — `deleteHabit(id:)`.
- `apps/ios/Thryve/Features/Habits/HabitFormViewModel.swift` — `delete()` (edit-mode-only — a no-op returning `false` in create mode, since there's no habit yet to delete).
- `apps/ios/Thryve/Features/Habits/HabitFormView.swift` — `deleteButton` (edit mode only) + a confirmation `.alert`; `onDeleted` closure (nil in create mode).
- `apps/ios/Thryve/Features/Habits/HabitsViewModel.swift` — `habitDeleted(id:)`, removes from the in-memory list.
- `apps/ios/Thryve/Features/Habits/HabitsView.swift` — wires `onDeleted` into the edit-mode `navigationDestination`.
- `apps/ios/ThryveTests/HabitFormViewModelTests.swift` — 3 new tests (create-mode no-op, edit-mode calls repository with the right id, failure sets an error).
- `apps/ios/ThryveTests/HabitsViewModelTests.swift` — 2 new tests (`habitDeleted` removes the matching habit; unknown id is a no-op).
- `docs/plan/stories/story-03-03-delete-habit.md` — all Criteria/Tasks checked; Criterion 3 and the Backend/Testing Tasks annotated on the deferred cascade-delete half.
- `docs/plan/stories/story-03-04-view-habits-list.md` — Criterion 5 and its iOS Task finally checked off (completed back in 03-02, just not reflected in this file until now).
- `docs/plan/epics/epic-03-habit-management.md` — all 4 stories and the Definition of Done checked (**Epic 03 complete**).

## Changelog

- Backend: `DELETE /habits/:id`, TDD'd against 4 new e2e tests
- iOS: `APIClient.sendNoContent`/`perform()` refactor, DELETE HABIT button + confirmation alert, TDD'd against 5 new XCTests
- Closed out Story 03-04's stale Criterion 5/iOS Task (actually finished in 03-02) and checked off Epic 03 entirely
- Ran the full backend suite (52/52 e2e + lint + build) and iOS suite (66/66) after implementation; live-verified on a connected physical iPhone — confirmation prompt, cancel-leaves-untouched, confirm-removes-immediately, and DELETE HABIT's absence in create mode all user-confirmed

## Tests

- Backend: `52/52` e2e passing (`nx run backend:test-e2e -- --testPathPattern=habits` → 26/26 for this module) + `nx run-many -t lint test test-e2e build -p backend` all green
- iOS: `66/66` XCTests passing on a connected physical iPhone (5 new: 3 `HabitFormViewModelTests` + 2 `HabitsViewModelTests`), live-verified on-device by the user

## Follow-ups

- Cascade-deleting completion/missed tracking entries (Criterion 3's full scope) has no collection to act on yet — Epic 04 (Daily Habit Tracking) needs to exist first. `HabitsRepository.delete()`'s doc comment flags this as the place to extend once it does.
- The dev backend (`nx serve backend`'s watch mode) hit the same "Recursive task invocation detected" Nx bug from earlier sessions when files changed rapidly during this story too — had to be killed and restarted manually mid-session. Worth investigating properly if it keeps recurring (possibly an Nx/webpack-dev-server interaction specific to this project's config), rather than treating it as routine friction each time.
