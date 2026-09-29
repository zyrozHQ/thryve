# 05-03 — Edit Sets/Reps/Weight Inline on the Planner

## What was done

Tapping a Planner card's stat grid makes Sets/Reps/Weight editable in place, per `docs/spec/spec.md#04`'s "no confirm/cancel modal" UI state — a "DONE" tap commits the edit and returns to the display state, with no separate screen involved anywhere.

**Backend** — `PATCH /planner/:day/exercises/:entryId` (`UpdatePlannerExerciseDto`, all three fields optional/positive-only). This required a retrofit to Stories 05-01/05-02's `PlannerEntry` schema: entries previously had `{ _id: false }` (no id of their own), but addressing *one specific entry* by `:entryId` needs a real, stable identifier distinct from `exerciseId` (which only identifies the catalog item, and — while currently unique per day thanks to 05-02's duplicate blocking — was never meant to double as this row's own key). Removed the `{ _id: false }` override so Mongoose's default array-subdocument `_id` applies, added `id` to `PlannerEntryResponseDto`, and had `addExercise` generate that id explicitly (so the 201 response's `id` is the real, final one, not a placeholder needing a follow-up read). `PlannerRepository.updateEntry` patches via the positional `$` operator (`entries.$.sets`, etc.) — guarded against MongoDB rejecting a literal empty `$set` when a caller PATCHes with every field omitted. A malformed or unknown `entryId` is a 404, matching `ExercisesRepository.findById`'s established "same 404 path for unknown and malformed" convention.

This retrofit meant the raw-driver test fixtures in `planner.e2e-spec.ts` (`connection.collection('planner').insertOne(...)`) needed explicit `_id`s added to their entries too — a raw MongoDB insert, unlike Mongoose's own document creation, never auto-generates a subdocument's `_id` the way Mongoose does, so the existing Story 05-01 fixture would otherwise have crashed `PlannerEntryResponseDto.from()` on `entry._id.toString()`.

**iOS** — `PlannerExercise.id` is now the entry's own id (previously a computed alias for `exerciseId`, which the model doc comment already flagged in passing but hadn't needed to be real yet). `PlannerExerciseCard` gained local `@State` edit mode: tapping the display stat grid captures the current values into draft `TextField`s, and "DONE" parses them (falling back to the prior value for anything blank/non-numeric — an emptied `weight` field intentionally leaves the existing weight alone rather than becoming `0`, matching the backend's own "no way to clear weight" contract) and calls back up to `PlannerView`, which invokes `PlannerViewModel.updateExercise(entryId:sets:reps:weight:)`. That replaces just the matching entry in the `exercises` array by `id` — Criterion 3 (no cross-card interference) falls out of two independent facts: each card's edit-mode `@State` is local to that view instance, and the view model only ever touches the one array element whose `id` matches.

## Affected files

- `apps/backend/src/modules/planner/schemas/planner-day.schema.ts` — `PlannerEntry` no longer opts out of `_id`; added an undecorated `_id!: Types.ObjectId` field (Mongoose-populated, same convention as `Habit.createdAt`/`updatedAt`).
- `apps/backend/src/modules/planner/dto/planner-day-response.dto.ts` — `PlannerEntryResponseDto` gained `id`.
- `apps/backend/src/modules/planner/dto/update-planner-exercise.dto.ts` — new; `UpdatePlannerExerciseDto` + exported `PlannerEntryUpdate` type.
- `apps/backend/src/modules/planner/planner.repository.ts` — added `updateEntry` (positional `$` update, empty-`$set` guard); `appendEntry`'s stale `new: true` comment corrected to `returnDocument: 'after'`.
- `apps/backend/src/modules/planner/planner.service.ts` — `addExercise` now generates the entry's `_id` explicitly; added `updateExercise` (404 on unknown/malformed entry or day mismatch).
- `apps/backend/src/modules/planner/planner.controller.ts` — `PATCH /planner/:day/exercises/:entryId`.
- `apps/backend/test/planner.e2e-spec.ts` — added explicit entry `_id`s to the raw-driver fixtures (05-01's 'mon' fixture and 05-02's "existing day" fixture both needed this); `PlannerEntryData` gained `id`; new `describe('PATCH ...')` block, 6 tests.
- `apps/ios/Thryve/Models/Planner.swift` — `PlannerExercise.id` is now a real decoded field (not computed from `exerciseId`); added `UpdatePlannerExerciseRequest`.
- `apps/ios/Thryve/Core/Networking/Endpoint.swift` — added `.updatePlannerExercise(day:entryId:sets:reps:weight:)`.
- `apps/ios/Thryve/Data/Repositories/PlannerRepository.swift` — added `updateExercise`.
- `apps/ios/Thryve/Features/Planner/PlannerViewModel.swift` — added `updateExercise(entryId:sets:reps:weight:)` (replace-in-place by `id`).
- `apps/ios/Thryve/Features/Planner/PlannerView.swift` — wires each card's `onUpdate` closure to the view model.
- `apps/ios/Thryve/Components/PlannerExerciseCard.swift` — rewritten with local edit-mode state, editable stat fields, "DONE" commit.
- `apps/ios/ThryveTests/PlannerViewModelTests.swift` — `FakePlannerRepository` gained `updateExercise`; `makeExercise` helper takes optional sets/reps/weight; 3 new tests (replace-in-place, no cross-entry effect, failure leaves list unchanged).

## Changelog

- Backend: `PATCH /planner/:day/exercises/:entryId`, TDD'd against 6 new e2e tests — but see Follow-ups for a process note on how this one actually went
- `PlannerEntry` subdocuments gained a real `_id`, retrofitted through 05-01/05-02's existing code and test fixtures
- iOS: `PlannerExerciseCard` inline-edit interaction, `PlannerExercise.id` is now the real entry id; 3 new unit tests

## Tests

- Backend: `103/103` e2e passing (`nx run backend:test-e2e`, full suite — up from 97/97 at Story 05-02, 6 new) + `10/10` unit passing (unchanged)
- iOS: 3 new `PlannerViewModelTests`; **compile-checked only** (`xcodebuild build-for-testing -destination 'generic/platform=iOS Simulator'` → `** TEST BUILD SUCCEEDED **`) — **not run, no live on-device verification of any of the 3 Acceptance Criteria** — see Follow-ups

## Follow-ups

- **Process note, for the record:** unlike 05-01/05-02, this story's backend didn't go strictly red-then-green. The `_id` schema retrofit had to touch `PlannerEntryResponseDto` and the existing 05-01/05-02 test fixtures *before* a new PATCH test could even compile/run meaningfully, so the repository/service/controller landed close together with the tests rather than visibly failing first. The tests do genuinely exercise the real implementation (all 103 pass, including the pre-existing 97), just without the usual isolated red step for the new endpoint specifically.
- **Same as 05-01/05-02: no live iOS verification, not checked off anywhere.** All 3 Acceptance Criteria are interaction behavior (tap-to-edit, in-place persistence, per-card isolation) that a compile check can't confirm.
- Next live session: run `pnpm run ios:run`, open a Planner day with at least one exercise (added via the 05-02 flow), tap its stat grid, change a value, tap DONE, confirm it persists and that a sibling card's values are untouched. Then the real on-device `xcodebuild test` for all three open Planner stories together (05-01/05-02/05-03).
- Once live-verified (all three): check all three stories' boxes, advance `docs/plan/todo.md`'s Execution Status, update `README.md`'s Progress section.
- Not addressed here, consistent with Out of Scope: no loading/error UI on the card itself while a `PATCH` is in flight or if it fails — `PlannerExerciseCard` just calls back and returns to display state optimistically. Worth a look during live testing; not a blocker for the Acceptance Criteria as written.
- **Checked off 2026-09-29** — live-verified by the user on a physical iPhone via `docs/plan/verification-checklist.md` (all of Epic 05).
