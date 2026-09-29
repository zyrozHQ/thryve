# 07-01 — Browse Workout Ledger / History

## What was done

Opens Epic 07 (Workout History) — `GET /workout-sessions` lists every genuinely completed session up to yesterday, searchable and date-range-filterable, paginated. No new collection: same per-calendar-date `WorkoutSession` document Story 06-02 introduced, filtered to `completedAt !== null` and excluding today's date unconditionally (that one lives on the Dashboard, per spec, regardless of whether it happens to already be completed).

**Same spec gap as Story 06-01, handled differently this time.** The Ledger row's mockup shows a per-workout name ("HEAVY PUSH DAY") with no backing data anywhere in this app — 06-01 hit this first for the Dashboard card and dropped it for a fully generic "TODAY'S WORKOUT" label, flagged for product sign-off (still open). Here, since every completed session already has a real calendar date, the name is instead **derived** from that date's weekday (`workoutNameFor` → "Monday Workout", "Tuesday Workout", etc.) — genuine data, not invented mockup flavor text, though still not the bespoke per-workout name the original design implied. `category` is a hardcoded `'STRENGTH'` constant, not fabricated either — it's the only workout type this app's execution flow can currently produce (cardio sessions are explicitly out of scope per `docs/spec/spec.md#03`'s prior scope decision), so there's nothing to derive or store.

**Search is applied in-app, not pushed into the Mongo query.** Since the row's `name` is a derived field with no stored counterpart to index or `$regex` against, `WorkoutSessionsRepository.findManyCompleted` only handles the date-range/completedAt/exclude-today filtering (still database-side); the service then computes each result's weekday/name, filters by the search term (case-insensitive substring), and paginates *after* that filter — total/page-count are computed off the filtered set, not the raw query. This app's realistic volume (at most one session per calendar day, so a few hundred documents even after years of use) makes fetching the full date-range-filtered set into memory and paginating there a reasonable trade-off, not a scalability risk worth a more complex aggregation pipeline.

**Criterion 3 (most-recent-entry emphasis)** falls out of sort order alone — results are always most-recent-first, so the client can treat index 0 (on page 1) as "the emphasized row" without any extra backend flag. **Criterion 4 (paginate, not infinite-scroll)** is satisfied by the existing `PaginatedResponse`/`page`+`limit` convention already used by `GET /exercises`, applied here for the second time.

**Two small shared-helper extractions**, following the established "extract when a second module needs the identical logic" precedent from Story 06-01's `dayOfWeekFor`:
- `parseDateString` (local-time "YYYY-MM-DD" → `Date`, round-trip-validated) — extracted from `HabitsService.findDue`'s inline block, now also used for `from`/`to` query-param validation and to resolve each session's weekday for name derivation. `findDue` itself was refactored to call it, confirmed via the full e2e suite that this was a pure extraction with no behavior change.
- `formatTime` (local-time `Date` → "HH:mm") — new, needed because the Ledger row shows a time alongside its date; kept as a plain string for the same reason `CompletionSummaryResponseDto` avoids exposing `completedAt` directly — this app's iOS `JSONDecoder` has never been configured for ISO8601 date decoding, and introducing that now for one field wasn't worth it.

Session 06-04's presigned-URL selfie work (also landed this session, before this story) is unrelated except for sharing the same `WorkoutSessionsController`/`.service.ts`/`.repository.ts` files — no interaction between the two beyond that.

