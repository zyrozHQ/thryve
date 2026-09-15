# 02-03 — View Exercise Detail

## What was done

Built the shared Exercise Video Demo screen from the Library entry point — **Epic 02 (Exercise Library Foundation) is now fully complete**. Tapping a Library row pushes a detail screen showing the back-link, category chip(s), and exercise name; the video section and Target Muscles card each render or omit independently based on whether `videoUrl`/`targetMuscles` are present on that exercise (no placeholders, no "unavailable" messaging); Description/Instructions/Key Tips are never rendered anywhere (the app never modeled those fields, since the source dataset has 0% population for all three). The CTA reads "ADD TO CURRENT WORKOUT" per the Library entry context (a no-op for now — real add semantics land with Epic 06).

Two user follow-ups expanded scope mid-story, reversing an earlier decision from step 09:
1. **Related Exercises section** — `related_exercises` (previously "deliberately left unused" per `docs/spec/spec.md#09`) is now resolved server-side (`GET /exercises/:id/related`) to full exercise summaries and rendered as a section below the CTA, using the same `ExerciseRowCard` as the Library list. Fails silently to an empty list rather than surfacing an error, since it's a nice-to-have, not core screen content.
2. **Media fallback chain** — when `videoUrl` is absent, the media area now falls back to the exercise's still image (`imageUrl`) before falling back further to a "no media" placeholder; video still always wins when both exist. This doesn't affect Criteria 2/3 — video/Target Muscles still independently omit exactly as specced — it only changes what fills the video section's own space when there's no video.

`docs/spec/spec.md#09`, its story file, and `epic-02`'s Out of Scope notes are updated to flag this reversal rather than leave the historical "left unused" record silently stale.

The iOS `LibraryView`'s old private `ExerciseRow` was extracted into a standalone, reusable `ExerciseRowCard` component so both the Library list and the new Related Exercises section share the exact same row rendering.

## Affected files

- `apps/backend/src/modules/exercises/exercises.repository.ts` — `findById` (malformed-id-safe, returns `null` rather than throwing a Mongoose `CastError`) and `findByIds` (bulk lookup for related-exercise resolution)
- `apps/backend/src/modules/exercises/exercises.service.ts` — `findById` (404 via `NotFoundException`), `findRelated` (resolves `relatedExercises` ids via the repository, 404s if the source exercise itself doesn't exist)
- `apps/backend/src/modules/exercises/exercises.controller.ts` — `GET /exercises/:id`, `GET /exercises/:id/related` (declared before `:id` for readability, though Express's router doesn't require the ordering here)
- `apps/backend/test/exercises.e2e-spec.ts` — 5 new tests: single-exercise lookup, 404 for a well-formed-but-unknown id, 404 (not 500) for a malformed id, related-exercises resolution, 404 for related-exercises on an unknown id
- `apps/ios/Thryve/Components/ExerciseRowCard.swift` — new; extracted from `LibraryView`'s old private `ExerciseRow`, now shared by both the Library list and the Related Exercises section
- `apps/ios/Thryve/Features/Library/ExerciseDetailView.swift` — new; the Exercise Video Demo screen (video/image/placeholder media, conditional Target Muscles card, Related Exercises section, CTA)
- `apps/ios/Thryve/Features/Library/ExerciseDetailViewModel.swift` — new; `hasVideo`/`hasImage`/`hasNoMedia`/`hasTargetMuscles` derived state, `loadRelatedExercises()`
- `apps/ios/Thryve/Features/Library/LibraryView.swift` — wired `NavigationLink`/`navigationDestination(for: Exercise.self)` to push `ExerciseDetailView`; old private `ExerciseRow` removed in favor of `ExerciseRowCard`
- `apps/ios/Thryve/Core/Networking/Endpoint.swift` — `relatedExercises(id:)` endpoint
- `apps/ios/Thryve/Data/Repositories/ExerciseRepository.swift` — `fetchRelatedExercises(id:)`
- `apps/ios/Thryve/Models/Exercise.swift` — `Exercise` now also `Hashable` (needed for `NavigationLink(value:)`/`navigationDestination`), replacing `Equatable`
- `apps/ios/ThryveTests/ExerciseDetailViewModelTests.swift` — new; 10 tests covering all 4 content-presence permutations, the media-fallback chain, and related-exercises load/failure
- `apps/ios/ThryveTests/LibraryViewModelTests.swift` — mock repository updated with the new `fetchRelatedExercises` method
- `docs/spec/spec.md#09` — flagged the `related_exercises` reversal (section G, its acceptance criterion, its Out of Scope note)
- `docs/plan/stories/story-02-03-view-exercise-detail.md` — Criteria 1–5 and all 4 Tasks checked off; added Criteria 6/7 for the two user follow-ups; Out of Scope note on `related_exercises` struck through
- `docs/plan/epics/epic-02-exercise-library-foundation.md` — Story 02-03 checked off, Definition of Done fully checked (**Epic 02 complete**), Out of Scope note on `related_exercises` struck through

## Changelog

- Backend: `GET /exercises/:id` (404 RFC 9457 for unknown/malformed ids) and `GET /exercises/:id/related`, TDD'd against 5 new e2e tests
- iOS: extracted `ExerciseRowCard`, built `ExerciseDetailView`/`ExerciseDetailViewModel`, wired `LibraryView` navigation
- User follow-up: added the Related Exercises section (backend endpoint + iOS repository method + UI section) and the video→image→placeholder media fallback
- Updated `spec.md#09`, the story file, and the epic file to reflect the `related_exercises` reversal
- Ran the full iOS suite (38/38) plus a scoped run of just `ExerciseDetailViewModelTests` (10/10) on a connected physical iPhone; live-verified on-device by the user

## Tests

- Backend: `25/25` e2e passing (`nx run backend:test-e2e -- --testPathPattern=exercises`), including 5 new tests for this story
- iOS: `38/38` XCTests passing on a connected physical iPhone (10 new `ExerciseDetailViewModelTests`), live-verified on-device by the user

## Follow-ups

- The devtunnel URL in `apps/ios/.env` (`https://gcr3n1gj-3000.inc1.devtunnels.ms/api/`) is a workaround for iOS's Local Network Privacy silently blocking requests to the documented LAN-IP convention (`README.md`'s iOS "How to Run" section) — the app never declares `NSLocalNetworkUsageDescription`/Bonjour services in `project.yml`, so iOS never even prompts for Local Network permission before denying it. Worth fixing properly (declare the permission, prompt once, fall back to LAN IP) so local dev doesn't depend on an external tunnel staying alive — not done here since the tunnel was already live and out of this story's scope.
- The "ADD TO CURRENT WORKOUT" CTA is intentionally a no-op — real add-to-workout semantics land with Epic 06 (Workout Execution).
- Related Exercises' `ExerciseRowCard` reuse means related exercises can themselves be tapped into a further nested detail push (not explicitly speced, but falls out naturally from `NavigationLink(value:)` + `navigationDestination` — not a decision this story made deliberately, just worth knowing it's already possible).
