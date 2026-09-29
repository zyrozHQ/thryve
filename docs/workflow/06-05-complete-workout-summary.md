# 06-05 — Complete a Workout & View Completion Summary

## What was done

COMPLETE WORKOUT (disabled until every exercise is DONE, immediately re-disabled by un-marking one), the Completion Summary screen, and logging the day's session — closing out Epic 06's backend (Story 06-04, blocked on missing Cloudflare R2 credentials, is the one remaining gap; see its own workflow log).

**No separate Ledger collection.** Per `docs/spec/spec.md#06` Flow D.1, completing (or re-completing) a day always writes to "that day's single Ledger/Session Detail entry — never a duplicate." Since Story 06-02 already introduced a per-**calendar-date** `WorkoutSession` document for tracking done-state, a "completed session" and a "Ledger entry" for that date are the same record — completing just sets `completedAt` on the existing document. This avoids inventing a second collection that would just duplicate the date key and done-state Epic 07 will need to read anyway.

**The gate is re-checked server-side on every request, never trusted from the client.** `POST /workout-sessions/today/complete` independently fetches today's Planner entries and today's `doneExerciseIds` fresh and compares them itself — Criterion 2's "un-marking after being fully DONE immediately re-disables" completion isn't a client-side-only guess; even a stale client would get a real `409` from the server. `completedAt` itself is never cleared by un-marking, though — it's a historical fact ("this day was completed at time X"), separate from whether a *new* completion is currently allowed.

**No `completedAt` in the iOS-facing response, on purpose.** This app has never sent a raw `Date` field through the API before, and iOS's `APIClient` uses a plain, unconfigured `JSONDecoder` (no ISO8601 date-decoding strategy set) — introducing one now, for a value nothing in the Completion Summary spec actually needs to display, would be adding a real decoding-mismatch risk for zero product value. `CompletionSummaryResponseDto` only exposes `exerciseCount` and `selfieUrl`.

**Selfie support modeled, not built.** `WorkoutSession.selfieUrl` (schema) and `CompletionSummaryResponseDto.selfieUrl`/`WorkoutCompletionSummary.selfieUrl` (iOS) both exist now as plain nullable fields, always `null` until Story 06-04 unblocks — proactively avoiding the kind of retrofit Story 05-01's Planner `_id` needed, since this addition is trivially forward-compatible (not fabricated functionality, just an honest "not populated yet" field) unlike actually attempting the R2 upload itself.

**"Navigates to the Workout Ledger" — deviated from, deliberately.** The spec (`docs/spec/idea.md`) says Completion Summary's Done action "navigates to the Workout Ledger / History (not back to the Dashboard)." That screen doesn't exist yet — Epic 07 is out of this story's scope entirely. Rather than fabricate a fake Ledger screen or silently substitute a return-to-Dashboard (the one destination spec explicitly rules out), `CompletionSummaryView`'s Done button pops back to Today's Exercise List — neither instruction followed, both avoided, flagged here for whoever builds Epic 07 to wire the real navigation then.

## Affected files

