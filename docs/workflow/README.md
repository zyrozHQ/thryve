# Workflow Logs

One file per completed step, named `<step-id>-<slug>.md` (e.g. `01-habit-crud.md`, `00-design-and-tech-stack.md`). This is the project's paper trail — read the relevant entry before touching a module you didn't build, and add a new one after every step, per `AGENTS.md`'s TDD workflow (step 7). Steps 00–12 were spec/planning work, each with its own flat numeric id; **from here on, `<step-id>` is a story's id** (e.g. `00-01`) from `docs/plan/stories/` — see `docs/plan/todo.md` for the execution order.

## Required template

```markdown
# <step-id> — <Title>

## What was done
Short narrative of the step — what problem it addressed and the approach taken.

## Affected files
- `path/to/file` — what changed and why

## Changelog
- Chronological bullet list of concrete changes

## Tests
- `X/X passing` — which suites, or `N/A` with a reason (e.g. design-only step, no code yet)

## Follow-ups
- Open questions, known gaps, or explicitly deferred work — so the next session doesn't have to rediscover them
```

## Index

| Step | Title | Summary |
|---|---|---|
| [00](./00-design-and-tech-stack.md) | Design & Tech Stack | Product concept reconciled against Stitch source, design system finalized, tech stack decided |
| [01](./01-generic-agent-config-and-standards.md) | Generic Agent Config & Standards | `.claude`/`.cursor`/`AGENTS.md` made project-agnostic (identity moved to `README.md`); `docs/standards/` fully genericized, iOS/Android MVVM standards added, monorepo docs consolidated |
| [02](./02-testing-standard.md) | Testing Standard | Stale `docs/prompts/testing.md` (unrelated LMS project content) replaced by a generic, language/framework-agnostic `docs/standards/testing.md`; wired into `AGENTS.md` and `README.md` |
| [03](./03-workout-completion-and-selfie-spec.md) | Workout Completion & Selfie Spec | Specced the previously-undesigned workout-complete + selfie-capture flow (via `docs/prompts/idea-spec.md`'s interview process) — selfie capture behavior, gated Complete Workout CTA, new Completion Summary and Session Detail screens; simplified the Ledger's stat schema down to strength-only/Exercise-Count-only |
| [04](./04-exercise-planner-add-exercise-flow.md) | Exercise Planner Add-Exercise Flow | Specced the previously-undesigned Planner "+" → Library add-exercise flow (via the same interview process) — stacked Library screen, three-way context-sensitive add CTA, duplicate blocking, placeholder-value add + inline edit, append-at-end ordering |
| [05](./05-onboarding-health-sync-screen.md) | Onboarding Health Sync Screen | Resolved onboarding Step 02/02's unconfirmed habit-picker by dropping it entirely (habits start empty, created later via the Habits tab); screen renamed "Health Sync," Apple Health toggle gets a sync animation, permission denial doesn't block Continue |
| [06](./06-workout-tab-dashboard-and-todays-list-refinements.md) | Workout Tab: Dashboard & Today's List Refinements | Closed remaining Workout-tab gaps: Dashboard's sole entry point, exercise-card tap zones + reversible DONE, same-day editability through/past completion with update-in-place Ledger entries, Progress bento ring mapping, iOS-only scope decision |
| [07](./07-habit-scheduling-and-daily-tracking-model.md) | Habit Scheduling & Daily Tracking Model | Redesigned habit Schedule field (Daily / Specific Days multi-select, Monthly dropped) and defined the full daily-tracking model: dynamic today/future computation, completion-only DB writes, past dates read from storage, end-of-day "missed" sweep, independent per-day streaks with min-of-streaks display |
| [08](./08-habits-tab-gap-closing.md) | Habits Tab Gap Closing | Closed the Habits tab's remaining flagged gaps: icon picker gains the missing "pill" option, decorative colored underline bar dropped, DELETE HABIT confirmed edit-mode-only with a confirmation prompt, empty states added for the Icon-Anchored List and Dashboard's Daily Habits preview |
| [09](./09-library-tab-data-reconciliation.md) | Library Tab Data Reconciliation | Reconciled Library/Exercise Video Demo against the real 5,125-exercise dataset: filter chips match real `body_parts` exactly (no grouping), all color-coding dropped, Description/Instructions/Key Tips dropped (0% populated), video/Target Muscles drop per-exercise when missing, no `exercise_type` filtering, `related_exercises` left unused |
| [10](./10-progress-tab-settings-simplification.md) | Progress Tab Settings Simplification | Dropped the Progress tab's never-designed, empty "Performance" section entirely rather than inventing new content; screen renamed "Settings" to match, bottom-nav tab label unaffected |
| [11](./11-build-plan-created.md) | Build Plan Created | Created `docs/plan/build-plan.md` — 10 chunked backend steps (12–21) covering scaffold through push notifications, plus a high-level iOS placeholder (22+), each backend step mapped to `AGENTS.md`'s TDD cycle — **superseded by step 12** |
| [12](./12-epics-stories-plan-restructure.md) | Epics/Stories/Tasks Plan Restructure | Replaced `build-plan.md` with a full epics/stories/tasks breakdown — 11 epics, 34 stories (each a vertical slice with Backend/iOS/Testing/Migration tasks in one file), `docs/plan/todo.md` as the authoritative execution-order + progress tracker; `AGENTS.md` and `docs/prompts/epic.md`/`story.md` updated to match |
| [00-01](./00-01-nx-pnpm-workspace.md) | Nx/pnpm Monorepo Workspace Initialized | Root Nx/pnpm workspace stood up — `nx.json`, `tsconfig.base.json` (`@shared-types` alias), `pnpm-workspace.yaml`, `.nvmrc`; `typescript` pinned to `5.7.3` (not the new `7.0.2` native line); `nx` installed globally so bare `nx` commands work; fixed stale `apps/backend`/`apps/mobile` paths in `.claude/settings.json` |
| [00-02](./00-02-backend-scaffold-health-check.md) | Backend Application Scaffold & Health Check | Scaffolded `backend/` (core/config, core/database, core/exceptions, core/interceptors, core/middleware, modules/health) via `@nx/nest`, adjusted to this repo's `backend/test/*.e2e-spec.ts` convention; `GET /api/health` verified live against real MongoDB Atlas in both connected (200) and unreachable (503, RFC 9457) cases; global `ValidationPipe`/response envelope/exception filter wired via a shared `core/bootstrap.ts` |
| [00-03](./00-03-shared-types-api-conventions.md) | Shared Types Package & API Response Conventions | `packages/shared-types` created (`ApiSuccess<T>`, `ApiProblemDetails`, types only per `monorepo.md`); backend's response interceptor and exception filter now use them instead of inline shapes; `@shared-types` alias resolution verified via build + e2e (Jest `moduleNameMapper`) + a live `/api/health` check |
| [00-04](./00-04-ios-app-shell-navigation.md) | iOS App Shell & 4-Tab Navigation | SwiftUI `TabView` shell (Workout/Habits/Library/Progress) + MVVM base + networking layer scaffolded via xcodegen; iOS-only real-device-only run policy established (`pnpm run ios:run`/`ios:generate`, `.env`→xcconfig sync, `--console` log streaming); `backend/`/`ios/` moved under `apps/` (monorepo variant change); all 4 ACs verified live on a connected iPhone (3/3 XCTests, health check + raw response body printed) |
| [01-01](./01-01-splash-screen.md) | Splash Screen | Boot-sequence launch screen + `AppRootViewModel`-driven Splash→Onboarding/Main routing (persisted via `UserDefaults`); temporary `OnboardingPlaceholderView` exercises the full loop live ahead of Stories 01-02/01-03; visuals reworked twice against a user-supplied `docs/ui/splash.html` reference (real Bebas Neue/Share Tech Mono fonts bundled, real Spartan-helmet-and-kettlebell logo asset) — user-confirmed final match; 6/6 XCTests on-device |
| [01-02](./01-02-physical-baseline-weight-goals.md) | Physical Baseline & Weight Goals | First-ever Mongoose schema/DTO in the repo (`Profile`, upsert-only `POST /profile/physical-baseline`) — surfaced and fixed `strictPropertyInitialization`, the `findOneAndUpdate({new:true})` deprecation, and a real double-response-wrap bug in `AGENTS.md`'s own canonical Controller pattern; iOS `PhysicalBaselineView` ports `docs/ui/onboarding-1.html` exactly (real Hanken Grotesk/JetBrains Mono fonts bundled), canonical-metric `PhysicalBaselineViewModel` keeps the KG/CM↔LBS/IN toggle precision-lossless, new `OnboardingFlowView` step-coordinates Physical Baseline → Health Sync — user-confirmed live match; 6/6 backend e2e + 14/14 iOS XCTests |
| [01-03](./01-03-health-sync-onboarding-step.md) | Health Sync Onboarding Step | **Completes Epic 01 (Onboarding)** — real `HealthKitMetricsRepository` (`HKHealthStore`, no third-party lib) behind an Auto-Sync toggle mirroring Resting HR/Steps/Active Energy; required switching to a paid Apple Developer team (HealthKit needs an explicit, non-wildcard App ID) and two bundle-id/re-trust cycles along the way (new `AGENTS.md` gotchas on both); also added three user-requested dev/QA-only utilities — Progress tab "Clear Cache" (wipes all `UserDefaults`, routes back to onboarding without a relaunch), live Apple Health values on the Workout tab, and a previous-day/back-to-today navigator for them; 21/21 iOS XCTests, all live-verified on-device |
| [02-01](./02-01-exercise-dataset-seeded.md) | Exercise Dataset Seeded into MongoDB | Real 5,125-exercise dataset (`dataset/massaged_excersise.json`) seeded into MongoDB via an idempotent `bulkWrite` upsert keyed by the source's own stable id (used directly as `_id`); camelCase schema fields, Description/Instructions/Key Tips and the unused YouTube `video_name` dropped entirely; hit and fixed a real Mongoose gotcha (array-type schema paths default to `[]` unless `default: undefined` is set, which broke "genuinely absent" for `targetMuscles`/`synergistMuscles`); 5/5 backend e2e, live-verified twice against real MongoDB Atlas (idempotency confirmed on real data, not just the in-memory test DB) |
