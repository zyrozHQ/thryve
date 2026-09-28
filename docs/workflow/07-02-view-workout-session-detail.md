# 07-02 — View a Past Workout Session Detail

## What was done

**Completes Epic 07 (Workout History)** — `GET /workout-sessions/:id` returns a fixed, read-only recap of one logged session: name (same server-derived weekday name as the Ledger row, e.g. "Monday Workout"), category, date/time, Exercise Count, and `selfieUrl` (nullable) — the one field the Ledger row's own `WorkoutSessionSummaryResponseDto` deliberately omits. Kept `WorkoutSessionDetailResponseDto` as its own DTO rather than extending the summary one, even though every other field is identical, since the two endpoints are genuinely different contracts (the list never needs the selfie).

**"Completed" is the only gate — not "not today."** `WorkoutSessionsRepository.findCompletedById` requires `completedAt !== null` (a session document can exist without ever being completed — e.g. a selfie taken mid-workout before finishing — and that's not yet a logged historical entry, so it 404s the same as an unknown id) but does **not** additionally exclude today's date the way Story 07-01's Ledger list does. That exclusion in 07-01 is specifically about not duplicating what's already on the Dashboard in the *list* view; nothing in this story's Acceptance Criteria asks Session Detail itself to refuse a same-day session that's genuinely already been completed, so no such restriction was added here — the literal Criteria ("shows the selfie if one was taken, Exercise Count always," "no edit/delete control") were implemented as written, not extended with an invented rule.

Malformed/unknown ids both resolve to the same 404 (`Types.ObjectId.isValid` checked up front, same pattern as `ExercisesRepository.findById`) — never a raw Mongoose `CastError`.

**Route ordering**: `@Get(':id')` was declared last in the controller, after every literal `today/...` segment, so it can never shadow one of those — same discipline already documented on this controller's other routes.

**iOS** — `WorkoutSessionDetailView`/`WorkoutSessionDetailViewModel`, reached by tapping a Ledger row (replacing 07-01's placeholder `Text` destination). Deliberately mirrors `CompletionSummaryView`'s exact selfie/Exercise-Count layout (same screen family, same "omit the selfie section entirely — not blanked or placeholder'd — when none was taken" rule, same `AsyncImage` pattern) rather than inventing a new visual language for what's conceptually the same kind of recap. No Done/dismiss CTA beyond the shared back chevron — unlike Completion Summary, nothing here is an action to complete, satisfying Criterion 3 (no edit/delete control anywhere) by simply never adding one, not by disabling something.

The `NavigationLink(value:)` + `navigationDestination(for:)` chain stays consistent all the way from `ProgressTabView`'s root down through `WorkoutLedgerView` to this new destination — the same discipline this session's earlier navigation-bug fix established (mixing classic and value-based styles at different nesting depths silently breaks deeper pushes).

## Affected files

- `apps/backend/src/modules/workout-sessions/dto/workout-session-detail-response.dto.ts` — new.
- `apps/backend/src/modules/workout-sessions/workout-sessions.repository.ts` — added `findCompletedById`.
- `apps/backend/src/modules/workout-sessions/workout-sessions.service.ts` — added `findSessionDetail`.
- `apps/backend/src/modules/workout-sessions/workout-sessions.controller.ts` — added `GET /workout-sessions/:id`.
- `apps/backend/test/workout-sessions.e2e-spec.ts` — 5 new tests; `seedCompletedSession` hoisted to the outer scope (shared with 07-01's block) and now returns the inserted id / accepts an optional `selfieUrl`.
- `apps/ios/Thryve/Models/WorkoutSession.swift` — added `WorkoutSessionDetail`.
- `apps/ios/Thryve/Core/Networking/Endpoint.swift` — added `.workoutSession(id:)`.
- `apps/ios/Thryve/Data/Repositories/WorkoutSessionRepository.swift` — added `fetchSessionDetail`.
- `apps/ios/Thryve/Features/Progress/WorkoutSessionDetailViewModel.swift` — new.
- `apps/ios/Thryve/Features/Progress/WorkoutSessionDetailView.swift` — new.
- `apps/ios/Thryve/Features/Progress/WorkoutLedgerView.swift` — real destination wired in place of the placeholder.
- `apps/ios/ThryveTests/WorkoutSessionDetailViewModelTests.swift` — new; 2 tests.
- `apps/ios/ThryveTests/TodayExerciseListViewModelTests.swift`, `WorkoutViewModelTests.swift`, `WorkoutLedgerViewModelTests.swift` — their `FakeWorkoutSessionRepository`s gained a stub `fetchSessionDetail` to keep conforming to the updated protocol.

## Changelog

- Backend: `GET /workout-sessions/:id`, TDD'd red→green (142/142 e2e, up from 137/137; 10/10 unit unchanged)
- iOS: Session Detail screen wired as the Ledger's real navigation destination; 132/132 total (2 new), run on a physical device

## Tests

- Backend: `142/142` e2e passing (`nx run backend:test-e2e`) + `10/10` unit passing. New coverage: Exercise Count + null selfieUrl when none taken, real selfieUrl when one was taken, 404 for an unknown id, 404 for a malformed id, 404 for a session that exists but was never completed.
- iOS: `132/132` passing, **run on a physical device** (`xcodebuild test`) — 2 new `WorkoutSessionDetailViewModelTests` (loads the detail for the given id, surfaces an error message on failure without crashing).

## Follow-ups

- **Epic 07 (Workout History) is now functionally complete** — both stories implemented and tested end-to-end.
- **Not yet checked off in `docs/plan/todo.md`** — needs the user's own live walkthrough: complete a workout (Story 06-05's flow), open the Progress tab's "Workout Diary" row, tap the resulting Ledger entry, confirm the recap shows correctly (and that no selfie section appears, since Story 06-04's R2 upload is still parked on invalid credentials).
- Row-level ⋮ menu on the Ledger remains reserved/non-interactive, unaffected by this story.
- Once 06-04's R2 credentials are fixed and the selfie capture flow is built, this screen's `AsyncImage` path will finally get real data to render against — nothing here needs to change for that; it was written to handle a present `selfieUrl` from the start.
