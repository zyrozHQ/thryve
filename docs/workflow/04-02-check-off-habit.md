# 04-02 — Check Off / Un-check a Habit for Today

## What was done

Built the habit-completions data model — the first "tracking entry" collection Epic 04 owns. `POST`/`DELETE /habits/:id/completions/:date` mark/un-mark a habit done for today; both reject any date other than today (Criterion 4), and marking is upsert-based so a re-mark never throws on the unique `(habitId, date)` index (idempotent-safe, per the story's own Testing Task). Un-marking deletes the row entirely rather than flipping a status flag, so "no entry of any kind exists for a due-but-never-toggled habit" (Criterion 3) is a real, checkable state.

Two real gaps surfaced once this collection actually existed, both closed here:
1. **`GET /habits/due` had no way to reflect prior completions.** Without it, reopening the app would show every habit as "not done" even after checking it off earlier — defeating the point of persisting anything. `HabitResponseDto` gained an `isDone` field, set only by `findDue` (every other endpoint leaves it genuinely absent, since "done" is meaningless without a specific date).
2. **Story 03-03's deferred cascade-delete and Story 03-02's deferred Criterion 4** both explicitly said "revisit once Epic 04's tracking collection exists" — it does now, so `HabitsService.remove()` cascade-deletes completion entries, and a new e2e test confirms editing a habit's schedule never touches its past completion history (seeded directly, since the API itself can only ever write today's date).

On iOS, the toggle on each Daily Habits row went from a static empty ring to a real optimistic toggle — tap flips it immediately, then confirms with the backend, reverting only on failure. Disabled when viewing a past day via the existing dev/QA date navigator, since the backend rejects anything but today anyway.

**Also in this pass — a Dashboard redesign, not part of this story's own scope:** the user supplied a `docs/ui/dashboard.html` reference for the Workout tab's home screen (the "Dashboard" per `docs/spec/idea.md`) and, after confirming scope, asked for the **full visual shell built now** — with real data wherever it exists and clearly-flagged static placeholders everywhere else, since most of the Dashboard's content depends on data models that don't exist until Epic 05/06/08. `WorkoutView` was rewritten around the mockup's actual layout:

- **Real:** the Apple Health cards (live current-day steps/calories), the existing dev/QA day navigator, and the Daily Habits section (this story's real due-habits + toggle, restyled to the mockup's own row treatment — a streak number, name + real schedule-line subtitle, and an icon-in-ring toggle using the habit's own icon when not done, a filled pink check when done — a different, more specific look than the Habits-list page's `HabitRowCard`).
- **Static placeholder** (each flagged in code, annotated onto the relevant future story file — 06-01, 08-01, 08-02): the greeting headline, the 7-day sparkline bars, the weekly calendar's real dates/today-highlight but neutral per-day status dots, the progress bento's fixed ring percentages/stat tiles, and the Current Workout CTA card.

The header also went through one more round: it initially ported the mockup's bell icon (matching both the mockup and `docs/spec/idea.md`'s written spec for tab-root headers), but the user asked to drop it everywhere for cross-tab consistency instead — so all four tab roots (Workout/Dashboard, Habits, Library, Progress) now share the exact same bell-less "ThryvE" wordmark header.

## Affected files

