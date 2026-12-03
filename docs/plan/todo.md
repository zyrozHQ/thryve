# Todo — Execution Order & Progress

The single authoritative tracker for Thryve Habbit's implementation — supersedes the earlier `docs/plan/build-plan.md` (see `docs/workflow/12-epics-stories-plan-restructure.md`). Every epic and story below links to its own file (`docs/plan/epics/`, `docs/plan/stories/`). A story is only checked off once its functionality is **working on the live app**, not just its tests passing.

## Execution Status

- **Current:** **In production (2026-09-29).** Backend live on Render at https://thryve.zyrozhq.com (API-key auth, `APP_TIMEZONE`, catch-up habit sweep from the splash, exercise catalog seeded); release **1.0.0** (git tag `v1.0.0`): iOS shipped via Firebase App Distribution (`pnpm run ios:distribute`, team `22G49VWYYZ`) and confirmed working on the user's iPhone. Epics 00–06 and 08–11 are checked off; Epic 07 (07-01, 07-02) is built, tested and awaiting its live check. See README's Production section.
- **Completed:** 13 spec/planning steps (`docs/workflow/00`–`12`) + [Story 00-01 — Nx/pnpm Monorepo Workspace Initialized](stories/story-00-01-nx-pnpm-workspace.md) ([log](../workflow/00-01-nx-pnpm-workspace.md)) + [Story 00-02 — Backend Application Scaffold & Health Check](stories/story-00-02-backend-scaffold-health-check.md) ([log](../workflow/00-02-backend-scaffold-health-check.md)) + [Story 00-03 — Shared Types Package & API Response Conventions](stories/story-00-03-shared-types-api-conventions.md) ([log](../workflow/00-03-shared-types-api-conventions.md)) + [Story 00-04 — iOS App Shell & 4-Tab Navigation](stories/story-00-04-ios-app-shell-navigation.md) ([log](../workflow/00-04-ios-app-shell-navigation.md)) + [Story 01-01 — Splash Screen](stories/story-01-01-splash-screen.md) ([log](../workflow/01-01-splash-screen.md)) + [Story 01-02 — Physical Baseline & Weight Goals](stories/story-01-02-physical-baseline-weight-goals.md) ([log](../workflow/01-02-physical-baseline-weight-goals.md)) + [Story 01-03 — Health Sync Onboarding Step](stories/story-01-03-health-sync-onboarding-step.md) ([log](../workflow/01-03-health-sync-onboarding-step.md)) + [Story 02-01 — Exercise Dataset Seeded into MongoDB](stories/story-02-01-exercise-dataset-seeded.md) ([log](../workflow/02-01-exercise-dataset-seeded.md)) + [Story 02-02 — Browse & Filter Exercise Library](stories/story-02-02-browse-filter-exercise-library.md) ([log](../workflow/02-02-browse-filter-exercise-library.md)) + [Story 02-03 — View Exercise Detail](stories/story-02-03-view-exercise-detail.md) ([log](../workflow/02-03-view-exercise-detail.md)) + [Story 03-01 — Create a New Habit](stories/story-03-01-create-habit.md) ([log](../workflow/03-01-create-habit.md)) + [Story 03-02 — Edit an Existing Habit](stories/story-03-02-edit-habit.md) ([log](../workflow/03-02-edit-habit.md)) + [Story 03-03 — Delete a Habit](stories/story-03-03-delete-habit.md) ([log](../workflow/03-03-delete-habit.md)) + [Story 03-04 — View Habits List](stories/story-03-04-view-habits-list.md) (completed via pull-forward, closed out alongside 03-03's log) + [Story 04-01 — View Today's Due Habits on Dashboard](stories/story-04-01-view-todays-due-habits.md) ([log](../workflow/04-01-view-todays-due-habits.md)) + [Story 04-02 — Check Off / Un-check a Habit for Today](stories/story-04-02-check-off-habit.md) ([log](../workflow/04-02-check-off-habit.md)) + [Story 04-03 — End-of-Day Missed Habit Sweep & Streak Calculation](stories/story-04-03-end-of-day-missed-sweep-streaks.md) ([log](../workflow/04-03-end-of-day-missed-sweep-streaks.md)) + Stories [05-01](stories/story-05-01-view-select-planner-day.md)–[05-04](stories/story-05-04-delete-planner-exercise.md) (Epic 05, live-verified 2026-09-29 via `verification-checklist.md`) + Stories [06-01](stories/story-06-01-dashboard-workout-card-todays-list.md), [06-02](stories/story-06-02-mark-exercise-done.md), [06-03](stories/story-06-03-view-exercise-detail-from-todays-list.md), [06-05](stories/story-06-05-complete-workout-summary.md) (live-verified 2026-09-29) + [Story 06-04 — Capture a Workout Selfie](stories/story-06-04-capture-workout-selfie.md) ([log](../workflow/06-04-capture-workout-selfie.md)) — Epic 06 complete + [Story 08-01 — Apple Health Stat Cards](stories/story-08-01-health-stat-cards-progress-rings.md) (cards live-verified 2026-09-29; rings removed, redesign deferred) + [Story 08-02 — Weekly Calendar Strip](stories/story-08-02-weekly-calendar-strip.md) (live-verified 2026-09-29; outlined-dot icon approved) + [Story 08-03 — Tap a Calendar Day to View Its Workout](stories/story-08-03-calendar-day-workout-view.md) ([log](../workflow/08-03-calendar-day-workout-view.md)) + [Story 11-01 — Log Today's Weight](stories/story-11-01-log-todays-weight.md) ([log](../workflow/11-01-log-todays-weight.md)) + [Story 11-02 — Dashboard Weight Trend Chart](stories/story-11-02-dashboard-weight-trend-chart.md) ([log](../workflow/11-02-dashboard-weight-trend-chart.md)) — Epic 11 complete + [Story 09-01 — View & Edit Profile](stories/story-09-01-view-edit-profile.md) ([log](../workflow/09-01-view-edit-profile.md)) + [Story 09-02 — Toggle Apple Health Data & Sync](stories/story-09-02-toggle-health-sync.md) ([log](../workflow/09-02-toggle-health-sync.md)) + [Story 09-03 — Notifications Settings Entry Point](stories/story-09-03-notifications-settings-entry.md) ([log](../workflow/09-03-notifications-settings-entry.md)) + [Story 10-01 — Habit Reminder Notifications (Local)](stories/story-10-01-habit-reminder-notifications.md) ([log](../workflow/10-01-habit-reminder-notifications.md)) — see `docs/workflow/README.md` for the full log index + [Story 13-01 — Admin API Access & Re-seed Protection](stories/story-13-01-admin-api-access-reseed-protection.md) ([log](../workflow/13-01-admin-api-access-reseed-protection.md)) + [Story 13-02 — Admin Web App & Exercise Browser](stories/story-13-02-admin-web-app-exercise-browser.md) ([log](../workflow/13-02-admin-web-app-exercise-browser.md)) + [Story 13-03 — Edit an Exercise](stories/story-13-03-edit-exercise.md) ([log](../workflow/13-03-edit-exercise.md)) + [Story 13-04 — Add Custom & Hide/Unhide Exercises](stories/story-13-04-add-custom-hide-exercises.md) ([log](../workflow/13-04-add-custom-hide-exercises.md)) + [Story 13-05 — Plan the Week from Admin](stories/story-13-05-plan-week-from-admin.md) ([log](../workflow/13-05-plan-week-from-admin.md)) (13-02..13-05 live-verified 2026-10-18 on the Local instance)
- **Epic 16 (2026-10-20):** 16-01..16-05 live-verified locally (admin and iPhone; iOS 242/242 on device). **Current: 16-06 production switch-over** — production `exercises` backed up (`backups/exercises-2026-10-20`, 5,125 docs), `check:exercise-refs -- --catalog` `ok: true`; deploying `main`, then seeding production from this Mac (`dataset/` stays uncommitted by owner decision). See `docs/workflow/16-01`..`16-06`.
- **Epic 17 — One-time Plans (2026-11-18): complete** — 17-01..17-05 built test-first and live-verified by the owner on the iPhone and the admin against the **local** backend (dev database, dev tunnel); logs `docs/workflow/17-01`..`17-05`. Committed in `6bbe5e7` and released as **1.2.0** (tag `v1.2.0`); whether it is deployed to production isn't recorded here. Production needs the backend and a new iOS build **together** (the 1.1.0 app can't read one-time habits). Epic 15 is delivered through 17-02 (today's edits happen in the date editor). Open: intermittent backend e2e timeouts seen today (see 17-05's log). **Current after that: 16-06 production switch-over**, paused — production already shows Lyfta names/images, so verify its state first.
- **Epic 14 — Planner Enhancements (2026-11-25): complete** — 14-01 Clone a Day's Plan (`POST /planner/:day/clone-from/:sourceDay`, iPhone CLONE FROM…, admin Clone from…) built test-first and live-verified by the owner on the iPhone and the admin against the local backend; log `docs/workflow/14-01-clone-day-plan.md`. **Not committed or deployed yet**; the iPhone action needs a new iOS build. Epic 15 closed 2026-11-18 (owner's call, delivered through 17-02). 13-08 and 13-09 were committed in `c62927c` but have no workflow log and are still unchecked.
- **Epics 18–19 planned (2026-11-25)** from the owner's 11-week fat-loss plan (25 Nov 2026 – 12 Feb 2027): **Epic 18 — Diet Plan & Food Logging** (new Diet tab; plan written by the admin app and Claude; today-only logging, free text read by Apple's on-device model, macros from a backend food table seeded from INDB + USDA; no paid AI) and **Epic 19 — Plan from the Admin** (habit notes/groups, admin habits, goal with weekly checkpoints, cardio entries, coach skill). Principle: Claude and the admin plan, the iPhone tracks. **Next: 18-01**, then 18-02 → 18-04 → 18-05 → 18-03 → 18-06; pull **19-03** ahead if the 2 Dec checkpoint should show. `dataset/Anuvaad_INDB_2024.11.xlsx` is git-ignored (no stated licence); `USDA_KEY` is in `apps/backend/.env`.
- **PWA + Web Push (2026-11-26): live** — `apps/pwa` at https://thryve-pwa.vercel.app (all five tabs, no Apple Health), backend `push` module deployed to Render with VAPID keys, cron-job.org dispatch every minute, R2 CORS, production food table seeded; owner-verified on the iPhone ([log](../workflow/pwa-web-app-and-web-push.md)). Outside the epic plan. `main` = `dev` at `51a6da8` (Epics 18–19 code is now in production, their live checks still open). **19-05** built and smoke-tested on Local ([log](../workflow/19-05-coach-skill-habits-goal-cardio.md)); meal planning moved to the local `/recommend-diet` skill (dated days only, the owner picks from 3 options per meal). **Next:** the owner loads the 11-week plan's habits, goal and cardio via `/recommend-exercise` (19-05 criterion 3), then the live checks of Epics 18–19.
- **Next:** **Epic 13 — Exercise Admin** (v1.1, Jira THRYV-171): 13-01..13-05 done (set `ADMIN_API_KEY` in Render before deploying them); 13-06 (media scripts) and 13-07 (review media suggestions) are built and tested in `3b4a72b`, awaiting their live check — then Epic 13 closes. Live-check 07-01 and 07-02 once a workout completed on an earlier day appears in the Workout Diary (today's 2026-09-29 session will, from tomorrow — which also confirms 06-05's Done decision). That closes Epic 07. Then **Epic 12 — Workout Sharing** (planned 2026-09-30): 12-01 Mandatory Workout Selfie is ready to build; 12-02 Share Workout Card waits on the user's card design. **Epic 13 — Exercise Admin** (planned 2026-10-08, release v1.1, Jira THRYV-171): a local React admin web app to browse/edit/add/hide exercises, fill missing image/video URLs via a CSV report → validated suggestions → approval, and plan the week from a laptop; start with 13-01. **Epic 14 — Planner Enhancements** (planned 2026-10-08, release v1.1, Jira THRYV-205): 14-01 Clone a Day's Plan ("Clone from…" appends another day's exercises, skipping duplicates) — iPhone/backend part is independent of Epic 13. **Epic 15 — Flexible Today's Workout** (planned 2026-10-08, release v1.1, Jira THRYV-211): today-only add/delete (15-01, introduces today's own list), edit sets/reps/weight (15-02), swap (15-03). **Epic 16 — Lyfta Catalog Rebuild** (planned 2026-10-18): rebuild the catalog on Lyfta's library while keeping every existing exercise id and the current media as legacy URLs; start with 16-01 once 13-09 is done. Post-MVP: the Dashboard progress-area redesign (see Deferred).

## Progress

**Epics: 15 / 21 complete** · **Stories: 55 / 76 complete**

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
| [12 — Workout Sharing](epics/epic-12-workout-sharing.md) | 0 / 2 |
| [13 — Exercise Admin](epics/epic-13-exercise-admin.md) | 5 / 9 |
| [14 — Planner Enhancements](epics/epic-14-planner-enhancements.md) | 1 / 1 ✅ |
| [15 — Flexible Today's Workout](epics/epic-15-flexible-todays-workout.md) | 3 / 3 ✅ |
| [16 — Lyfta Catalog Rebuild](epics/epic-16-lyfta-catalog-rebuild.md) | 5 / 6 |
| [17 — One-time Plans](epics/epic-17-one-time-plans.md) | 5 / 5 ✅ |
| [18 — Diet Plan & Food Logging](epics/epic-18-diet-plan-food-logging.md) | 0 / 6 |
| [19 — Plan from the Admin: Habits, Goal & Cardio](epics/epic-19-plan-from-admin.md) | 0 / 6 |
| [20 — Skip an Exercise](epics/epic-20-skip-exercise.md) | 1 / 1 ✅ |

## Execution Order

Backend-first within each epic where a story has both backend and iOS tasks (per `AGENTS.md`'s TDD cycle — tests first, red, implement, green). iOS-only build focus for now; Android is out of scope (see `docs/spec/spec.md#06--workout-tab-dashboard--todays-list-refinements`).

### Epic 00 — Foundation & Tooling · Jira [THRYV-2](https://zyrozhq.atlassian.net/browse/THRYV-2)
- [x] [00-01 — Nx/pnpm Monorepo Workspace Initialized](stories/story-00-01-nx-pnpm-workspace.md) · [THRYV-3](https://zyrozhq.atlassian.net/browse/THRYV-3)
- [x] [00-02 — Backend Application Scaffold & Health Check](stories/story-00-02-backend-scaffold-health-check.md) · [THRYV-4](https://zyrozhq.atlassian.net/browse/THRYV-4)
- [x] [00-03 — Shared Types Package & API Response Conventions](stories/story-00-03-shared-types-api-conventions.md) · [THRYV-5](https://zyrozhq.atlassian.net/browse/THRYV-5)
- [x] [00-04 — iOS App Shell & 4-Tab Navigation](stories/story-00-04-ios-app-shell-navigation.md) · [THRYV-6](https://zyrozhq.atlassian.net/browse/THRYV-6)

### Epic 01 — Onboarding · Jira [THRYV-14](https://zyrozhq.atlassian.net/browse/THRYV-14)
- [x] [01-01 — Splash Screen](stories/story-01-01-splash-screen.md) · [THRYV-15](https://zyrozhq.atlassian.net/browse/THRYV-15)
- [x] [01-02 — Physical Baseline & Weight Goals](stories/story-01-02-physical-baseline-weight-goals.md) · [THRYV-16](https://zyrozhq.atlassian.net/browse/THRYV-16)
- [x] [01-03 — Health Sync Onboarding Step](stories/story-01-03-health-sync-onboarding-step.md) · [THRYV-17](https://zyrozhq.atlassian.net/browse/THRYV-17)

### Epic 02 — Exercise Library Foundation · Jira [THRYV-26](https://zyrozhq.atlassian.net/browse/THRYV-26)
- [x] [02-01 — Exercise Dataset Seeded into MongoDB](stories/story-02-01-exercise-dataset-seeded.md) · [THRYV-27](https://zyrozhq.atlassian.net/browse/THRYV-27)
- [x] [02-02 — Browse & Filter Exercise Library](stories/story-02-02-browse-filter-exercise-library.md) · [THRYV-28](https://zyrozhq.atlassian.net/browse/THRYV-28)
- [x] [02-03 — View Exercise Detail](stories/story-02-03-view-exercise-detail.md) · [THRYV-29](https://zyrozhq.atlassian.net/browse/THRYV-29)

### Epic 03 — Habit Management · Jira [THRYV-1](https://zyrozhq.atlassian.net/browse/THRYV-1)
- [x] [03-01 — Create a New Habit](stories/story-03-01-create-habit.md) · [THRYV-39](https://zyrozhq.atlassian.net/browse/THRYV-39)
- [x] [03-02 — Edit an Existing Habit](stories/story-03-02-edit-habit.md) · [THRYV-40](https://zyrozhq.atlassian.net/browse/THRYV-40)
- [x] [03-03 — Delete a Habit](stories/story-03-03-delete-habit.md) · [THRYV-41](https://zyrozhq.atlassian.net/browse/THRYV-41)
- [x] [03-04 — View Habits List](stories/story-03-04-view-habits-list.md) · [THRYV-42](https://zyrozhq.atlassian.net/browse/THRYV-42)

### Epic 04 — Daily Habit Tracking · Jira [THRYV-56](https://zyrozhq.atlassian.net/browse/THRYV-56)
- [x] [04-01 — View Today's Due Habits on Dashboard](stories/story-04-01-view-todays-due-habits.md) · [THRYV-57](https://zyrozhq.atlassian.net/browse/THRYV-57)
- [x] [04-02 — Check Off / Un-check a Habit for Today](stories/story-04-02-check-off-habit.md) · [THRYV-58](https://zyrozhq.atlassian.net/browse/THRYV-58)
- [x] [04-03 — End-of-Day Missed Habit Sweep & Streak Calculation](stories/story-04-03-end-of-day-missed-sweep-streaks.md) · [THRYV-59](https://zyrozhq.atlassian.net/browse/THRYV-59)

### Epic 05 — Weekly Exercise Planning · Jira [THRYV-70](https://zyrozhq.atlassian.net/browse/THRYV-70)
- [x] [05-01 — View & Select a Day on the Exercise Planner](stories/story-05-01-view-select-planner-day.md) · [THRYV-71](https://zyrozhq.atlassian.net/browse/THRYV-71)
- [x] [05-02 — Add an Exercise to a Day's Plan](stories/story-05-02-add-exercise-to-plan.md) · [THRYV-72](https://zyrozhq.atlassian.net/browse/THRYV-72)
- [x] [05-03 — Edit Sets/Reps/Weight Inline on the Planner](stories/story-05-03-edit-planner-exercise-inline.md) · [THRYV-73](https://zyrozhq.atlassian.net/browse/THRYV-73)
- [x] [05-04 — Delete an Exercise from a Day's Plan](stories/story-05-04-delete-planner-exercise.md) · [THRYV-74](https://zyrozhq.atlassian.net/browse/THRYV-74)

### Epic 06 — Workout Execution · Jira [THRYV-88](https://zyrozhq.atlassian.net/browse/THRYV-88)
- [x] [06-01 — View Dashboard Workout Card & Open Today's Exercise List](stories/story-06-01-dashboard-workout-card-todays-list.md) · [THRYV-89](https://zyrozhq.atlassian.net/browse/THRYV-89)
- [x] [06-02 — Mark an Exercise Done / Undone](stories/story-06-02-mark-exercise-done.md) · [THRYV-90](https://zyrozhq.atlassian.net/browse/THRYV-90)
- [x] [06-03 — View Exercise Detail from Today's List](stories/story-06-03-view-exercise-detail-from-todays-list.md) · [THRYV-91](https://zyrozhq.atlassian.net/browse/THRYV-91)
- [x] [06-04 — Capture a Workout Selfie](stories/story-06-04-capture-workout-selfie.md) · [THRYV-92](https://zyrozhq.atlassian.net/browse/THRYV-92)
- [x] [06-05 — Complete a Workout & View Completion Summary](stories/story-06-05-complete-workout-summary.md) · [THRYV-93](https://zyrozhq.atlassian.net/browse/THRYV-93)

### Epic 07 — Workout History · Jira [THRYV-109](https://zyrozhq.atlassian.net/browse/THRYV-109)
- [ ] [07-01 — Browse Workout Ledger / History](stories/story-07-01-browse-workout-ledger.md) · [THRYV-110](https://zyrozhq.atlassian.net/browse/THRYV-110)
- [ ] [07-02 — View a Past Workout Session Detail](stories/story-07-02-view-workout-session-detail.md) · [THRYV-111](https://zyrozhq.atlassian.net/browse/THRYV-111)

### Epic 08 — Dashboard Health & Progress Widgets · Jira [THRYV-118](https://zyrozhq.atlassian.net/browse/THRYV-118)
- [x] [08-01 — Apple Health Stat Cards & Progress Bento Rings](stories/story-08-01-health-stat-cards-progress-rings.md) · [THRYV-119](https://zyrozhq.atlassian.net/browse/THRYV-119) — progress rings/tiles removed 2026-09-29; redesign tracked under Deferred below
- [x] [08-02 — Weekly Calendar Strip](stories/story-08-02-weekly-calendar-strip.md) · [THRYV-120](https://zyrozhq.atlassian.net/browse/THRYV-120)
- [x] [08-03 — Tap a Calendar Day to View Its Workout](stories/story-08-03-calendar-day-workout-view.md) · [THRYV-121](https://zyrozhq.atlassian.net/browse/THRYV-121) *(added 2026-09-29)*

### Epic 09 — Settings & Profile · Jira [THRYV-130](https://zyrozhq.atlassian.net/browse/THRYV-130)
- [x] [09-01 — View & Edit Profile](stories/story-09-01-view-edit-profile.md) · [THRYV-131](https://zyrozhq.atlassian.net/browse/THRYV-131)
- [x] [09-02 — Toggle Apple Health Data & Sync](stories/story-09-02-toggle-health-sync.md) · [THRYV-132](https://zyrozhq.atlassian.net/browse/THRYV-132)
- [x] [09-03 — Notifications Settings Entry Point](stories/story-09-03-notifications-settings-entry.md) · [THRYV-133](https://zyrozhq.atlassian.net/browse/THRYV-133)

### Epic 10 — Habit Reminder Notifications · Jira [THRYV-141](https://zyrozhq.atlassian.net/browse/THRYV-141)
- [x] [10-01 — Habit Reminder Notifications (Local)](stories/story-10-01-habit-reminder-notifications.md) · [THRYV-143](https://zyrozhq.atlassian.net/browse/THRYV-143)

### Epic 11 — Weight Tracking *(added 2026-09-29)* · Jira [THRYV-142](https://zyrozhq.atlassian.net/browse/THRYV-142)
- [x] [11-01 — Log Today's Weight](stories/story-11-01-log-todays-weight.md) · [THRYV-144](https://zyrozhq.atlassian.net/browse/THRYV-144)
- [x] [11-02 — Dashboard Weight Trend Chart](stories/story-11-02-dashboard-weight-trend-chart.md) · [THRYV-145](https://zyrozhq.atlassian.net/browse/THRYV-145) *(added 2026-09-29)*

### Epic 12 — Workout Sharing *(added 2026-09-30, post-1.0.0)* · Jira [THRYV-155](https://zyrozhq.atlassian.net/browse/THRYV-155)
- [ ] [12-01 — Mandatory Workout Selfie](stories/story-12-01-mandatory-workout-selfie.md) · [THRYV-156](https://zyrozhq.atlassian.net/browse/THRYV-156) — changes 06-04's optional-selfie rule
- [ ] [12-02 — Share Workout Card](stories/story-12-02-share-workout-card.md) · [THRYV-157](https://zyrozhq.atlassian.net/browse/THRYV-157) — **blocked on the user's card design**

### Epic 13 — Exercise Admin *(added 2026-10-08, release v1.1)* · Jira [THRYV-171](https://zyrozhq.atlassian.net/browse/THRYV-171)
- [x] [13-01 — Admin API Access & Re-seed Protection](stories/story-13-01-admin-api-access-reseed-protection.md) · [THRYV-172](https://zyrozhq.atlassian.net/browse/THRYV-172)
- [x] [13-02 — Admin Web App & Exercise Browser](stories/story-13-02-admin-web-app-exercise-browser.md) · [THRYV-173](https://zyrozhq.atlassian.net/browse/THRYV-173)
- [x] [13-03 — Edit an Exercise](stories/story-13-03-edit-exercise.md) · [THRYV-174](https://zyrozhq.atlassian.net/browse/THRYV-174)
- [x] [13-04 — Add Custom & Hide/Unhide Exercises](stories/story-13-04-add-custom-hide-exercises.md) · [THRYV-175](https://zyrozhq.atlassian.net/browse/THRYV-175)
- [x] [13-05 — Plan the Week from Admin](stories/story-13-05-plan-week-from-admin.md) · [THRYV-176](https://zyrozhq.atlassian.net/browse/THRYV-176)
- [ ] [13-06 — Missing-Media Report & URL Import Scripts](stories/story-13-06-missing-media-report-url-import.md) · [THRYV-177](https://zyrozhq.atlassian.net/browse/THRYV-177) — no web search; CSV in, validated suggestions out
- [ ] [13-07 — Review Media Suggestions](stories/story-13-07-review-media-suggestions.md) · [THRYV-178](https://zyrozhq.atlassian.net/browse/THRYV-178)
- [ ] [13-08 — Bulk Hide/Unhide & Equipment Filter](stories/story-13-08-bulk-hide-equipment-filter.md) · [THRYV-238](https://zyrozhq.atlassian.net/browse/THRYV-238) — added 2026-10-18
- [ ] [13-09 — Exercise Catalog Cleanup](stories/story-13-09-catalog-cleanup.md) · [THRYV-239](https://zyrozhq.atlassian.net/browse/THRYV-239) — added 2026-10-18. **Deploy before re-seeding production** (the old seed unhides everything)

### Epic 14 — Planner Enhancements *(added 2026-10-08, release v1.1)* · Jira [THRYV-205](https://zyrozhq.atlassian.net/browse/THRYV-205)
- [x] [14-01 — Clone a Day's Plan](stories/story-14-01-clone-day-plan.md) · [THRYV-206](https://zyrozhq.atlassian.net/browse/THRYV-206) — admin part needs 13-05

### Epic 15 — Flexible Today's Workout *(added 2026-10-08, release v1.1)* · Jira [THRYV-211](https://zyrozhq.atlassian.net/browse/THRYV-211)
> **2026-11-18:** delivered through [17-02](stories/story-17-02-plan-date-workout-ios.md) — add / delete / edit / swap today's exercises happen in the date editor (EDIT TODAY'S PLAN) on today's one-time plan. Closed 2026-11-18 (owner's call).
- [x] [15-01 — Add & Delete Exercises in Today's Workout](stories/story-15-01-add-delete-todays-exercises.md) · [THRYV-212](https://zyrozhq.atlassian.net/browse/THRYV-212)
- [x] [15-02 — Edit Today's Sets/Reps/Weight](stories/story-15-02-edit-todays-sets-reps-weight.md) · [THRYV-213](https://zyrozhq.atlassian.net/browse/THRYV-213)
- [x] [15-03 — Swap an Exercise in Today's Workout](stories/story-15-03-swap-todays-exercise.md) · [THRYV-214](https://zyrozhq.atlassian.net/browse/THRYV-214)

### Epic 16 — Lyfta Catalog Rebuild *(added 2026-10-18)* · Jira [THRYV-225](https://zyrozhq.atlassian.net/browse/THRYV-225)
- [x] [16-01 — Lyfta → Catalog Converter](stories/story-16-01-lyfta-catalog-converter.md) · [THRYV-226](https://zyrozhq.atlassian.net/browse/THRYV-226) — keeps existing ids (match by Gymvisual number, then name)
- [x] [16-02 — Seed the Rebuilt Catalog](stories/story-16-02-seed-rebuilt-catalog.md) · [THRYV-227](https://zyrozhq.atlassian.net/browse/THRYV-227)
- [x] [16-03 — New Body Parts & Equipment](stories/story-16-03-new-body-parts-equipment.md) · [THRYV-228](https://zyrozhq.atlassian.net/browse/THRYV-228) — can run alongside 16-02
- [x] [16-04 — Instructions, Tips & Legacy Media in the API and Admin](stories/story-16-04-instructions-legacy-media-api-admin.md) · [THRYV-229](https://zyrozhq.atlassian.net/browse/THRYV-229)
- [x] [16-05 — Instructions & Tips on iOS Exercise Detail](stories/story-16-05-ios-instructions-tips.md) · [THRYV-230](https://zyrozhq.atlassian.net/browse/THRYV-230)
- [ ] [16-06 — Production Switch-over](stories/story-16-06-production-switch-over.md) · [THRYV-231](https://zyrozhq.atlassian.net/browse/THRYV-231) — needs 13-09 deployed first; back up `exercises` before re-seeding

### Epic 17 — One-time Plans *(added 2026-11-18)* · Jira [THRYV-232](https://zyrozhq.atlassian.net/browse/THRYV-232)
- [x] [17-01 — One-time Workout for a Date (backend)](stories/story-17-01-one-time-workout-for-a-date.md) · [THRYV-233](https://zyrozhq.atlassian.net/browse/THRYV-233) — `dated_plans`; replaces the weekday's plan for that date
- [x] [17-02 — Plan a Date's Workout on the iPhone](stories/story-17-02-plan-date-workout-ios.md) · [THRYV-234](https://zyrozhq.atlassian.net/browse/THRYV-234) — also delivers Epic 15's today-only changes
- [x] [17-03 — One-time Habits](stories/story-17-03-one-time-habits.md) · [THRYV-235](https://zyrozhq.atlassian.net/browse/THRYV-235)
- [x] [17-04 — Make It Recurring](stories/story-17-04-make-it-recurring.md) · [THRYV-236](https://zyrozhq.atlassian.net/browse/THRYV-236)
- [x] [17-05 — Plan Dates from the Admin App and the Coach Skill](stories/story-17-05-plan-dates-admin-skill.md) · [THRYV-237](https://zyrozhq.atlassian.net/browse/THRYV-237)

### Epic 18 — Diet Plan & Food Logging *(added 2026-11-25)* · no Jira issue yet
- [ ] [18-01 — Food Table & Meal Macros](stories/story-18-01-food-table-meal-macros.md) — seeded from INDB + USDA; `POST /diet/calculate` — **built and tested 2026-11-25 ([log](../workflow/18-01-food-table-meal-macros.md)), live check pending**
- [ ] [18-02 — Diet Plan](stories/story-18-02-diet-plan.md) — default / weekday / date layers, food rules — **built and tested 2026-11-25 ([log](../workflow/18-02-diet-plan.md)), live check pending**
- [ ] [18-03 — Diet Plan & Foods in the Admin App](stories/story-18-03-diet-plan-foods-admin.md) — **built and tested 2026-11-25 ([log](../workflow/18-03-diet-plan-foods-admin.md)), live check pending**
- [ ] [18-04 — Diet Tab on the iPhone](stories/story-18-04-diet-tab-ios.md) — fifth tab, any date, read-only off today — **built and tested 2026-11-25 ([log](../workflow/18-04-diet-tab-ios.md)), live check pending**
- [ ] [18-05 — Log Today's Food](stories/story-18-05-log-todays-food.md) — as planned, or free text via the on-device model — **built 2026-11-25 ([log](../workflow/18-05-log-todays-food.md)); iOS device test run and live check pending**
- [ ] [18-06 — Coach Skill Writes the Diet Plan and Foods](stories/story-18-06-coach-skill-diet.md) — **built 2026-11-25 ([log](../workflow/18-06-coach-skill-diet.md)); plan loaded into the dev DB; skill files local only**

### Epic 19 — Plan from the Admin: Habits, Goal & Cardio *(added 2026-11-25)* · no Jira issue yet
- [ ] [19-01 — Habit Notes & Groups](stories/story-19-01-habit-notes-groups.md) — **built 2026-11-25 ([log](../workflow/19-01-habit-notes-groups.md)); iOS device run and live check pending**
- [ ] [19-02 — Habits in the Admin App](stories/story-19-02-habits-admin.md) — **built and tested 2026-11-25 ([log](../workflow/19-02-habits-admin.md)), live check pending**
- [ ] [19-03 — Goal & Weekly Checkpoints](stories/story-19-03-goal-weekly-checkpoints.md) — first checkpoint Wed 2 Dec 2026 — **built 2026-11-25 ([log](../workflow/19-03-goal-weekly-checkpoints.md)); iOS device run and live check pending**
- [ ] [19-04 — Cardio Entries in the Plan](stories/story-19-04-cardio-entries.md) — **built 2026-11-25 ([log](../workflow/19-04-cardio-entries.md)); iOS device run and live check pending**
- [ ] [19-05 — Coach Skill Writes Habits, Goal & Cardio](stories/story-19-05-coach-skill-habits-goal-cardio.md) — **built 2026-11-26 ([log](../workflow/19-05-coach-skill-habits-goal-cardio.md)); Local smoke passed; loading the 11-week plan and the 16 Dec phase change pending**
- [ ] [19-06 — Steps Tick from Apple Health](stories/story-19-06-steps-from-apple-health.md) — optional — **built 2026-11-25 ([log](../workflow/19-06-steps-from-apple-health.md)); iOS device run and live check pending**

### Epic 20 — Skip an Exercise *(added 2026-12-03, complete)* · no Jira issue yet
- [x] [20-01 — Skip an Exercise with a Reason](stories/story-20-01-skip-exercise-with-reason.md) — PWA + backend; required reason, complete when done-or-skipped, reasons on past days / diary / coach skill — **owner live-checked locally 2026-12-03 ([log](../workflow/20-01-skip-exercise-with-reason.md)); released to production**

## Deferred / Lower Priority (not in the epic sequence above)

- [ ] **Dashboard progress-area redesign — post-MVP (user decision 2026-09-29: not needed for the MVP)** — replaces Story 08-01's removed progress rings + KCAL/MINUTES tiles (taken off the Dashboard 2026-09-29, user decision: "not making any sense"). Needs a design first; candidate directions noted in `docs/workflow/08-01-health-stat-cards-progress-rings.md`. Becomes a numbered story once designed. · Jira [THRYV-158](https://zyrozhq.atlassian.net/browse/THRYV-158)
- [ ] **Icon/brand-name consistency pass** — cosmetic only, no functional impact; can happen any time. · Jira [THRYV-159](https://zyrozhq.atlassian.net/browse/THRYV-159)
- [ ] **Android client** — out of scope per the current iOS-only focus decision; revisit if/when scope changes. · Jira [THRYV-160](https://zyrozhq.atlassian.net/browse/THRYV-160)
