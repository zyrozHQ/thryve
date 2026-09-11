# 02-02 — Browse & Filter Exercise Library

## What was done
Built `GET /exercises` — the first paginated collection endpoint in the project — and the iOS Library tab that consumes it: search + the real, ungrouped 15-`body_parts` filter-chip taxonomy (not the Stitch mockup's naive 6-chip grouping, per `docs/spec/spec.md#09`), combined filtering, and infinite-scroll pagination over the full 5,125-exercise catalog.

Since no endpoint in this project had ever needed pagination metadata before, `ResponseInterceptor` only knew how to produce `{ data: <whatever> }` — there was no way for a controller to attach `meta.pagination` at all. Added a `PaginatedResponse<T>` wrapper class the interceptor special-cases (`{ data: items, meta: { pagination } }` when a controller returns one, the existing behavior otherwise) — a reusable building block for every future paginated endpoint, not a one-off for this story. Query-param DTOs (`page`/`limit` as numbers, not strings) also needed the global `ValidationPipe`'s `transform: true`, never turned on before since nothing used query-param coercion yet.

`ExerciseResponseDto` deliberately excludes `relatedExercises` entirely (Criterion 6) and only assigns `imageUrl`/`videoUrl`/`targetMuscles`/`synergistMuscles` when the source document actually has them — an omitted property serializes as absent from the JSON response, the same "genuinely absent, never null/empty" contract Story 02-01 established at the database layer, now carried through the API too (re-verified end-to-end with a dedicated e2e test).

The user supplied `docs/ui/library.html` as the exact visual reference only after the first iOS pass (built from the textual spec alone) didn't match — same pattern as Stories 01-01/01-02. Three rounds of correction followed: the initial screen used a native nav bar + generic chip/card styling instead of the mockup's sticky "ThryvE" wordmark header, underline-style search field, and specific pill/gradient/row treatment; then the row's background image needed containing to a fixed inset box (initially it deliberately bled past the row's top/bottom per the mockup's own `h-[120%]` overflow effect, which the user asked to change to a fully-contained 5px-inset instead); then a real sizing bug surfaced where a source image with an unusual aspect ratio stretched across the entire row, because only the image's height was constrained — `scaledToFit()` alone doesn't bound width, so it needed an explicit fixed width too. Also caught two intentional *deviations* from the mockup, both because the mockup contradicts an already-confirmed product decision (`docs/spec/spec.md#09`): the mockup's 6-chip grouped taxonomy stays the real 15-category one, and the mockup's per-category colored tag borders (CHEST cyan, BACK volt-green, LEGS pink) stay uniformly neutral (Criterion 3).

## Affected files
- `apps/backend/src/core/interceptors/paginated-response.ts` — new; `PaginatedResponse<T>` wrapper class
- `apps/backend/src/core/interceptors/response.interceptor.ts` — special-cases `PaginatedResponse` into `{ data, meta: { pagination } }`
- `apps/backend/src/core/bootstrap.ts` — global `ValidationPipe` gains `transform: true`
- `apps/backend/src/modules/exercises/dto/list-exercises-query.dto.ts` — new; `bodyPart`/`search`/`page`/`limit`, `BODY_PART_CATEGORIES` (the real 15, exported for reuse)
- `apps/backend/src/modules/exercises/dto/exercise-response.dto.ts` — new; omits `relatedExercises` entirely, omits other optional fields when absent
- `apps/backend/src/modules/exercises/exercises.repository.ts` — new; `findMany()` (bodyPart/search/pagination against `{ deletedAt: null }`), regex-escapes free-text search input
- `apps/backend/src/modules/exercises/exercises.service.ts` — new; maps repository results to `ExerciseResponseDto[]` + `ApiPaginationMeta`
- `apps/backend/src/modules/exercises/exercises.controller.ts` — new; `GET /exercises`, returns `PaginatedResponse`
- `apps/backend/src/modules/exercises/exercises.module.ts` — now registers the controller/service/repository (was schema-only from Story 02-01)
- `apps/backend/src/modules/exercises/schemas/exercise.schema.ts` — `relatedExercises` retyped `string[]` → `Types.ObjectId[]` (the user's own follow-up: these values are other exercises' `_id`s, so they should be the real reference type, directly usable in an `_id`/`$in` query or a future `$lookup`)
- `apps/backend/src/scripts/seed-exercises.ts` — `toExerciseDocument()` now maps `related_exercises` to `Types.ObjectId[]`
- `apps/backend/test/exercises.e2e-spec.ts` — new; 9 tests (default pagination, bodyPart filter, search filter, combined filter, "All", cross-page no-overlap, invalid-category rejection, field-omission re-verified through the API, `relatedExercises` never surfaced)
- `apps/ios/Thryve/Core/Networking/Endpoint.swift` — added `queryItems: [URLQueryItem]` + an `exercises(bodyPart:search:page:limit:)` factory
- `apps/ios/Thryve/Core/Networking/APIClient.swift` — `send()` now builds the URL via `URLComponents` (needed for query items), not `URL(string:relativeTo:)`
- `apps/ios/Thryve/Models/Exercise.swift` — new; mirrors `ExerciseResponseDto`
- `apps/ios/Thryve/Data/Repositories/ExerciseRepository.swift` — new; protocol + `APIExerciseRepository`
- `apps/ios/Thryve/App/AppEnvironment.swift` — added `exerciseRepository`
- `apps/ios/Thryve/Core/Navigation/AppRootNavigation.swift` / `App/AppRootView.swift` — thread `exerciseRepository` down to the Library tab
- `apps/ios/Thryve/Features/Library/LibraryViewModel.swift` — real content (was `let title = "Library"`): filter/search/pagination state, debounce-friendly `search()`, last-item-triggered `loadNextPageIfNeeded()`
- `apps/ios/Thryve/Features/Library/LibraryView.swift` — real content (was `PlaceholderScreen`); rewritten twice more after `docs/ui/library.html` arrived — sticky "ThryvE" header, underline search field, pill chips, full-bleed 180pt rows with a fixed-box, screen-blended, grayscale, 5px-inset background image
- `apps/ios/Thryve/Core/Theme/Color+Theme.swift` — added `surfaceContainerLowest`, `onPrimaryContainer`, `primaryFixedDim` tokens (this screen's exact reference colors)
- `apps/ios/ThryveTests/LibraryViewModelTests.swift` — new; 7 tests (default state, initial load, filter/search reload-from-page-one, combined filter+search, next-page append, no-op past the last page)
- `docs/ui/library.html` — added by the user; the reference design this story ports (after the fact — see Follow-ups)

## Changelog
- Backend: designed `PaginatedResponse`/`ResponseInterceptor` extension first (no prior pagination mechanism existed), then the DTOs/repository/service/controller; TDD'd against 9 new e2e tests, computing exact expected counts from the real dataset via a one-off Python script (`bodyPart=Neck` → 62, `search=neck` → 55, both combined → 13) before writing assertions
- Hit `FilterQuery<T>` no longer existing in Mongoose 9.x (renamed `QueryFilter<T>`) — fixed the import
- `nx run backend:test-e2e -- --testPathPatterns=exercises.e2e` → 9/9 green; full `nx run-many -t lint test test-e2e build -p backend` → all green after two small lint fixes (`no-inferrable-types` on the DTO's numeric defaults, an unused `eslint-disable` comment)
- User flagged (mid-implementation) that `relatedExercises` should be `ObjectId[]`, not `string[]` — fixed the schema and seed script, re-ran the full suite, then re-ran the live seed against real MongoDB Atlas twice more (once to migrate existing documents' field type, once to confirm it stayed idempotent afterward)
- Live-verified `GET /exercises` against real MongoDB Atlas: default pagination, `bodyPart=Neck`, invalid-category 400, and the combined-filter count all matched exactly
- iOS: built the Library screen from the textual spec alone first (no mockup existed yet) — search bar, generic chip row, target-muscle tag rows; full suite 28/28, live-verified functionally (search/filter/pagination all worked) but the user flagged the *visual* design as not matching
- User supplied `docs/ui/library.html` — reread it, extracted its exact header/search-field/chip/row styling, and rebuilt `LibraryView` around it: sticky "ThryvE" wordmark (48pt Bebas Neue), underline-style search input, pill-shaped chips (cyan active / dark inactive), full-bleed 180pt rows with a horizontal tonal gradient, screen-blended grayscale background image, and switched row tags from `targetMuscles` to `bodyParts` to match the mockup's actual tag content pattern — while deliberately keeping two confirmed-spec overrides intact: the real 15-category (not 6-chip) taxonomy, and uniformly neutral (not per-category colored) tags
- User asked for the row's background image to be contained within a 5px inset instead of bleeding past the row edges (the mockup's own `h-[120%]` effect) — changed the image's frame to fit within the row's bounds plus a `.padding(5)`
- User then reported some images still expanding to fill the whole row — root cause: only the image's height was constrained, so `scaledToFit()` sized an unusually-wide-aspect-ratio source image far wider than intended; fixed by giving the image an explicit fixed width *and* height box before applying the padding
- Full suite stayed green (28/28) through all three visual-correction rounds; live-verified after each, with final user confirmation ("Matches well")

## Tests
- Backend: `9/9` e2e passing (`nx run backend:test-e2e -- --testPathPatterns=exercises.e2e`) + `nx run-many -t lint test test-e2e build -p backend` all green
- iOS: `28/28` XCTest passing on the connected physical device (4 `AppRootViewModelTests` + 3 `HealthSyncViewModelTests` + 7 `LibraryViewModelTests` + 8 `PhysicalBaselineViewModelTests` + 1 `ProgressTabViewModelTests` + 3 `TabBarSmokeTests` + 2 `WorkoutViewModelTests`)
- Live verification: backend — `curl` combinations against real MongoDB Atlas; iOS — search/filter/pagination exercised live on-device, three rounds of visual correction against `docs/ui/library.html`, user-confirmed final match

## Follow-ups
- `docs/ui/library.html` arrived only after the first iOS implementation pass — unlike Stories 01-01/01-02, this story didn't have the reference up front. Worth checking for a design mockup before starting the iOS Task on future Library/Exercise-adjacent stories (02-03 in particular), rather than assuming none exists.
- Exercise detail view (tapping a row) is genuinely out of scope here — Story 02-03. Rows are currently non-interactive (no tap target wired).
- Default list ordering is alphabetical by `name` (a repository-level decision made this story, not previously specified) — `docs/spec/spec.md#09` explicitly left default ordering as an open question; revisit if `sortPriority`-based ordering turns out to matter later.
- The row's background image reuses the exercise's own demo photo in place of the mockup's generic anatomy-diagram artwork, since no such asset exists in the dataset — an intentional, documented substitution, not an oversight.
- `PaginatedResponse`/`ResponseInterceptor`'s extension is now the canonical pattern for any future paginated endpoint (Habits list, Workout Ledger, etc.) — worth adding to `AGENTS.md`'s canonical patterns section once a second consumer confirms the shape holds up.

## Related
- Depends on [02-01 — Exercise Dataset Seeded into MongoDB](./02-01-exercise-dataset-seeded.md)