- `apps/backend/src/modules/habits/schemas/habit-completion.schema.ts` — new; `CompletionStatus` enum (`Done` only — `Missed` is Story 04-03's), unique `(habitId, date)` index.
- `apps/backend/src/modules/habits/date.util.ts` — new; `todayDateString()`, local-time-safe (same philosophy as `HabitsService.findDue`'s date parsing).
- `apps/backend/src/modules/habits/habit-completions.repository.ts` — new; `markDone` (upsert), `unmark` (plain delete), `deleteAllForHabit` (cascade), `findDoneHabitIds` (for `findDue`'s `isDone` merge).
- `apps/backend/src/modules/habits/habit-completions.service.ts` — new; validates the habit exists and the date is today before delegating to the repository.
- `apps/backend/src/modules/habits/habits.controller.ts` — `POST`/`DELETE /habits/:id/completions/:date`.
- `apps/backend/src/modules/habits/habits.service.ts` — `remove()` now cascades to completions; `findDue()` merges real `isDone` per habit.
- `apps/backend/src/modules/habits/habits.repository.ts` — `delete()`'s doc comment updated (cascade now lives in the service, not deferred).
- `apps/backend/src/modules/habits/dto/habit-response.dto.ts` — `isDone?: boolean`.
- `apps/backend/src/modules/habits/habits.module.ts` — registers the new schema/repository/service.
- `apps/backend/test/habits.e2e-spec.ts` — 16 new tests (mark/un-mark/idempotent re-mark/no-op un-mark, past-date rejection ×2, unknown/malformed id ×1, cascade-delete, `isDone` reflecting real state, `isDone` absent from non-`due` endpoints, plus the backfilled Story 03-02 Criterion 4 test).
- `package.json` / `pnpm-lock.yaml` — none new (reused `@nestjs/mapped-types@2.1.1` from Story 03-02).
- `apps/ios/Thryve/Models/Habit.swift` — `isDone: Bool?`, `withIsDone(_:)` optimistic-update helper.
- `apps/ios/Thryve/Core/Networking/Endpoint.swift` — `markHabitDone`/`unmarkHabitDone`.
- `apps/ios/Thryve/Data/Repositories/HabitRepository.swift` — same two methods.
- `apps/ios/Thryve/Features/Workout/WorkoutViewModel.swift` — `toggleHabit(_:)`, optimistic with revert-on-failure.
- `apps/ios/Thryve/Features/Workout/WorkoutView.swift` — rewritten for the Dashboard redesign (see What was done); interactive toggle wired into the new `dailyHabitRow`.
- `apps/ios/ThryveTests/HabitFormViewModelTests.swift` / `HabitsViewModelTests.swift` — `fetchDueHabits`'s test fixtures gained `isDone`; new protocol methods stubbed for conformance.
- `apps/ios/ThryveTests/WorkoutViewModelTests.swift` — 4 new tests (mark, unmark, date format, revert-on-failure).
- `docs/ui/dashboard.html` — new; the user-supplied Dashboard design reference.
- `docs/plan/stories/story-04-02-check-off-habit.md` — all Criteria/Tasks checked.
- `docs/plan/stories/story-06-01-*.md`, `story-08-01-*.md`, `story-08-02-*.md` — annotated with a note that a static placeholder UI already exists in `WorkoutView`, pending real data.

## Changelog

- Backend: habit-completions schema/repository/service/endpoints, TDD'd against 16 new e2e tests; `isDone` merged into `GET /habits/due`
- Fixed Story 03-03's deferred cascade-delete and backfilled Story 03-02's deferred Criterion 4 test, now that the collection exists
- iOS: optimistic toggle wired into `WorkoutViewModel`/`WorkoutView`, TDD'd against 4 new XCTests
- Dashboard redesign (separate from this story's own scope): full `WorkoutView` rewrite against `docs/ui/dashboard.html` — real Apple Health/Daily Habits content, static-but-flagged everything else; two follow-up rounds (bell added, then dropped again for cross-tab consistency)
- Ran the full backend suite (71/71 e2e + lint + build) and iOS suite (75/75) after each round; live-verified on a connected physical iPhone across three separate app launches (check-off, initial Dashboard redesign, bell removal)

## Tests

- Backend: `71/71` e2e passing (`nx run backend:test-e2e -- --testPathPattern=habits` → 38/38 for this module) + `nx run-many -t lint test test-e2e build -p backend` all green (some transient `MongoMemoryServer` startup timeouts this session traced to an unrelated CPU-heavy Firefox process on the dev machine, not a real regression — `--maxWorkers=1` reliably avoided it)
- iOS: `75/75` XCTests passing on a connected physical iPhone (4 new `WorkoutViewModelTests`)

## Follow-ups

- Stories 06-01 (workout card), 08-01 (health sparklines/rings), and 08-02 (calendar status dots) each now have a visual placeholder already in place in `WorkoutView` — see the notes added to their own story files for exactly what's real vs. static.
- The Daily Habits row style on the Dashboard (`dailyHabitRow` in `WorkoutView`) is intentionally different from the Habits-list page's `HabitRowCard` — worth knowing they're not meant to converge, they're different screens with different mockups.
- This session's environment saw repeated `MongoMemoryServer` startup flakiness under system-wide CPU contention (an unrelated Firefox tab pegging the CPU) — not a code issue, but worth knowing `--maxWorkers=1` is the workaround if it recurs.
