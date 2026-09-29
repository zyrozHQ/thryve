# 05-02 — Add an Exercise to a Day's Plan

## What was done

The full add-exercise flow from `docs/spec/spec.md#04--exercise-planner-add-exercise-flow`: the Planner's **+** pushes the shared Exercise Library onto the same navigation stack (not a tab switch), the Exercise Video Demo screen's CTA becomes context-sensitive ("ADD TO [DAY]'S PLAN" / disabled "ALREADY IN [DAY]'S PLAN"), confirming appends a placeholder entry and pops back to the Library list (not the Planner) so the user can add more in one visit.

**Backend** — `POST /planner/:day/exercises` (`AddPlannerExerciseDto { exerciseId }`, validated `@IsMongoId()`). `PlannerService.addExercise` looks the exercise up first (404 if unknown), checks the day's current entries for a duplicate (409 Conflict if found), then appends via `PlannerRepository.appendEntry` — a `findOneAndUpdate` `$push` with `upsert: true` that lazily creates the day's document on its first-ever write, exactly as Story 05-01's schema comment anticipated. This is a check-then-write two-step, not one atomic Mongo op — deliberately consistent with every other module's repository split in this codebase (no distributed locking anywhere else either), and a same-instant duplicate race isn't a realistic concern for a single-user app. Returns the newly-created entry (201), already resolved to its exercise's name/photo, so the iOS side never needs a follow-up fetch to render it.

