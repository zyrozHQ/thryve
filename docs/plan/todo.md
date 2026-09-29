# Todo — Execution Order & Progress

The single authoritative tracker for Thryve Habbit's implementation — supersedes the earlier `docs/plan/build-plan.md` (see `docs/workflow/12-epics-stories-plan-restructure.md`). Every epic and story below links to its own file (`docs/plan/epics/`, `docs/plan/stories/`). A story is only checked off once its functionality is **working on the live app**, not just its tests passing.

## Execution Status

- **Current:** Epic 05 ([05-01](stories/story-05-01-view-select-planner-day.md)–[05-04](stories/story-05-04-delete-planner-exercise.md)) was live-verified by the user and checked off 2026-09-29, as was Epic 06 (06-01–06-05; 06-05's Done stays on Today's Exercise List by user decision). [06-01](stories/story-06-01-dashboard-workout-card-todays-list.md), [06-02](stories/story-06-02-mark-exercise-done.md), [06-03](stories/story-06-03-view-exercise-detail-from-todays-list.md), and [06-05](stories/story-06-05-complete-workout-summary.md) are implemented and tested (backend: 130/130 e2e + 10/10 unit; iOS: 122/122, run on a physical device), committed and pushed — still not checked off pending the user's own live walkthrough of `docs/plan/verification-checklist.md`. [Story 06-04](stories/story-06-04-capture-workout-selfie.md) completed and live-verified 2026-09-29 (R2 unblocked, private bucket with signed read URLs, iOS capture flow). **Epic 07 (Workout History) is functionally complete** — [Story 07-01](stories/story-07-01-browse-workout-ledger.md) (Ledger list, 137/137 e2e + 130/130 iOS) and [Story 07-02](stories/story-07-02-view-workout-session-detail.md) (Session Detail, 142/142 e2e + 132/132 iOS) are both implemented and tested end-to-end, run on a physical device; neither is checked off yet pending the user's own live walkthrough. **Epic 08 (Dashboard Health & Progress Widgets) is also functionally complete** — [Story 08-01](stories/story-08-01-health-stat-cards-progress-rings.md) (Health stat cards/rings, iOS-only, 138/138) and [Story 08-02](stories/story-08-02-weekly-calendar-strip.md) (Weekly Calendar Strip, 146/146 e2e + 142/142 iOS) are both implemented and tested end-to-end, run on a physical device; neither checked off pending live walkthrough. **08-02's log flags a real mockup gap needing product sign-off** (no designed icon for a scheduled-but-not-yet-done day) alongside 06-01's and 07-01's still-open questions. **06-01's log flags a real spec gap needing explicit product sign-off** (Dashboard workout card's category/name have no backing data) and **06-05's log flags a deviation** (Completion Summary's Done button can't navigate to a Ledger screen that doesn't exist yet) — still open. [Story 09-01](stories/story-09-01-view-edit-profile.md) completed 2026-09-29 (avatar live-verified once R2 was unblocked) — Epic 09 complete.
- **Completed:** 13 spec/planning steps (`docs/workflow/00`–`12`) + [Story 00-01 — Nx/pnpm Monorepo Workspace Initialized](stories/story-00-01-nx-pnpm-workspace.md) ([log](../workflow/00-01-nx-pnpm-workspace.md)) + [Story 00-02 — Backend Application Scaffold & Health Check](stories/story-00-02-backend-scaffold-health-check.md) ([log](../workflow/00-02-backend-scaffold-health-check.md)) + [Story 00-03 — Shared Types Package & API Response Conventions](stories/story-00-03-shared-types-api-conventions.md) ([log](../workflow/00-03-shared-types-api-conventions.md)) + [Story 00-04 — iOS App Shell & 4-Tab Navigation](stories/story-00-04-ios-app-shell-navigation.md) ([log](../workflow/00-04-ios-app-shell-navigation.md)) + [Story 01-01 — Splash Screen](stories/story-01-01-splash-screen.md) ([log](../workflow/01-01-splash-screen.md)) + [Story 01-02 — Physical Baseline & Weight Goals](stories/story-01-02-physical-baseline-weight-goals.md) ([log](../workflow/01-02-physical-baseline-weight-goals.md)) + [Story 01-03 — Health Sync Onboarding Step](stories/story-01-03-health-sync-onboarding-step.md) ([log](../workflow/01-03-health-sync-onboarding-step.md)) + [Story 02-01 — Exercise Dataset Seeded into MongoDB](stories/story-02-01-exercise-dataset-seeded.md) ([log](../workflow/02-01-exercise-dataset-seeded.md)) + [Story 02-02 — Browse & Filter Exercise Library](stories/story-02-02-browse-filter-exercise-library.md) ([log](../workflow/02-02-browse-filter-exercise-library.md)) + [Story 02-03 — View Exercise Detail](stories/story-02-03-view-exercise-detail.md) ([log](../workflow/02-03-view-exercise-detail.md)) + [Story 03-01 — Create a New Habit](stories/story-03-01-create-habit.md) ([log](../workflow/03-01-create-habit.md)) + [Story 03-02 — Edit an Existing Habit](stories/story-03-02-edit-habit.md) ([log](../workflow/03-02-edit-habit.md)) + [Story 03-03 — Delete a Habit](stories/story-03-03-delete-habit.md) ([log](../workflow/03-03-delete-habit.md)) + [Story 03-04 — View Habits List](stories/story-03-04-view-habits-list.md) (completed via pull-forward, closed out alongside 03-03's log) + [Story 04-01 — View Today's Due Habits on Dashboard](stories/story-04-01-view-todays-due-habits.md) ([log](../workflow/04-01-view-todays-due-habits.md)) + [Story 04-02 — Check Off / Un-check a Habit for Today](stories/story-04-02-check-off-habit.md) ([log](../workflow/04-02-check-off-habit.md)) + [Story 04-03 — End-of-Day Missed Habit Sweep & Streak Calculation](stories/story-04-03-end-of-day-missed-sweep-streaks.md) ([log](../workflow/04-03-end-of-day-missed-sweep-streaks.md)) + Stories [05-01](stories/story-05-01-view-select-planner-day.md)–[05-04](stories/story-05-04-delete-planner-exercise.md) (Epic 05, live-verified 2026-09-29 via `verification-checklist.md`) + Stories [06-01](stories/story-06-01-dashboard-workout-card-todays-list.md), [06-02](stories/story-06-02-mark-exercise-done.md), [06-03](stories/story-06-03-view-exercise-detail-from-todays-list.md), [06-05](stories/story-06-05-complete-workout-summary.md) (live-verified 2026-09-29) + [Story 06-04 — Capture a Workout Selfie](stories/story-06-04-capture-workout-selfie.md) ([log](../workflow/06-04-capture-workout-selfie.md)) — Epic 06 complete + [Story 08-01 — Apple Health Stat Cards](stories/story-08-01-health-stat-cards-progress-rings.md) (cards live-verified 2026-09-29; rings removed, redesign deferred) + [Story 08-02 — Weekly Calendar Strip](stories/story-08-02-weekly-calendar-strip.md) (live-verified 2026-09-29; outlined-dot icon approved) + [Story 08-03 — Tap a Calendar Day to View Its Workout](stories/story-08-03-calendar-day-workout-view.md) ([log](../workflow/08-03-calendar-day-workout-view.md)) + [Story 11-01 — Log Today's Weight](stories/story-11-01-log-todays-weight.md) ([log](../workflow/11-01-log-todays-weight.md)) + [Story 11-02 — Dashboard Weight Trend Chart](stories/story-11-02-dashboard-weight-trend-chart.md) ([log](../workflow/11-02-dashboard-weight-trend-chart.md)) — Epic 11 complete + [Story 09-01 — View & Edit Profile](stories/story-09-01-view-edit-profile.md) ([log](../workflow/09-01-view-edit-profile.md)) + [Story 09-02 — Toggle Apple Health Data & Sync](stories/story-09-02-toggle-health-sync.md) ([log](../workflow/09-02-toggle-health-sync.md)) + [Story 09-03 — Notifications Settings Entry Point](stories/story-09-03-notifications-settings-entry.md) ([log](../workflow/09-03-notifications-settings-entry.md)) + [Story 10-01 — Habit Reminder Notifications (Local)](stories/story-10-01-habit-reminder-notifications.md) ([log](../workflow/10-01-habit-reminder-notifications.md)) — see `docs/workflow/README.md` for the full log index
- **Next:** Verify 07-01 and 07-02 (Epic 07, the last open epic — need a past completed workout; today's appears in the Ledger from tomorrow, which also confirms the 06-05 Done decision). (The Dashboard progress-area redesign is post-MVP — see Deferred below.)

## Progress

**Epics: 11 / 12 complete** · **Stories: 35 / 37 complete**

| Epic | Stories complete |
|---|---|
| [00 — Foundation & Tooling](epics/epic-00-foundation-tooling.md) | 4 / 4 ✅ |
| [01 — Onboarding](epics/epic-01-onboarding.md) | 3 / 3 ✅ |
| [02 — Exercise Library Foundation](epics/epic-02-exercise-library-foundation.md) | 3 / 3 ✅ |
| [03 — Habit Management](epics/epic-03-habit-management.md) | 4 / 4 ✅ |
| [04 — Daily Habit Tracking](epics/epic-04-daily-habit-tracking.md) | 3 / 3 ✅ |
| [05 — Weekly Exercise Planning](epics/epic-05-weekly-exercise-planning.md) | 4 / 4 ✅ |
| [06 — Workout Execution](epics/epic-06-workout-execution.md) | 5 / 5 ✅ |
| [07 — Workout History](epics/epic-07-workout-history.md) | 0 / 2 |
| [08 — Dashboard Health & Progress Widgets](epics/epic-08-dashboard-health-progress-widgets.md) | 3 / 3 ✅ |
| [09 — Settings & Profile](epics/epic-09-settings-profile.md) | 3 / 3 ✅ |
| [10 — Habit Reminder Notifications](epics/epic-10-push-notifications.md) | 1 / 1 ✅ |
| [11 — Weight Tracking](epics/epic-11-weight-tracking.md) | 2 / 2 ✅ |

## Execution Order

Backend-first within each epic where a story has both backend and iOS tasks (per `AGENTS.md`'s TDD cycle — tests first, red, implement, green). iOS-only build focus for now; Android is out of scope (see `docs/spec/spec.md#06--workout-tab-dashboard--todays-list-refinements`).

### Epic 00 — Foundation & Tooling
- [x] [00-01 — Nx/pnpm Monorepo Workspace Initialized](stories/story-00-01-nx-pnpm-workspace.md)
- [x] [00-02 — Backend Application Scaffold & Health Check](stories/story-00-02-backend-scaffold-health-check.md)
- [x] [00-03 — Shared Types Package & API Response Conventions](stories/story-00-03-shared-types-api-conventions.md)
- [x] [00-04 — iOS App Shell & 4-Tab Navigation](stories/story-00-04-ios-app-shell-navigation.md)

### Epic 01 — Onboarding
- [x] [01-01 — Splash Screen](stories/story-01-01-splash-screen.md)
- [x] [01-02 — Physical Baseline & Weight Goals](stories/story-01-02-physical-baseline-weight-goals.md)
- [x] [01-03 — Health Sync Onboarding Step](stories/story-01-03-health-sync-onboarding-step.md)

### Epic 02 — Exercise Library Foundation
- [x] [02-01 — Exercise Dataset Seeded into MongoDB](stories/story-02-01-exercise-dataset-seeded.md)
- [x] [02-02 — Browse & Filter Exercise Library](stories/story-02-02-browse-filter-exercise-library.md)
- [x] [02-03 — View Exercise Detail](stories/story-02-03-view-exercise-detail.md)

### Epic 03 — Habit Management
- [x] [03-01 — Create a New Habit](stories/story-03-01-create-habit.md)
- [x] [03-02 — Edit an Existing Habit](stories/story-03-02-edit-habit.md)
- [x] [03-03 — Delete a Habit](stories/story-03-03-delete-habit.md)
- [x] [03-04 — View Habits List](stories/story-03-04-view-habits-list.md)

### Epic 04 — Daily Habit Tracking
- [x] [04-01 — View Today's Due Habits on Dashboard](stories/story-04-01-view-todays-due-habits.md)
- [x] [04-02 — Check Off / Un-check a Habit for Today](stories/story-04-02-check-off-habit.md)
- [x] [04-03 — End-of-Day Missed Habit Sweep & Streak Calculation](stories/story-04-03-end-of-day-missed-sweep-streaks.md)

### Epic 05 — Weekly Exercise Planning
- [x] [05-01 — View & Select a Day on the Exercise Planner](stories/story-05-01-view-select-planner-day.md)
- [x] [05-02 — Add an Exercise to a Day's Plan](stories/story-05-02-add-exercise-to-plan.md)
- [x] [05-03 — Edit Sets/Reps/Weight Inline on the Planner](stories/story-05-03-edit-planner-exercise-inline.md)
- [x] [05-04 — Delete an Exercise from a Day's Plan](stories/story-05-04-delete-planner-exercise.md)

### Epic 06 — Workout Execution
- [x] [06-01 — View Dashboard Workout Card & Open Today's Exercise List](stories/story-06-01-dashboard-workout-card-todays-list.md)
- [x] [06-02 — Mark an Exercise Done / Undone](stories/story-06-02-mark-exercise-done.md)
- [x] [06-03 — View Exercise Detail from Today's List](stories/story-06-03-view-exercise-detail-from-todays-list.md)
- [x] [06-04 — Capture a Workout Selfie](stories/story-06-04-capture-workout-selfie.md)
- [x] [06-05 — Complete a Workout & View Completion Summary](stories/story-06-05-complete-workout-summary.md)

### Epic 07 — Workout History
- [ ] [07-01 — Browse Workout Ledger / History](stories/story-07-01-browse-workout-ledger.md)
- [ ] [07-02 — View a Past Workout Session Detail](stories/story-07-02-view-workout-session-detail.md)

### Epic 08 — Dashboard Health & Progress Widgets
- [x] [08-01 — Apple Health Stat Cards & Progress Bento Rings](stories/story-08-01-health-stat-cards-progress-rings.md) — progress rings/tiles removed 2026-09-29; redesign tracked under Deferred below
- [x] [08-02 — Weekly Calendar Strip](stories/story-08-02-weekly-calendar-strip.md)
- [x] [08-03 — Tap a Calendar Day to View Its Workout](stories/story-08-03-calendar-day-workout-view.md) *(added 2026-09-29)*

### Epic 09 — Settings & Profile
- [x] [09-01 — View & Edit Profile](stories/story-09-01-view-edit-profile.md)
- [x] [09-02 — Toggle Apple Health Data & Sync](stories/story-09-02-toggle-health-sync.md)
- [x] [09-03 — Notifications Settings Entry Point](stories/story-09-03-notifications-settings-entry.md)

### Epic 10 — Habit Reminder Notifications
- [x] [10-01 — Habit Reminder Notifications (Local)](stories/story-10-01-habit-reminder-notifications.md)

### Epic 11 — Weight Tracking *(added 2026-09-29)*
- [x] [11-01 — Log Today's Weight](stories/story-11-01-log-todays-weight.md)
- [x] [11-02 — Dashboard Weight Trend Chart](stories/story-11-02-dashboard-weight-trend-chart.md) *(added 2026-09-29)*

## Deferred / Lower Priority (not in the epic sequence above)

- [ ] **Dashboard progress-area redesign — post-MVP (user decision 2026-09-29: not needed for the MVP)** — replaces Story 08-01's removed progress rings + KCAL/MINUTES tiles (taken off the Dashboard 2026-09-29, user decision: "not making any sense"). Needs a design first; candidate directions noted in `docs/workflow/08-01-health-stat-cards-progress-rings.md`. Becomes a numbered story once designed.
- [ ] **Icon/brand-name consistency pass** — cosmetic only, no functional impact; can happen any time.
- [ ] **Android client** — out of scope per the current iOS-only focus decision; revisit if/when scope changes.