- `apps/backend/src/modules/workout-sessions/schemas/workout-session.schema.ts` — added `completedAt: Date | null`, `selfieUrl: string | null`.
- `apps/backend/src/modules/workout-sessions/workout-sessions.repository.ts` — `findDoneExerciseIds` replaced with `findByDate` (returns the whole document); added `markCompleted`.
- `apps/backend/src/modules/workout-sessions/dto/completion-summary-response.dto.ts` — new; `{ exerciseCount, selfieUrl }`, no `completedAt` (see "What was done").
- `apps/backend/src/modules/workout-sessions/workout-sessions.service.ts` — `getToday` updated for the repository change; added `completeToday` (409 if not all done, 400 if nothing planned).
- `apps/backend/src/modules/workout-sessions/workout-sessions.controller.ts` — `POST today/complete`, `@HttpCode(201)`.
- `apps/backend/test/workout-sessions.e2e-spec.ts` — new `describe('POST .../today/complete')` block, 5 tests.
- `apps/ios/Thryve/Models/WorkoutSession.swift` — new `WorkoutCompletionSummary` (`Hashable`, for `navigationDestination(item:)`).
- `apps/ios/Thryve/Core/Networking/Endpoint.swift` — added `.completeTodayWorkoutSession`.
- `apps/ios/Thryve/Data/Repositories/WorkoutSessionRepository.swift` — added `completeToday`.
- `apps/ios/Thryve/Features/Workout/TodayExerciseListViewModel.swift` — added `canComplete`, `completeWorkout()`, `completionSummary`, `clearCompletionSummary()`.
- `apps/ios/Thryve/Features/Workout/TodayExerciseListView.swift` — floating COMPLETE WORKOUT button (bottom-pinned `ZStack` overlay), second `navigationDestination(item:)` for the summary.
- `apps/ios/Thryve/Features/Workout/CompletionSummaryView.swift` — new; Exercise Count + conditional selfie section, Done pops back (see "What was done" on the Ledger-navigation deviation).
- `apps/ios/ThryveTests/WorkoutViewModelTests.swift` / `TodayExerciseListViewModelTests.swift` — `FakeWorkoutSessionRepository` conformances updated for `completeToday`; 8 new tests in the latter (gate Criteria 1/2, completion success/no-op/failure, summary clearing).

## Changelog

- Backend: `POST /workout-sessions/today/complete`, TDD'd red→green against 5 new e2e tests (118 → 123 total); `WorkoutSession` extended with `completedAt`/`selfieUrl`
- iOS: COMPLETE WORKOUT gate + Completion Summary screen; 8 new unit tests
- **Two flagged deviations, both explained above, neither silent:** Completion Summary's Done destination (Ledger doesn't exist — pops back to the list instead), and `completedAt` deliberately excluded from the iOS-facing response (untested date-decoding path for no display need)

## Tests

- Backend: `123/123` e2e passing (`nx run backend:test-e2e`, full suite — up from 118/118 at Story 06-02, 5 new) + `10/10` unit passing (unchanged). This story's backend genuinely went red→green in one clean pass, unlike 05-03/06-02's schema-retrofit-first pattern.
- iOS: 8 new `TodayExerciseListViewModelTests`; **compile-checked only** (`xcodebuild build-for-testing -destination 'generic/platform=iOS Simulator'` → `** TEST BUILD SUCCEEDED **` after fixing a real compile error — `WorkoutCompletionSummary` needed `Hashable`, not just `Equatable`, for `navigationDestination(item:)`) — **not run, no live on-device verification of any of the 5 Acceptance Criteria** — see Follow-ups

## Follow-ups

- **Same as every story today: no live iOS verification, not checked off anywhere.**
- **The Ledger-navigation deviation needs a real decision, not just engineering awareness** — flag this alongside Story 06-01's category/name gap when reviewing tonight. Once Epic 07 builds the real Ledger screen, `CompletionSummaryView`'s Done action should be revisited to actually navigate there.
- Story 06-04 (selfie capture) remains blocked on Cloudflare R2 credentials — this story's `selfieUrl` plumbing is ready and waiting on both sides once that unblocks; no further schema changes anticipated.
- Next live session: run `pnpm run ios:run`, mark every exercise done in Today's Exercise List, confirm COMPLETE WORKOUT enables, tap it, confirm the Completion Summary shows the right count and Done returns to the list; then un-mark one exercise and confirm the button re-disables; then re-mark and re-complete and confirm (via `nx run backend:test-e2e` or a direct DB peek) there's still only one `workout_sessions` document for today. Then the real on-device `xcodebuild test` for the full suite.
- Once live-verified (05-01 through 06-05, all still open, 06-04 excepted since it's blocked not just unverified): check each story's box, advance `docs/plan/todo.md`'s Execution Status, update `README.md`'s Progress section. Epic 06 can't be marked fully complete until 06-04 unblocks and ships.
- **Decided 2026-09-29 (user):** Done keeps returning to Today's Exercise List rather than navigating to the Workout Ledger — no change. The user will confirm the next day that the completed session appears in the Ledger (which lists sessions up to yesterday).
- **Checked off 2026-09-29** — live-verified by the user on a physical iPhone via `docs/plan/verification-checklist.md` (completes Epic 06 with 06-04).