**iOS** — the real work here was untangling `LibraryView`'s ownership of its own `NavigationStack`: it's a tab root today (Story 02-02), but Criterion 1 requires it to be *pushed onto the Planner's own stack* when reached via the **+**, and SwiftUI navigation breaks with a `NavigationStack` nested inside another. Pulled the stack out to the call site (`AppRootNavigation` wraps it for the tab-root case; `PlannerView` pushes it bare via `navigationDestination(isPresented:)`) — `LibraryView` itself is now stack-agnostic. Added `ExerciseDetailContext` (`.libraryTab` / `.plannerDay(PlannerAddTarget)`) threaded from `PlannerView` → `LibraryView` → `ExerciseDetailView`, and a narrow `PlannerAddTarget` protocol (`selectedDay`, `isExerciseInPlan`, `addExercise`) so `ExerciseDetailViewModel` doesn't need to know about the concrete `PlannerViewModel` type — `PlannerViewModel` conforms directly, and since it's a reference type (`@Observable` class), a successful add mutates the very same `exercises` array the Planner screen will re-render once the user navigates back — no extra re-fetch wiring needed. `LibraryView`'s topBar gained a leading back chevron, shown only in `.plannerDay` context (the system nav bar stays hidden in both, per spec's "identical layout" wording, but spec step 8 explicitly describes tapping back, which the tab-root case has no need for and previously had no way to do explicitly beyond an edge-swipe gesture) — flagged below as a judgment call, not an explicit spec instruction.

## Affected files

- `apps/backend/src/modules/planner/dto/add-planner-exercise.dto.ts` — new; `@IsMongoId()`-validated `exerciseId`.
- `apps/backend/src/modules/planner/planner.repository.ts` — added `appendEntry` (upsert + `$push`, `returnDocument: 'after'` not the deprecated `new: true`).
- `apps/backend/src/modules/planner/planner.service.ts` — added `addExercise` (404 unknown exercise, 409 duplicate, placeholder 3/10/null values).
- `apps/backend/src/modules/planner/planner.controller.ts` — `POST /planner/:day/exercises`, `@HttpCode(201)`.
- `apps/backend/test/planner.e2e-spec.ts` — new `describe('POST /api/planner/:day/exercises')` block, 7 tests.
- `apps/ios/Thryve/Features/Library/ExerciseDetailContext.swift` — new; `PlannerAddTarget` protocol + `ExerciseDetailContext` enum.
- `apps/ios/Thryve/Features/Library/LibraryView.swift` — dropped its own `NavigationStack`; added `context` param; topBar gains a conditional back chevron.
- `apps/ios/Thryve/Features/Library/ExerciseDetailViewModel.swift` — added `context`, `ctaTitle`, `isCTADisabled`, `isAdding`, `addErrorMessage`, `addToPlan()`.
- `apps/ios/Thryve/Features/Library/ExerciseDetailView.swift` — `addToWorkoutButton` is now context-driven (title/disabled/spinner/error), pops via `dismiss()` on a successful add.
- `apps/ios/Thryve/Features/Planner/PlannerViewModel.swift` — conforms to `PlannerAddTarget` (`isExerciseInPlan`, `addExercise`).
- `apps/ios/Thryve/Features/Planner/PlannerView.swift` — floating **+** button, `navigationDestination(isPresented:)` pushing `LibraryView` in `.plannerDay(viewModel)` context; empty-state copy switched to `DayOfWeek.fullName`.
- `apps/ios/Thryve/Core/Navigation/AppRootNavigation.swift` — now supplies `LibraryView`'s `NavigationStack` for the tab-root case; threads `exerciseRepository` to `ProgressTabView`.
- `apps/ios/Thryve/Features/Progress/ProgressTabView.swift` — threads `exerciseRepository` through to `PlannerView`.
- `apps/ios/Thryve/Models/Habit.swift` — added `DayOfWeek.fullName` ("FRIDAY") for the CTA copy.
- `apps/ios/Thryve/Models/Planner.swift` — added `AddPlannerExerciseRequest`.
- `apps/ios/Thryve/Core/Networking/Endpoint.swift` — added `.addPlannerExercise(day:exerciseId:)`.
- `apps/ios/Thryve/Data/Repositories/PlannerRepository.swift` — added `addExercise(day:exerciseId:)`.
- `apps/ios/ThryveTests/ExerciseDetailViewModelTests.swift` — 7 new tests (both contexts' CTA copy/disabled state, add success/failure/no-op-when-duplicate/no-op-in-library-context).
- `apps/ios/ThryveTests/PlannerViewModelTests.swift` — 3 new tests (`isExerciseInPlan`, `addExercise` success/failure).

## Changelog

- Backend: `POST /planner/:day/exercises`, TDD'd red→green against 7 new e2e tests (90 → 97 total)
- iOS: `LibraryView` de-coupled from its own `NavigationStack` so it can be pushed onto the Planner's; `ExerciseDetailContext`/`PlannerAddTarget` added for the three-way CTA; `PlannerView` gained its floating **+**; 10 new unit tests written across both view models

## Tests

- Backend: `97/97` e2e passing (`nx run backend:test-e2e`, full suite — up from 90/90 at Story 05-01, 7 new) + `10/10` unit passing (`nx run backend:test`, unchanged)
- iOS: 10 new unit tests written (7 `ExerciseDetailViewModelTests`, 3 `PlannerViewModelTests`); **compile-checked only** (`xcodebuild build-for-testing -destination 'generic/platform=iOS Simulator'` → `** TEST BUILD SUCCEEDED **` after regenerating the Xcode project to pick up the new `ExerciseDetailContext.swift` file, scratch build dir removed after) — **not run, and no live on-device verification of any of the 6 Acceptance Criteria** — see Follow-ups

## Follow-ups

- **Same as Story 05-01: no live iOS verification, not checked off anywhere.** Continuing straight through this story per the user's own instruction (mid-session, phone left the building for the day) to keep working without waiting for approval or running the app. All 6 Acceptance Criteria are navigation/UI behavior — pushing the Library over the Planner with Progress still highlighted, the CTA's exact copy in each state, the pop-back-to-Library-list behavior, duplicate blocking — none of which a unit test or compile check actually exercises end to end.
- **One judgment call worth double-checking live, not just in code review:** `LibraryView`'s back chevron only appearing in `.plannerDay` context (see "What was done"). Spec step 8 describes "user taps back," but the same spec section also says the Library screen reached via the Planner is "identical layout/content to the Library tab's own home view — no stripped-down or Planner-specific variant." I read "identical layout" as being about the search/filter/rows content, not literally forbidding a small additive back affordance the tab-root case doesn't need — but this is exactly the kind of thing to look at on-device and override if it reads wrong.
- Next session (or later today): run `pnpm run ios:run`, open Progress → Exercise Planner → **+**, walk the full flow — add an exercise, confirm the CTA text/disabled state on a re-visit to the same exercise, confirm landing back on the Library list (not the Planner) after a successful add, confirm back-from-Library returns to the Planner showing the new card. Then the real on-device `xcodebuild test` for both this and Story 05-01's tests together.
- Toast/confirmation copy (spec step 6, "exact wording TBD") was not implemented — no toast exists at all right now; the screen just pops back silently on success. Worth deciding at the same live-review pass, not left as a silent gap.
- Once live-verified (both this story and 05-01, since 05-01 is still open too): check both stories' boxes, advance `docs/plan/todo.md`'s Execution Status, update `README.md`'s Progress section.
- **Checked off 2026-09-29** — live-verified by the user on a physical iPhone via `docs/plan/verification-checklist.md` (all of Epic 05).