**iOS — the Workout Ledger screen itself, built after the backend**, since no reference HTML exists for this screen (unlike the Planner/Library, which had user-supplied mockups) — its layout follows `docs/spec/idea.md`'s text description directly: shared "ThryvE" header + back chevron (same cross-screen convention as `PlannerView`), a "WORKOUT LEDGER" headline, an underline-style search bar (reusing `LibraryView`'s exact visual style), a `Menu`-based date-range dropdown (`WorkoutLedgerDateRange`: Last 7/30/90 Days, All Time — `.allTime` omits the `from` param rather than sending an arbitrarily-early date), and rows showing the dumbbell icon/name/STRENGTH tag/date-time/Exercise Count plus a **non-interactive** reserved ⋮ icon (the row-level menu is explicitly out of scope per the story file). The most-recent-row emphasis (Criterion 3) is driven purely by `index == 0` in the currently-loaded list — no backend flag needed. Pagination is **explicit-button-only** (`loadMore()` called only from "LOAD PREVIOUS LOGS", never from a row's `.task`/`.onAppear`) — a deliberate departure from `LibraryViewModel.loadNextPageIfNeeded`'s infinite-scroll pattern, since Criterion 4 explicitly rules that out for this screen.

New `WorkoutSessionSummary` model, `Endpoint.workoutSessions`, and `WorkoutSessionRepository.fetchLedger` follow the exact same shape as `ExerciseRepository.fetchExercises`. `ProgressTabView` gained a second tools-section row ("Workout Diary") and a `workoutSessionRepository` init param threaded from `AppRootNavigation`; its `Route` enum gained a `.workoutLedger` case, keeping the value-based `NavigationLink`/`navigationDestination` style consistent all the way down — the same discipline this session's earlier navigation-bug fix established. Tapping a row currently pushes a placeholder `Text` view (Story 07-02 — View a Past Workout Session Detail — will replace it).

Hit one real compile issue: the new `WorkoutLedgerViewModelTests` file failed with "main actor-isolated ... cannot be referenced from a nonisolated autoclosure" errors, since `WorkoutLedgerViewModel` is `@MainActor` but the test class itself wasn't — fixed by annotating the whole test class `@MainActor`, matching a precedent already present (one test in `PlannerViewModelTests`) rather than a new pattern.

## Affected files

- `apps/backend/src/modules/habits/date.util.ts` — added `parseDateString`, `formatTime`.
- `apps/backend/src/modules/habits/habits.service.ts` — `findDue` now calls `parseDateString` instead of its own inline parse-and-validate block.
- `apps/backend/src/modules/workout-sessions/workout-session-name.util.ts` — new; `workoutNameFor(day)`.
- `apps/backend/src/modules/workout-sessions/dto/workout-session-summary-response.dto.ts` — new; the Ledger row shape.
- `apps/backend/src/modules/workout-sessions/dto/list-workout-sessions-query.dto.ts` — new; `search`/`from`/`to`/`page`/`limit`.
- `apps/backend/src/modules/workout-sessions/workout-sessions.repository.ts` — added `findManyCompleted(from?, to?)`.
- `apps/backend/src/modules/workout-sessions/workout-sessions.service.ts` — added `findMany(query)`.
- `apps/backend/src/modules/workout-sessions/workout-sessions.controller.ts` — added `GET /workout-sessions`.
- `apps/backend/test/workout-sessions.e2e-spec.ts` — 7 new tests, plus date-arithmetic test helpers (`dateNDaysAgo`, `weekdayNameNDaysAgo`).
- `apps/ios/Thryve/Models/WorkoutSession.swift` — added `WorkoutSessionSummary`.
- `apps/ios/Thryve/Core/Networking/Endpoint.swift` — added `.workoutSessions(search:from:to:page:limit:)`.
- `apps/ios/Thryve/Data/Repositories/WorkoutSessionRepository.swift` — added `fetchLedger`.
- `apps/ios/Thryve/Features/Progress/WorkoutLedgerDateRange.swift` — new; the date-range filter's presets.
- `apps/ios/Thryve/Features/Progress/WorkoutLedgerViewModel.swift` — new.
- `apps/ios/Thryve/Features/Progress/WorkoutLedgerView.swift` — new; also `WorkoutLedgerRow`.
- `apps/ios/Thryve/Features/Progress/ProgressTabView.swift` — new `workoutSessionRepository` init param, "Workout Diary" row, `.workoutLedger` route case.
- `apps/ios/Thryve/Core/Navigation/AppRootNavigation.swift` — threads `workoutSessionRepository` to `ProgressTabView`.
- `apps/ios/ThryveTests/WorkoutLedgerViewModelTests.swift` — new; 8 tests.
- `apps/ios/ThryveTests/TodayExerciseListViewModelTests.swift`, `WorkoutViewModelTests.swift` — their `FakeWorkoutSessionRepository`s gained a stub `fetchLedger` to keep conforming to the updated protocol.

## Changelog

- Backend: `GET /workout-sessions` (search, date-range, pagination, excludes today), TDD'd red→green (137/137 e2e, up from 130/130; 10/10 unit unchanged)
- Refactor: `parseDateString` extracted from `HabitsService.findDue` into the shared `date.util.ts` (no behavior change, confirmed via full suite)
- iOS: Workout Ledger screen (search, date-range filter, row list, most-recent emphasis, explicit-button pagination) reached from a new "Workout Diary" row on the Progress tab; 8 new unit tests, 130/130 total, run on a physical device

## Tests

- Backend: `137/137` e2e passing (`nx run backend:test-e2e`) + `10/10` unit passing. New coverage: excludes today's session, excludes a never-completed session (no `completedAt`), most-recent-first sort, search-by-derived-name, inclusive date-range filter, pagination meta, and a 400 for an invalid `from` date.
- Hit one real regression mid-refactor (not a flake): collapsing `findDue`'s inline date-parsing into a single `parseDateString(dateStr)` call accidentally dropped the `date` variable still needed a few lines later for the streak calculation — caught immediately by the same full e2e run (`Cannot find name 'date'`), fixed by keeping `const date = parseDateString(dateStr)` bound.
- iOS: `130/130` passing, **run on a physical device** (`xcodebuild test`), not just compile-checked — 8 new `WorkoutLedgerViewModelTests` (loads on appear, defaults to Last 30 Days, search/range reload with the right params, empty search sent as `nil`, load-more appends rather than replaces, load-more is a no-op with no further pages, failure surfaces an error message without crashing). Hit one real device-connectivity snag mid-session (unrelated to the code): the device went from locked → fully "Offline" between attempts, requiring both an unlock and a reconnect before the run would launch at all.

## Follow-ups

- Row-level ⋮ menu is explicitly out of scope for this story (reserved, non-interactive placeholder icon) — same as the story file states.
- Story 07-02 (View a Past Workout Session Detail) depends on this one and is the natural next step — tapping a Ledger row currently pushes a placeholder `Text` view, to be replaced by the real screen.
- The derived-workout-name approach here is a real design decision worth surfacing alongside 06-01's still-open sign-off request — if the user eventually wants a real per-workout name/category concept, both this story's and 06-01's placeholder logic would need to be revisited together, not separately.
- **Not yet checked off in `docs/plan/todo.md`** — both layers are implemented and tested (including a real on-device run), but this project's convention only checks a story off once the user has live-verified its Acceptance Criteria on the running app, which hasn't happened yet for this one. Needs a completed workout session in the Ledger to actually look at — the checklist should walk through completing one via Story 06-05's flow, then opening the Progress tab's new "Workout Diary" row.
- **Decided 2026-09-29 (user):** the derived workout names (from the session's weekday, e.g. "Monday Workout") and the constant STRENGTH tag are fine — no change. Story still to be live-verified.
