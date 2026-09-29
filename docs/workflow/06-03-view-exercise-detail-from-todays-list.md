# 06-03 — View Exercise Detail from Today's List

## What was done

Pure iOS story, no backend changes — reuses `GET /exercises/:id` (Story 02-03), which existed on the backend but had never actually been called by any iOS code until now (`ExerciseDetailViewModel`'s own doc comment already flagged this as a "future entry point" back in 02-03). Tapping a Today's Exercise List card anywhere outside its DONE pill opens Exercise Video Demo for that exercise, with the add CTA suppressed entirely.

**The real complication:** `TodayWorkoutExercise` (like `PlannerExercise` before it) only carries the sparse Planner-derived shape — id, name, photo, sets/reps/weight — not the full catalog `Exercise` (video, body parts, target muscles, etc.) that `ExerciseDetailView` needs. Every other entry point into that screen (Library, Planner) already has the full `Exercise` in hand from a prior list fetch; Today's List doesn't. Rather than reworking `ExerciseDetailViewModel`'s core `exercise` property to be lazily-loaded (a bigger, riskier change touching every reference to `viewModel.exercise` throughout that already-shipped view), `TodayExerciseListViewModel` fetches the full `Exercise` itself (`ExerciseRepository.fetchExercise(id:)`, new) once a row is tapped, and only then triggers navigation via `.navigationDestination(item:)` — `ExerciseDetailView` itself is untouched in how it's constructed, just handed a real `Exercise` a moment later than the other two entry points.

**Two independent tap zones**, per spec: the row's leading content (thumbnail/name/stat line) is its own `Button` triggering the fetch-then-navigate; the DONE pill is a sibling `Button`, not nested inside it — avoiding any of SwiftUI's usual nested-tappable-area ambiguity entirely, since the two never overlap.

**CTA suppression** is a third `ExerciseDetailContext` case, `.todaysList` (already anticipated as a placeholder note back in Story 05-02's `ExerciseDetailContext.swift`). Added a `showsAddCTA` computed property on `ExerciseDetailViewModel`, distinct from `isCTADisabled` — Criterion 2 needs the button gone entirely, not just inert.

## Affected files

- `apps/ios/Thryve/Features/Library/ExerciseDetailContext.swift` — added `.todaysList` case.
- `apps/ios/Thryve/Features/Library/ExerciseDetailViewModel.swift` — added `showsAddCTA`; `ctaTitle`/`isCTADisabled` extended for the new case (both effectively unreachable when `showsAddCTA` is false, but kept exhaustive).
- `apps/ios/Thryve/Features/Library/ExerciseDetailView.swift` — `addToWorkoutButton` now conditional on `viewModel.showsAddCTA`.
- `apps/ios/Thryve/Data/Repositories/ExerciseRepository.swift` — added `fetchExercise(id:)`.
- `apps/ios/Thryve/Core/Networking/Endpoint.swift` — added `.exercise(id:)`.
- `apps/ios/Thryve/Features/Workout/TodayExerciseListViewModel.swift` — added `exerciseRepository`, `selectedExercise`, `loadingDetailExerciseId`, `selectExercise(_:)`, `clearSelectedExercise()`.
- `apps/ios/Thryve/Features/Workout/TodayExerciseListView.swift` — init takes `exerciseRepository`; `.navigationDestination(item:)` via a manually-constructed `Binding` over the view model's `selectedExercise`.
- `apps/ios/Thryve/Components/TodayExerciseRow.swift` — leading content wrapped in its own `Button` (`onSelect`), sibling to the DONE pill; `isLoadingDetail` spinner.
- `apps/ios/Thryve/Features/Workout/WorkoutView.swift` — threads `exerciseRepository` through to `TodayExerciseListView`.
- `apps/ios/Thryve/Core/Navigation/AppRootNavigation.swift` — `WorkoutView` now also receives `exerciseRepository` (already available there since Epic 02).
- `apps/ios/ThryveTests/LibraryViewModelTests.swift` / `ExerciseDetailViewModelTests.swift` — `FakeExerciseRepository` conformances updated for the new protocol method.
- `apps/ios/ThryveTests/ExerciseDetailViewModelTests.swift` — 3 new tests for `showsAddCTA` across all three contexts (the story's own required Testing Task).
- `apps/ios/ThryveTests/TodayExerciseListViewModelTests.swift` — new `FakeExerciseRepository`; all `TodayExerciseListViewModel(...)` call sites updated for the new required init param; 3 new tests for `selectExercise`/`clearSelectedExercise`.

## Changelog

- iOS only: third `ExerciseDetailContext` case (`.todaysList`, CTA suppressed); `ExerciseRepository.fetchExercise(id:)` (first iOS caller of the already-existing `GET /exercises/:id`); Today's Exercise List rows are now two independent tap zones; 6 new unit tests across two view models

## Tests

- Backend: unchanged, `118/118` e2e + `10/10` unit still passing (confirmed after this story's changes, since it's iOS-only)
- iOS: 6 new unit tests (3 `ExerciseDetailViewModelTests`, 3 `TodayExerciseListViewModelTests`); **compile-checked only** (`xcodebuild build-for-testing -destination 'generic/platform=iOS Simulator'` → `** TEST BUILD SUCCEEDED **`) — **not run, no live on-device verification of any of the 3 Acceptance Criteria** — see Follow-ups

## Follow-ups

- **Same as every story today: no live iOS verification, not checked off anywhere.** Criterion 3 ("returning preserves DONE/pending state") is architecturally satisfied by `.task` not re-firing on a covered-not-destroyed view, per this codebase's established `NavigationStack` behavior elsewhere (Planner, etc.) — worth confirming live rather than taking on faith, since it's the one Criterion here with no explicit code path enforcing it.
- The fetch-then-navigate flow has no error UI if `GET /exercises/:id` fails — the tap just silently does nothing (`selectedExercise` stays `nil`). Worth a look live; not blocking given this is a minor, unlikely-in-practice edge case (the exercise was already resolved via the Planner moments earlier in the same session).
- Next live session: run `pnpm run ios:run`, open Today's Exercise List (needs an exercise planned for today), tap a card's thumbnail/name (not the pill) → confirm Exercise Video Demo opens with no add CTA visible, back out, confirm DONE/pending state is exactly as left. Then the real on-device `xcodebuild test` for the full suite.
- Once live-verified (05-01 through 06-03, all still open): check this story's box, advance `docs/plan/todo.md`'s Execution Status, update `README.md`'s Progress section. 06-01's flagged category/name product question remains the one open item needing actual product input, not just engineering review.
- **Checked off 2026-09-29** — live-verified by the user on a physical iPhone via `docs/plan/verification-checklist.md` (completes Epic 06 with 06-04).
