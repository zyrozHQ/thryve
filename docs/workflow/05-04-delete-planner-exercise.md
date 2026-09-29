# 05-04 — Delete an Exercise from a Day's Plan

## What was done

**Completes Epic 05 (Weekly Exercise Planning)** — the Planner card's DELETE button (`docs/spec/idea.md`), removing one entry from a day's plan without disturbing the rest.

**Backend** — `DELETE /planner/:day/exercises/:entryId`, `204 No Content`. `PlannerRepository.removeEntry` is a single atomic `findOneAndUpdate` with `$pull` — unlike `updateEntry` (Story 05-03), there's no empty-operator edge case to guard against, and the same query (`{ day, 'entries._id': entryId }`) that targets the right entry also doubles as the existence check: no match means `null`, which the service reads as 404. Order preservation (Criterion 2) and re-addability (Criterion 3) both fall out for free from how the rest of the module already works — `$pull` doesn't touch the relative order of what's left, and `addExercise`'s duplicate check only ever looks at the day's *current* entries, so a deleted exercise simply isn't "already planned" anymore.

**iOS** — `PlannerExerciseCard` gained a trash-icon button next to the exercise name (display state only, not shown while editing), wired through `PlannerView` to `PlannerViewModel.deleteExercise`, which calls the repository and removes the matching entry from the `exercises` array by `id` on success. No confirmation prompt — neither the story's Acceptance Criteria nor `docs/spec/spec.md#04` describe one here (unlike, say, Edit Habit's explicit DELETE HABIT confirmation), and Criterion 3 (freely re-addable afterward) reads as this being deliberately low-friction rather than a spec gap — flagged below in case that reading is wrong.

## Affected files

- `apps/backend/src/modules/planner/planner.repository.ts` — added `removeEntry` (`$pull` by `_id`).
- `apps/backend/src/modules/planner/planner.service.ts` — added `removeExercise` (404 on unknown/malformed entry or day mismatch, matching `updateExercise`'s convention).
- `apps/backend/src/modules/planner/planner.controller.ts` — `DELETE /planner/:day/exercises/:entryId`, `@HttpCode(204)`.
- `apps/backend/test/planner.e2e-spec.ts` — new `describe('DELETE ...')` block, 6 tests.
- `apps/ios/Thryve/Core/Networking/Endpoint.swift` — added `.deletePlannerExercise(day:entryId:)`.
- `apps/ios/Thryve/Data/Repositories/PlannerRepository.swift` — added `deleteExercise` (via `APIClient.sendNoContent`, same pattern as `deleteHabit`).
- `apps/ios/Thryve/Features/Planner/PlannerViewModel.swift` — added `deleteExercise(entryId:)`.
- `apps/ios/Thryve/Features/Planner/PlannerView.swift` — wires each card's new `onDelete` closure.
- `apps/ios/Thryve/Components/PlannerExerciseCard.swift` — added the DELETE (trash icon) button and `onDelete` callback.
- `apps/ios/ThryveTests/PlannerViewModelTests.swift` — `FakePlannerRepository` gained `deleteExercise`; 2 new tests (removes only the matching entry preserving order, failure leaves the list unchanged).

## Changelog

- Backend: `DELETE /planner/:day/exercises/:entryId`, TDD'd red→green against 6 new e2e tests
- iOS: `PlannerExerciseCard` DELETE button, `PlannerViewModel.deleteExercise`; 2 new unit tests
- **Epic 05 (Weekly Exercise Planning) is now fully implemented on the backend** — all 4 stories' endpoints exist and are e2e-tested

## Tests

- Backend: `109/109` e2e passing (`nx run backend:test-e2e`, full suite — up from 103/103 at Story 05-03, 6 new) + `10/10` unit passing (unchanged). One transient run mid-session showed 61 unrelated failures across multiple test files (`habits.e2e-spec.ts`'s `beforeAll` included) — a `MongoMemoryServer` resource-contention flake, not a real regression; two immediate re-runs came back fully green.
- iOS: 2 new `PlannerViewModelTests`; **compile-checked only** (`xcodebuild build-for-testing -destination 'generic/platform=iOS Simulator'` → `** TEST BUILD SUCCEEDED **`) — **not run, no live on-device verification of any of the 3 Acceptance Criteria** — see Follow-ups

## Follow-ups

- **Same as every other story in this epic today: no live iOS verification, not checked off anywhere.** This closes out the full Planner feature set (view/select, add, inline-edit, delete) written in one continuous session while the user's phone was unavailable — all four stories (05-01 through 05-04) now need the same live-verification pass together, not one at a time.
- **One more judgment call to double-check live, alongside 05-02's Library-back-button one:** the no-confirmation delete. If it turns out to feel too easy to lose an exercise by accident once actually used on-device, adding a confirmation (or a brief undo toast) would be a small follow-up, not a redesign.
- Next live session: run `pnpm run ios:run`, and walk the *entire* Epic 05 flow in one pass — pick a day, add a couple of exercises via the Library, edit one's stat grid, delete another, confirm the remaining card's order and values, confirm the deleted exercise can be immediately re-added. Then the real on-device `xcodebuild test` for the full suite (Planner + everything else).
- Once live-verified: check all four Epic 05 stories' boxes (05-01 through 05-04) *and* the Epic 05 box itself in `docs/plan/epics/epic-05-weekly-exercise-planning.md` and `docs/plan/todo.md`; update `README.md`'s Progress section (this would be the first fully-complete epic entry since Epic 04).
- **Checked off 2026-09-29** — live-verified by the user on a physical iPhone via `docs/plan/verification-checklist.md` (all of Epic 05).
