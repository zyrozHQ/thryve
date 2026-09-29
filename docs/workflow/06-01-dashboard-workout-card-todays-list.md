# 06-01 — View Dashboard Workout Card & Open Today's Exercise List

## What was done

Opens Epic 06 (Workout Execution) — wires the Dashboard's Current Workout CTA card (previously a fully static placeholder per Story 04-02's own note) to real Planner-derived data, and builds Today's Exercise List as a screen shell reached only via VIEW WORKOUTS.

**A genuine spec gap, flagged prominently rather than silently resolved:** `docs/spec/idea.md`'s Current Workout CTA card describes a category tag ("STRENGTH") and a per-day workout name ("HEAVY PUSH DAY") — but these are pure Stitch-mockup flavor text with **no backing data anywhere in this app's model**. The Planner (Epic 05) has no name/category concept for a day's plan, only an ordered list of individual exercises. This is the same category of gap the Workout Ledger's step-03 scope decision already hit once (Duration/Total Weight Moved dropped for the same reason) — so this story follows that precedent: **the category tag and per-day workout name are dropped, not fabricated.** The Dashboard card and Today's Exercise List's hero both use a fixed, honest label ("TODAY'S WORKOUT" / "REST DAY") instead. Criterion 3's "dynamic, day-aware subtitle" is still genuinely satisfied — it's built from real data (today's weekday + real exercise count), just not paired with a fictional headline. **This was a unilateral call, made because the user was unreachable when it came up (see the session's broader Follow-up on that) — it needs explicit product sign-off, not just an engineering nod, since it visibly changes what the mockup showed.**

