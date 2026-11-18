# 17-02 — Plan a Date's Workout on the iPhone

> **Status:** done — live-verified 2026-11-18 by the owner on the iPhone (local backend, dev database).

## What was done
**Backend: single-entry edits on a date**
- New endpoints:
  - `POST /planner/dates/:date/exercises`: add an exercise (3 × 10 placeholder, duplicates give 409).
  - `PATCH` and `DELETE /planner/dates/:date/exercises/:entryId`: edit or remove one entry.
  - `POST …/:entryId/swap`: replace the exercise in place, keeping sets, reps, weight and position. DONE state is stored per exercise, so the new one starts not done.
  - `POST /planner/dates/:date/move` (`{ to }`): move a date's one-time plan to another date, replacing any there. The source goes back to its weekly plan.
- **Copy-on-first-write:** the first change to a date without a one-time plan copies its weekday plan, **keeping the entry ids**, so ids the phone already holds stay valid. A rejected request creates nothing.

**iOS**
- **Date editor** (`DatePlannerView`/`DatePlannerViewModel`): the Planner's cards for one date, with:
  - add (Library), inline edit, DELETE with confirmation, and a new **SWAP** button (the Library CTA reads "SWAP IN")
  - a "ONE-TIME PLAN" / "WEEKLY PLAN" label
  - ⋯ → Move to… (date picker) and Reset to weekly plan
- **Dashboard:** a **PLAN** button on the workout card for today or any future day (rest days included), and a ONE-TIME PLAN badge.
- **Today's list:** the badge, plus **EDIT TODAY'S PLAN**, which opens the date editor for today. The list reloads on return.
- `PlannerAddTarget` now carries a display label (`planLabel`) and `isSwapping`, so the Library CTA works for weekdays ("FRIDAY'S PLAN") and dates ("MON 23 NOV'S PLAN").
- `TodayWorkoutSession.isOneTime` is optional (an older backend still decodes); read it through `isOneTimePlan`.

**Decision during the build:** Epic 15's today-only add/delete/edit/swap happen in the date editor (EDIT TODAY'S PLAN), not as extra controls on each Today's-list card. One editor instead of two. Recorded in the spec and story; Epic 15 is marked as delivered through this story.

## Affected files
- Backend: `planner.service.ts` (`addDatedExercise`, `updateDatedExercise`, `removeDatedExercise`, `swapDatedExercise`, `moveDatedPlan`, copy-on-first-write), `dated-plans.repository.ts`, `planner-dates.controller.ts`, `dto/set-dated-plan.dto.ts`; `test/planner-dates.e2e-spec.ts` (+10 tests).
- iOS new: `Data/Repositories/DatedPlanRepository.swift`, `Features/Planner/DatePlannerView.swift`, `DatePlannerViewModel.swift`, `Components/OneTimePlanBadge.swift`, `ThryveTests/DatePlannerViewModelTests.swift` (13 tests).
- iOS changed: `Models/Planner.swift`, `Models/WorkoutSession.swift`, `Core/Networking/Endpoint.swift`, `Components/PlannerExerciseCard.swift` (optional `onSwap`), `Features/Library/ExerciseDetailContext.swift`, `ExerciseDetailViewModel.swift`, `Features/Planner/PlannerViewModel.swift`, `Features/Workout/WorkoutView.swift`, `TodayExerciseListView.swift`, `TodayExerciseListViewModel.swift`, `App/AppEnvironment.swift`, `App/AppRootView.swift`, `Core/Navigation/AppRootNavigation.swift`, `ThryveTests/ExerciseDetailViewModelTests.swift`.
- Docs: `docs/spec/spec.md` §17-02, story file, `epic-15-flexible-todays-workout.md` note.

## Changelog
- Backend tests first: red (10 failing), then green.
- iOS tests first (the missing types are the red state), then the implementation. The first device test run failed because the developer certificate wasn't trusted; it passed after the owner trusted it.
- The Library is pushed with `navigationDestination(isPresented:)` under value-based pushes. That works, as it does for Today's list's `item:` destinations, and was confirmed live.

## Tests
- Backend e2e 354/354; iOS 255/255 on the iPhone.

## Follow-ups
- Move to… has no separate confirmation when the target already has a plan; the sheet says it will be replaced.