**Backend** — new `WorkoutSessionsModule`, read-only: `GET /workout-sessions/today` resolves today's weekday (`dayOfWeekFor`, extracted from `HabitsService`'s private day-mapping array into the shared `date.util.ts` since a second module now needs the exact same logic) and asks `PlannerRepository` for that day's entry count directly — no new persisted collection, since this story has no write path at all. `PlannerModule` now exports `PlannerRepository` (previously nothing) for this cross-module use. Deliberately did **not** scaffold a persisted `WorkoutSession`-like schema ahead of Story 06-02's real need for one (unlike Story 05-01's `PlannerEntry`, which paid for its early-scaffolded fields with a later `_id` retrofit) — 06-02 will design that schema when its actual write requirements are concrete.

**iOS** — `TodayExerciseListView`/`TodayExerciseListViewModel` reuse `PlannerRepository.fetchPlanner(day:)` directly for the exercise list's contents (today's list *is* today's Planner entry, just a different screen) rather than inventing new backend surface for it — `GET /workout-sessions/today` only ever needed to answer "is today a rest day, and how many exercises," which is all the Dashboard card needs. `WorkoutViewModel` gained `todayWorkoutSession`/`openTodaysExerciseList()`, and `WorkoutView`'s CTA card now shows real data with VIEW WORKOUTS hidden entirely on a rest day (Criterion 4). `TodayExerciseRow` (new component) renders each exercise's thumbnail/name/stat line plus a **static, non-interactive** MARK AS DONE pill — the story's own iOS Task explicitly scopes this as a shell "without done-toggle logic yet" (Story 06-02), and tapping a row to open Exercise Video Demo was deliberately left for that same follow-up story rather than half-wiring a third `ExerciseDetailContext` case now.

## Affected files

- `apps/backend/src/modules/habits/date.util.ts` — added `dayOfWeekFor(date)`, extracted from `HabitsService`'s private `JS_DAY_TO_DAY_OF_WEEK` array.
- `apps/backend/src/modules/habits/habits.service.ts` — now imports and uses the shared `dayOfWeekFor` instead of its own private mapping.
- `apps/backend/src/modules/planner/planner.module.ts` — now exports `PlannerRepository`.
- `apps/backend/src/modules/workout-sessions/dto/today-workout-session-response.dto.ts` — new; deliberately no name/category fields (see doc comment).
- `apps/backend/src/modules/workout-sessions/workout-sessions.service.ts` — new; `getToday()`.
- `apps/backend/src/modules/workout-sessions/workout-sessions.controller.ts` — new; `GET /workout-sessions/today`.
- `apps/backend/src/modules/workout-sessions/workout-sessions.module.ts` — new.
- `apps/backend/src/app.module.ts` — registers `WorkoutSessionsModule`.
- `apps/backend/test/workout-sessions.e2e-spec.ts` — new; 3 tests (scheduled day, rest day via no document, rest day via an empty-but-existing document).
- `apps/ios/Thryve/Models/WorkoutSession.swift` — new; `TodayWorkoutSession`.
- `apps/ios/Thryve/Data/Repositories/WorkoutSessionRepository.swift` — new.
- `apps/ios/Thryve/Core/Networking/Endpoint.swift` — added `.todayWorkoutSession`.
- `apps/ios/Thryve/Features/Workout/WorkoutViewModel.swift` — added `workoutSessionRepository`, `todayWorkoutSession`, `isShowingTodaysExerciseList`, `loadTodayWorkoutSession()`, `openTodaysExerciseList()`.
- `apps/ios/Thryve/Features/Workout/WorkoutView.swift` — `workoutCTASection` rewritten against real data; new `plannerRepository`/`workoutSessionRepository` init params; pushes `TodayExerciseListView`.
- `apps/ios/Thryve/Features/Workout/TodayExerciseListViewModel.swift` — new.
- `apps/ios/Thryve/Features/Workout/TodayExerciseListView.swift` — new.
- `apps/ios/Thryve/Components/TodayExerciseRow.swift` — new.
- `apps/ios/Thryve/App/AppEnvironment.swift` — added `workoutSessionRepository`.
- `apps/ios/Thryve/App/AppRootView.swift` / `Core/Navigation/AppRootNavigation.swift` — thread `workoutSessionRepository` (new) and `plannerRepository` (already existed, now also needed by `WorkoutView`) down to it.
- `apps/ios/ThryveTests/WorkoutViewModelTests.swift` — `FakeWorkoutSessionRepository` added; all 16 existing `WorkoutViewModel(...)` call sites updated for the new required init param; 4 new tests.
- `apps/ios/ThryveTests/TodayExerciseListViewModelTests.swift` — new; 3 tests.

## Changelog

- Backend: `GET /workout-sessions/today`, TDD'd red→green against 3 new e2e tests (109 → 112 total); `dayOfWeekFor` extracted as a shared helper
- iOS: Dashboard Current Workout CTA card now real; new Today's Exercise List screen shell; 7 new unit tests across two view models
- **Flagged scope decision:** category tag + per-day workout name dropped from both the Dashboard card and the list's hero — no real data backs either (see "What was done")

## Tests

- Backend: `112/112` e2e passing (`nx run backend:test-e2e`, full suite — up from 109/109 at Story 05-04, 3 new) + `10/10` unit passing (unchanged). Two more transient `MongoMemoryServer`/Nx-plugin-worker flakes mid-session, both resolved by an immediate re-run — same pattern as Story 05-04's, not a real regression either time.
- iOS: 7 new unit tests (4 `WorkoutViewModelTests`, 3 `TodayExerciseListViewModelTests`); **compile-checked only** (`xcodebuild build-for-testing -destination 'generic/platform=iOS Simulator'` → `** TEST BUILD SUCCEEDED **`) — **not run, no live on-device verification of any of the 4 Acceptance Criteria** — see Follow-ups

## Follow-ups

- **The category-tag/workout-name drop needs explicit product sign-off — flag this one specifically when reviewing tonight**, separately from the routine "please live-verify this" note every story today carries. It's a visible, user-facing content change from what the mockup showed, decided unilaterally because the question came up while the user was genuinely unreachable (mid-session, phone left the building) and they'd asked for work to continue rather than wait. If a real per-day workout name/category is wanted after all, the likely path is either a new user-entered field on `PlannerDay` (a real product decision: does the user name their own workouts, or is it auto-derived from the day's exercises somehow?) — not something to guess at further without input.
- **Same as every Epic 05 story today: no live iOS verification, not checked off anywhere.** All 4 Acceptance Criteria are UI-observable (card content, VIEW WORKOUTS as sole entry, hero subtitle, rest-day states) that a compile check doesn't exercise.
- Deferred to Story 06-02 by design, not oversight: tapping an exercise row to open Exercise Video Demo (would need a third `ExerciseDetailContext` case, `.todaysList`, with the CTA suppressed per `docs/spec/idea.md`), and the MARK AS DONE pill's actual interactivity.
- Next live session: run `pnpm run ios:run`, open the Workout tab, confirm the Current Workout CTA card shows the real exercise count from whatever's planned for today (add some via the Planner if today's empty), tap VIEW WORKOUTS, confirm the list and its rest-day/hero copy. Then test an actual rest day if feasible (a day with nothing planned). Then the real on-device `xcodebuild test` for the full suite.
- Once live-verified (and the naming/category question resolved with the user): check this story's box, advance `docs/plan/todo.md`'s Execution Status, update `README.md`'s Progress section.
- **2026-09-29 — card image added (user request):** the Dashboard's Current Workout card now shows `docs/ui/dashboard.html`'s hero image (dumbbells, neon "GYM: TODAY'S WORKOUT"), static for every day, bundled as the `WorkoutCardHero` asset rather than hotlinked (the mockup's generated-image URL may not last), with the mockup's bottom fade to the background behind the title. Source is only 512×279 — swap in a higher-resolution version if one exists. Category/name remain dropped (still an open product question).
- **Checked off 2026-09-29** — live-verified by the user on a physical iPhone via `docs/plan/verification-checklist.md` (completes Epic 06 with 06-04).
- **2026-09-29 — Today's Exercise List restyled (user request):** ported to the user-supplied `docs/ui/excercise-list.html` — Bebas header with a stacked Selfie button, large cyan day title, and exercise cards with a full-width square photo, name + DONE/MARK AS DONE pill, and a SETS / REPS / TARGET (kg) grid. Behaviour unchanged (tap zones, COMPLETE WORKOUT, read-only days). New theme token `thryveOutlineVariant`. 211/211 iOS; user-confirmed on device.
