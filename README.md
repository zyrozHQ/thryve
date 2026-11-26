# Thryve Habbit

A single-user mobile app that unifies gym/strength-training workout tracking with daily habit tracking — one place to plan a workout, log it, and check off the habits that support it.

## Idea

Plan workouts on a weekly planner, walk through today's exercises with video demos, log sets/reps, and take a completion selfie — while separately configuring and checking in on daily habits (water, sleep, steps, etc.) alongside health-sync data. Four tabs: **Workout**, **Habits**, **Library**, **Progress**.

This is a personal, single-user app — no accounts, no login, no multi-tenant anything.

**Full vision, every confirmed screen, sitemap, and navigation/flow diagrams:** [`docs/spec/idea.md`](docs/spec/idea.md) — this is the current source of truth; no separate formal feature spec exists yet.

## Tech Stack

Decided by discussion, one area at a time — see [`docs/spec/idea.md`](docs/spec/idea.md)'s "Tech stack" section for the rationale behind each choice.

| Layer | Stack |
|---|---|
| iOS | Swift, SwiftUI — **current build focus** |
| Android | Kotlin, Jetpack Compose — planned, but deferred; not active scope right now |
| Web app (PWA) | React + Vite (`apps/pwa`) — the iPhone app's screens for any phone browser, installable to the Home Screen; everything except Apple Health and free-text food logging. Reminders via Web Push. Local first (`nx serve pwa`), then Vercel |
| Admin web app | React + Vite (`apps/admin`) — run locally only (`nx serve admin`), switchable between the local backend and production; planned in Epic 13 (release v1.1) |
| Backend | Node.js, NestJS, TypeScript, Mongoose, MongoDB (Atlas) |
| Backend hosting | Render web service `thryve-backend` (Thryve workspace, Singapore) at **https://thryve.zyrozhq.com** — HTTPS only, every endpoint except `GET /api/health` needs the `X-API-Key` header |
| API style | REST + RFC 9457 Problem Details ([`docs/standards/api.md`](docs/standards/api.md)) |
| Auth | None — single-user app, no login/signup flow |
| Offline strategy | Online-only, with light caching (not local-first) |
| Image storage | Cloudflare R2 (selfies, profile photo) |
| Video | Streamed directly from an existing hosted MP4 URL — no separate video platform |
| Notifications | On-device local notifications (`UNUserNotificationCenter`) for habit reminders — no push service (switched from FCM, 2026-09-28) |
| Repo layout | One monorepo — the `apps/`-nested variant of [`docs/standards/monorepo.md`](docs/standards/monorepo.md)'s convention: `apps/ios/`, `apps/android/`, `apps/backend/` |
| Monorepo tooling | Nx (pnpm package manager) — scoped to `apps/backend/` only; `apps/ios/`/`apps/android/` use native tooling (Xcode, Gradle) |
| CI/CD & distribution | Backend: Render (manual deploy of `main`; auto-deploy is off). iOS: `pnpm run ios:distribute` — Ad Hoc build (team `22G49VWYYZ`) uploaded to Firebase App Distribution (project `thryve-97996`) |
| Crash reporting / analytics | Skipped for now |

## Project Structure

Repo layout follows [`docs/standards/monorepo.md`](docs/standards/monorepo.md)'s convention — see it for what each app folder is/does and the Nx/pnpm mechanics. This project uses the **`apps/`-nested** variant (every app, Nx-managed or not, lives under `apps/`):

- `apps/ios/`, `apps/android/` — native clients (not in the Nx graph)
- `apps/backend/` — the NestJS API (Nx-managed)
- `apps/pwa/` — the installable web app (React + Vite, Nx-managed) mirroring the iPhone app
- `apps/admin/` — the local-only exercise admin web app (React + Vite, Nx-managed; Epic 13)
- `packages/` — shared code (e.g. `packages/shared-types`, `@shared-types` alias)
- `dataset/` — the exercise catalog seeded into MongoDB: `catalog.json` (5,735 exercises, 4,618 visible — Lyfta's library merged onto the original 5,125 with every id kept, Epic 16) built by `dataset/scripts/build_lyfta_catalog.py` from `lyfta/exercises.json` (download, git-ignored) and `massaged_excersise.json` (the original catalog), plus lookup tables for body parts/equipment/muscles; see [step 09](docs/workflow/09-library-tab-data-reconciliation.md) and [16-01](docs/workflow/16-01-lyfta-catalog-converter.md). Lyfta's terms allow personal use only and the media is © Gym visual — keep it out of anything public
- `docs/`
  - `spec/` — `idea.md` (product vision & source of truth), `spec.md` (formal per-flow specs), and `design-system.md` (this project's actual design tokens)
  - `standards/` — generic, reusable engineering conventions (see [Documentation](#documentation) below)
  - `workflow/` — one log per completed build step
  - `plan/todo.md` — execution order + progress tracker; `plan/epics/`, `plan/stories/` — epic/story/task breakdown of the entire project

## How to Run

These are the commands the workflow standardizes on ([`AGENTS.md`](AGENTS.md)). Production runs at **https://thryve.zyrozhq.com** — see [Production](#production).

### Backend (from the repo root)

```bash
pnpm install                       # install deps (Nx workspace, backend only)
nx serve backend                   # run the API locally
nx test backend                    # unit tests
nx run backend:test-e2e            # e2e tests (Supertest, test MongoDB via .env.test)
nx run-many -t test -p backend     # full backend test suite
```

Copy `apps/backend/.env.example` → `apps/backend/.env` and point `MONGODB_URI` at a local Mongo instance or MongoDB Atlas. `API_KEY`, `ADMIN_API_KEY` and `APP_TIMEZONE` are optional locally and required in production. To re-seed the exercise catalog: `pnpm run seed:exercises` (reads `dataset/catalog.json`; hand-edited fields and custom exercises are kept, and it only unhides an exercise it hid itself, never one hidden in the admin). Rebuild `catalog.json` with `python3 dataset/scripts/build_lyfta_catalog.py` (Story 16-01; `--dry-run` to preview, `--no-check` to skip the media-URL check). `pnpm run check:exercise-refs` (add `-- --catalog` before a re-seed) reports any planner entry, workout session, media suggestion or skill-pinned id that wouldn't resolve (Story 16-06, read-only). The e2e suite runs on an in-memory MongoDB and needs no database.

### Web app — PWA (`apps/pwa`)

The iPhone app's five tabs as a mobile-first web app, same design system and the same backend. Left out: Apple Health (stat cards, steps auto-tick) and free-text food logging (it needs Apple's on-device model) — food is logged by picking from the food table instead.

```bash
nx serve pwa                                   # http://localhost:4400, proxies /api → http://localhost:3000
THRYVE_API=https://thryve.zyrozhq.com nx serve pwa   # against production instead
nx test pwa                                    # Vitest + React Testing Library
nx run pwa:build                               # → dist/pwa
```

- **API key:** typed in once on each device (Connect screen) and kept in that browser — it is never in the bundle.
- **On a phone:** service workers and push need HTTPS, so forward port **4400** through your dev tunnel and open that URL; on iPhone tap Share → **Add to Home Screen** and open Thryve from there (iOS only allows web push for installed apps, iOS 16.4+). Then Settings › Notifications › **Allow notifications**.
- **Reminders (Web Push):** the backend sends habit reminders (each habit's own Reminders setting), the weigh-in reminder (06:30 on the goal's weigh-in day) and, if turned on per device, meal reminders (10 min before each meal). Needs `VAPID_PUBLIC_KEY` / `VAPID_PRIVATE_KEY` / `VAPID_SUBJECT` in the backend `.env` (see `.env.example`). `POST /api/push/dispatch` sends whatever is due (each reminder once); the backend calls it every minute while awake.
- **Production (live since 26 Nov 2026):** https://thryve-pwa.vercel.app — Vercel project `thryve-pwa`. Connect with the production `API_KEY`.
  - **Deploy:** for now a prebuilt upload — `nx run pwa:build && cp apps/pwa/vercel.json dist/pwa/ && cd dist/pwa && npx vercel deploy --prod` (the `.vercel/` link lives in `dist/pwa`). `apps/pwa/vercel.json` rewrites `/api/*` → `https://thryve.zyrozhq.com/api/*` (same origin, so no CORS) and everything else → `index.html`. To deploy on every push instead, connect the repo in Vercel and build from the root with `pnpm nx run pwa:build` → `dist/pwa`.
  - **Push:** the three `VAPID_*` variables are set on Render (their own key pair, not the local one; changing it means every device allows notifications again). Render's free plan sleeps, so cron-job.org calls `POST https://thryve.zyrozhq.com/api/push/dispatch` every minute — method **POST** (its default is GET, which 404s) with the `X-API-Key` header; it also keeps Render awake.
  - **Uploads:** selfie and profile-photo uploads PUT straight to R2, so the `thryve` bucket's CORS policy allows `PUT`/`GET` with `Content-Type` from `https://thryve-pwa.vercel.app` and `http://localhost:4400`. Add any new origin (a tunnel URL, a custom domain) there; the local `thryve-local` bucket needs the same rule for local uploads.

### Admin web app (local only)

Runs on your laptop only — never hosted. Pick the **instance** on the login page (or switch from the nav): **Local** (a `nx serve backend` on `http://localhost:3000`, using `apps/backend/.env`'s database) or **Production** (`https://thryve.zyrozhq.com`, shown with a red banner). Each goes through its own Vite dev-proxy prefix (`/instance/<name>/api`), so the backend needs no CORS. Sign in with that backend's `ADMIN_API_KEY`; each instance's key is kept separately, in that browser tab only.

```bash
nx serve admin   # http://localhost:4300
nx test admin    # Vitest + React Testing Library
# Override a target: ADMIN_LOCAL_API=http://localhost:3001 / ADMIN_PRODUCTION_API=https://… nx serve admin
```

Filling in missing exercise media (Story 13-06/13-07) — both scripts use `apps/backend/.env`'s `MONGODB_URI`, like the seed:

```bash
nx run backend:media-report --out=media-report.csv              # CSV of exercises missing an image/video
# fill in the imageUrl / videoUrl columns (direct https image or .mp4 links), then:
nx run backend:media-import --file=media-report.csv --dry-run   # check the URLs, write nothing
nx run backend:media-import --file=media-report.csv             # store valid ones as pending suggestions
```

Then approve or reject them on the admin's **Media suggestions** page. Imports never change an exercise until you approve.

### iOS

**Policy: always run on a connected physical iPhone — never the simulator** (see [`AGENTS.md`](AGENTS.md)'s iOS gotchas for why and the details below).

Copy `apps/ios/.env.example` → `apps/ios/.env`: `API_BASE_URL` must be an **HTTPS** URL reaching `nx serve backend` (in practice a dev tunnel forwarding port 3000 — the app allows HTTPS only), and `API_KEY` must match the backend's.

```bash
pnpm run ios:generate   # sync .env, then regenerate apps/ios/Thryve.xcodeproj from project.yml (xcodegen)
pnpm run ios:run        # auto-detects the connected device, builds, installs, launches,
                         # and streams the app's console output live (Ctrl+C to stop)
```

Or open `apps/ios/Thryve.xcodeproj` directly in Xcode and pick the physical device (not a simulator) as the run destination — run `pnpm run ios:generate` once first if you've just edited `.env`.

To ship a production build to Firebase App Distribution (needs `FIREBASE_TESTERS` in `apps/ios/.env` and `npx firebase-tools login` once):

```bash
pnpm run ios:distribute                    # archive Thryve-Prod, export Ad Hoc, upload, email testers
pnpm run ios:distribute -- --skip-upload   # stop after the export (check signing)
```

### Android

Open `apps/android/` in Android Studio; build/run via Gradle.

## How to Use

The app is single-user with no login — it opens straight to the Dashboard after first-launch onboarding. Four tabs:

- **Workout** (Dashboard) — Apple Health cards, weight trend chart, a tappable week strip, today's workout (mark exercises done, optional selfie, complete) and today's habits
- **Habits** — configure daily habits (reminders as local notifications) and check them off
- **Library** — browse and filter the exercise catalog (4,618 visible, with instructions and tips from Lyfta)
- **Progress** (Settings) — profile, exercise planner, workout diary, weight log, Apple Health sync, notifications

Every screen's confirmed behavior (and the few flagged open questions) is documented screen-by-screen in [`docs/spec/idea.md`](docs/spec/idea.md).

## Production

| | |
|---|---|
| Backend | Render web service `thryve-backend` (Thryve workspace, Singapore, free plan) — https://thryve.zyrozhq.com/api, health at `/api/health` |
| Database | MongoDB Atlas (network access open to all IPs — Render's free plan has no static outbound IP) |
| Images | Cloudflare R2, private bucket, presigned upload/download URLs |
| Auth | `X-API-Key` on every endpoint except `GET /api/health` |
| iOS | `Thryve` (bundle `com.dtskill.thryve.habbit.prod`, team `22G49VWYYZ`), distributed via Firebase App Distribution (project `thryve-97996`) |
| Version | **1.2.0**, git tag `v1.2.0`. Declared in the root `package.json`, `packages/shared-types/package.json`, and `apps/ios/project.yml` (`MARKETING_VERSION`); bump all three together, then tag `v<version>`. See [`CHANGELOG.md`](CHANGELOG.md). |

- **Deploying the backend:** auto-deploy is **off** — push to `main`, then trigger a manual deploy of `thryve-backend` in the Render dashboard (or via the Render MCP). Env vars — `MONGODB_URI`, `API_KEY`, `ADMIN_API_KEY`, `APP_TIMEZONE`, `R2_*`, `NODE_ENV=production` — live in the Render dashboard.
- **Re-seeding the exercise catalog (Epic 16):** `dataset/catalog.json` is git-ignored and never deployed — the seed runs from a laptop against production, **after** the matching backend is live. Put the production `MONGODB_URI` (and `API_KEY`/`ADMIN_API_KEY` for smoke tests) in the git-ignored `apps/backend/.env.production`, then pass it per command (`MONGODB_URI=… pnpm run …`, which overrides `.env`):
  1. Back up: `mongodump --uri "$PROD_URI" --db thryve --collection exercises --out backups/exercises-<date>` (`brew install mongodb/brew/mongodb-database-tools`; `backups/` is git-ignored)
  2. `pnpm run check:exercise-refs -- --catalog` → must be `ok: true`
  3. `pnpm run seed:exercises`, then `pnpm run check:exercise-refs` → `ok: true`
  4. **Restore** if needed: `mongorestore --uri "$PROD_URI" --drop --nsInclude 'thryve.exercises' backups/exercises-<date>` — the seed writes no other collection.
  - Lyfta's terms allow personal use only and the media is © Gym visual — keep the catalog and repo private.
- **Shipping the app:** `pnpm run ios:distribute`. A new device must be registered on team `22G49VWYYZ`, then the Ad Hoc profile regenerated once from Xcode (Organizer → Distribute App → Custom → Release Testing).
- **Free-plan caveats:** the service sleeps after 15 minutes idle; the splash screen's catch-up sweep call wakes it (cold start up to ~20 s) and fills any habit days missed while it slept.

## Documentation

**Project data** (specific to Thryve Habbit):

| Doc | Purpose |
|---|---|
| [`docs/spec/idea.md`](docs/spec/idea.md) | Product vision, confirmed screens, sitemap, navigation/flow diagrams |
| [`docs/spec/spec.md`](docs/spec/spec.md) | Formal feature specs (full behavior, edge cases, acceptance criteria) for flows designed via the `idea-spec.md` interview process — one document, one section per flow, linked from `idea.md` |
| [`docs/spec/design-system.md`](docs/spec/design-system.md) | This project's actual colors, typography, spacing, components |
| [`docs/workflow/`](docs/workflow/) | One log per completed build step — read `README.md` there for the index |
| [`docs/plan/todo.md`](docs/plan/todo.md) | Execution order + progress tracker across every epic/story |
| [`docs/plan/epics/`](docs/plan/epics/) | One file per epic, linking its stories |
| [`docs/plan/stories/`](docs/plan/stories/) | One file per story — user story, acceptance criteria, and its Backend/iOS/Testing/Migration tasks |

**Generic engineering standards** (reusable as-is in any project — `docs/standards/` carries no project-specific content):

| Doc | Purpose |
|---|---|
| [`docs/standards/testing.md`](docs/standards/testing.md) | Generic TDD cycle and testing conventions — language/framework-agnostic |
| [`docs/standards/ios.md`](docs/standards/ios.md) | iOS architecture standard — Swift/SwiftUI, MVVM |
| [`docs/standards/android.md`](docs/standards/android.md) | Android architecture standard — Kotlin/Compose, MVVM |
| [`docs/standards/backend.md`](docs/standards/backend.md) | NestJS layered architecture |
| [`docs/standards/api.md`](docs/standards/api.md) | Response shapes, RFC 9457 errors |
| [`docs/standards/monorepo.md`](docs/standards/monorepo.md) | Nx/pnpm workspace conventions |
| [`docs/standards/frontend.md`](docs/standards/frontend.md) | React web-frontend architecture — applies to the local admin web app (`apps/admin`, Epic 13, not built yet) |
| [`AGENTS.md`](AGENTS.md) (symlinked as `CLAUDE.md`) | Agent workflow: TDD cycle, canonical code patterns, engineering gotchas |

## Progress

**Current status: in production.** Thryve 1.0.0 runs on the user's iPhone via Firebase App Distribution against the production backend at https://thryve.zyrozhq.com (Render + MongoDB Atlas + Cloudflare R2). 35 of 39 planned stories and 11 of 13 epics are done; 07-01 and 07-02 (the Workout Diary) are built and await a live check, and Epic 12 (Workout Sharing: a mandatory selfie and a share card, planned 2026-09-30) is next. Per-story detail below and in [`docs/plan/todo.md`](docs/plan/todo.md).

- ✅ **Step 00 — Design & Tech Stack** ([log](docs/workflow/00-design-and-tech-stack.md)): all 10+ screens reconciled against the Stitch design source into `idea.md`, design system finalized, full tech stack decided.
- ✅ **Step 01 — Generic Agent Config & Standards** ([log](docs/workflow/01-generic-agent-config-and-standards.md)): `.claude`/`.cursor`/`AGENTS.md` made project-agnostic (identity moved here, to `README.md`); `docs/standards/` fully genericized (iOS/Android MVVM standards added, `backend.md`/`frontend.md` rewritten, three overlapping monorepo docs consolidated into one); this project's actual design system moved to `docs/spec/design-system.md` (project data, not a standard).
- ✅ **iOS & Android architecture standards** ([`docs/standards/ios.md`](docs/standards/ios.md), [`docs/standards/android.md`](docs/standards/android.md)): both native clients follow MVVM — `@Observable` + native networking on iOS, Hilt + Retrofit on Android. No application code written against them yet.
- ✅ **Step 03 — Workout Completion & Selfie Spec** ([log](docs/workflow/03-workout-completion-and-selfie-spec.md)): the previously-undesigned workout-complete + selfie-capture flow is now fully specced in `idea.md` — optional session-level selfie (any time, camera → preview/confirm, one per session), a gated **Complete Workout** CTA, a new Workout Completion Summary screen, and a new Workout Session Detail screen. Along the way, the Ledger's stat schema was simplified to strength-only/Exercise-Count-only (Duration and Total Weight Moved dropped — no data source exists for either yet; cardio-type sessions deferred).
- ✅ **Step 04 — Exercise Planner Add-Exercise Flow** ([log](docs/workflow/04-exercise-planner-add-exercise-flow.md)): the previously-undesigned Planner "+" button flow is now fully specced — pushes the Library as a stacked screen (not a tab switch), a three-way context-sensitive "Add to Current Workout" / "Add to [Day]'s Plan" CTA on Exercise Video Demo, duplicate-add blocking, add-with-placeholder-values + inline edit on the Planner card, and append-at-end ordering. This step also established `docs/spec/spec.md` as the single formal-spec document for all interviewed flows (superseding an intermediate `docs/spec/flows/` per-file layout).
- ✅ **Step 05 — Onboarding Health Sync Screen** ([log](docs/workflow/05-onboarding-health-sync-screen.md)): resolved onboarding Step 02/02's unconfirmed habit-picker by dropping it entirely — habits start empty, created later via the Habits tab's own `+` flow; screen renamed "Health Sync" (`STAGE 02 // SYNC PROTOCOL`), Apple Health toggle gets a brief sync animation, and permission denial doesn't block Continue.
- ✅ **Step 06 — Workout Tab: Dashboard & Today's List Refinements** ([log](docs/workflow/06-workout-tab-dashboard-and-todays-list-refinements.md)): closed the Workout tab's remaining gaps — VIEW WORKOUTS confirmed as the sole entry point into Today's Exercise List, exercise cards get two distinct tap zones (DONE pill vs. detail navigation) with reversible DONE, the completion gate re-disables on any un-mark and the whole day stays editable until it rolls over (re-completing updates the same Ledger entry, never a duplicate), and the Progress bento's rings are mapped to Steps/Calories/Active Minutes via HealthKit. Also recorded a scope decision: **iOS-only build focus for now**, Android deferred.
- ✅ **Step 07 — Habit Scheduling & Daily Tracking Model** ([log](docs/workflow/07-habit-scheduling-and-daily-tracking-model.md)): redesigned the habit Schedule field (Daily / Specific Days multi-select day-of-week chips, Monthly dropped) and defined the full daily-tracking data model — the Dashboard's habit list is computed dynamically per day from config, a DB entry is written only on completion, past dates are read from storage (never recomputed), an end-of-day sweep records misses, and each Specific Days habit tracks an independent streak per selected day (displayed as the minimum across them on the one combined Habits-tab row).
- ✅ **Step 08 — Habits Tab Gap Closing** ([log](docs/workflow/08-habits-tab-gap-closing.md)): closed every remaining flagged Habits-tab gap — icon picker gains the missing "pill" option (now 6 options), the decorative colored underline bar is dropped, DELETE HABIT confirmed edit-mode-only with a confirmation prompt before deleting, and empty states added for both the Icon-Anchored List (message + pointer to **+**) and the Dashboard's Daily Habits preview (tappable link to the Habits tab).
- ✅ **Step 09 — Library Tab Data Reconciliation** ([log](docs/workflow/09-library-tab-data-reconciliation.md)): reconciled the Library/Exercise Video Demo spec against the real dataset (`dataset/massaged_excersise.json`, 5,125 exercises, seeded into our own MongoDB) — filter chips now match the real `body_parts` taxonomy exactly (15 categories, no grouping, All default-selected), all per-category color-coding dropped (active/inactive chips + neutral badges instead), Description/Instructions/Key Tips dropped entirely (0% populated in the data), the video and Target Muscles sections drop per-exercise when that data is missing (~41.6% and ~14% of exercises respectively), and no filtering by `exercise_type` — every exercise stays equally addable to the Planner.
- ✅ **Step 10 — Progress Tab Settings Simplification** ([log](docs/workflow/10-progress-tab-settings-simplification.md)): the Progress tab's home screen drops its never-designed, empty "Performance" section entirely rather than inventing new charts/stats content — renamed **"Settings"** to match (bottom-nav tab label stays "Progress," unaffected).
- ✅ **Step 11 — Build Plan Created** ([log](docs/workflow/11-build-plan-created.md)): `docs/plan/build-plan.md` created (10 chunked backend steps + iOS placeholder) — **since superseded, see step 12 below**.
- ✅ **Step 12 — Epics/Stories/Tasks Plan Restructure** ([log](docs/workflow/12-epics-stories-plan-restructure.md)): replaced `build-plan.md` with a full project-management breakdown — **11 epics**, **34 stories** (each a vertical slice: user story + acceptance criteria + Backend/iOS/Testing/Migration tasks in one file), and `docs/plan/todo.md` as the single authoritative execution-order + progress tracker. Covers the entire project from scaffolding through every screen/module. `AGENTS.md`'s TDD workflow and templates (`docs/prompts/epic.md`/`story.md`) updated to match.
- ✅ **Story 00-01 — Nx/pnpm Monorepo Workspace Initialized** ([log](docs/workflow/00-01-nx-pnpm-workspace.md)): root Nx/pnpm workspace stood up (`nx.json`, `tsconfig.base.json` with the `@shared-types` alias, `pnpm-workspace.yaml`, `.nvmrc`); `nx` installed globally so bare `nx` commands work; fixed the stale `apps/backend`/`apps/mobile` paths in `.claude/settings.json`.
- ✅ **Story 00-02 — Backend Application Scaffold & Health Check** ([log](docs/workflow/00-02-backend-scaffold-health-check.md)): `backend/` scaffolded per `docs/standards/backend.md` (core/config, core/database, core/exceptions, core/interceptors, core/middleware, modules/health); `GET /api/health` verified live against real MongoDB Atlas in both connected (200) and unreachable (503, RFC 9457) cases; global `ValidationPipe`/`{data}` envelope/exception filter wired at the app level via a shared `core/bootstrap.ts` helper.
- ✅ **Story 00-03 — Shared Types Package & API Response Conventions** ([log](docs/workflow/00-03-shared-types-api-conventions.md)): `packages/shared-types` created (`ApiSuccess<T>`, `ApiProblemDetails` — types only, per `docs/standards/monorepo.md`); the backend's response interceptor and exception filter now use them instead of inline shapes; `@shared-types` alias resolution verified via build, e2e tests, and a live `/api/health` check.
- ✅ **Story 00-04 — iOS App Shell & 4-Tab Navigation** ([log](docs/workflow/00-04-ios-app-shell-navigation.md)) — **Epic 00 now fully complete**: SwiftUI `TabView` shell (Workout/Habits/Library/Progress) + MVVM base + a `URLSession` networking layer scaffolded via `xcodegen`; established a real-device-only run policy (`pnpm run ios:run`/`ios:generate`, `apps/ios/.env`→xcconfig sync, live console streaming) documented in `AGENTS.md`'s iOS gotchas; `backend/`/`ios/` moved under `apps/` (monorepo layout changed from the original top-level-siblings decision to the `apps/`-nested variant); all 4 Acceptance Criteria verified live on a connected iPhone (3/3 XCTests, health check + raw response body printed).
- ✅ **Story 01-01 — Splash Screen** ([log](docs/workflow/01-01-splash-screen.md)): boot-sequence launch screen + `AppRootViewModel`-driven Splash→Onboarding/Main routing, persisted via `UserDefaults`; a temporary `OnboardingPlaceholderView` exercises the full loop live ahead of Stories 01-02/01-03. Visual design reworked twice against a user-supplied reference (`docs/ui/splash.html`) — real Bebas Neue/Share Tech Mono fonts and the real Spartan-helmet-and-kettlebell logo artwork bundled in, both rounds verified live on-device with final user confirmation. 6/6 XCTests passing.
- ✅ **Story 01-02 — Physical Baseline & Weight Goals** ([log](docs/workflow/01-02-physical-baseline-weight-goals.md)): first-ever Mongoose schema/DTO in the repo (`Profile`, upsert-only `POST /profile/physical-baseline`) — surfaced and fixed `strictPropertyInitialization`, the `findOneAndUpdate({new:true})` deprecation, and a real double-response-wrap bug in `AGENTS.md`'s own canonical Controller pattern (now corrected there too). iOS `PhysicalBaselineView` ports a user-supplied reference (`docs/ui/onboarding-1.html`) exactly — real Hanken Grotesk/JetBrains Mono fonts now bundled alongside Bebas Neue; `PhysicalBaselineViewModel` keeps canonical state in metric so the KG/CM↔LBS/IN toggle never loses precision; a new `OnboardingFlowView` step-coordinates Physical Baseline → Health Sync. Live-verified against real MongoDB Atlas and user-confirmed on-device. 6/6 backend e2e + 14/14 iOS XCTests passing.
- ✅ **Story 01-03 — Health Sync Onboarding Step** ([log](docs/workflow/01-03-health-sync-onboarding-step.md)) — **Epic 01 (Onboarding) now fully complete**: real `HealthKitMetricsRepository` (`HKHealthStore`) behind an Auto-Sync toggle mirroring Resting HR/Steps/Active Energy, no habit-picker UI (per spec), Skip/Continue never gated by sync state. Required switching to a paid Apple Developer team ("Pulse Auto Dealer App Inc.") since HealthKit needs an explicit App ID a free team can't register — new `AGENTS.md` gotchas on that, on bundle-id global uniqueness, and on device cert re-trust. Also added three dev/QA-only utilities at the user's request: Progress tab "Clear Cache" (wipes all `UserDefaults`, routes back to onboarding without a relaunch), live Apple Health values on the Workout tab, and a previous-day navigator for them. 21/21 iOS XCTests passing, all live-verified on-device.
- ✅ **Story 02-01 — Exercise Dataset Seeded into MongoDB** ([log](docs/workflow/02-01-exercise-dataset-seeded.md)): the real 5,125-exercise dataset (`dataset/massaged_excersise.json`) seeded into MongoDB via an idempotent `bulkWrite` upsert keyed by the source's own stable id (used directly as `_id`); camelCase schema fields, Description/Instructions/Key Tips and the unused YouTube `video_name` dropped entirely; fixed a real Mongoose gotcha where array-type schema paths default to `[]` unless `default: undefined` is set, which broke "genuinely absent" for missing target/synergist muscles. 5/5 backend e2e passing, live-verified twice against real MongoDB Atlas.
- ✅ **Story 02-02 — Browse & Filter Exercise Library** ([log](docs/workflow/02-02-browse-filter-exercise-library.md)): the first paginated collection endpoint in the project (`GET /exercises`, new reusable `PaginatedResponse` pattern) with real bodyPart/search filtering against the actual 15-category taxonomy; iOS `LibraryView` rewritten against a user-supplied reference (`docs/ui/library.html`) — sticky "ThryvE" header, underline search field, screen-blended row imagery — while deliberately keeping the real taxonomy and neutral tags the mockup itself lacks. 9/9 backend e2e + 28/28 iOS XCTests passing, all live-verified.
- ✅ **Story 02-03 — View Exercise Detail** ([log](docs/workflow/02-03-view-exercise-detail.md)) — **Epic 02 (Exercise Library Foundation) now fully complete**: Exercise Video Demo screen from the Library entry point (`GET /exercises/:id`, video/Target Muscles sections that drop independently when their data is missing, ADD TO CURRENT WORKOUT CTA); two user follow-ups reversed step 09's "`related_exercises` left unused" call — a new Related Exercises section (`GET /exercises/:id/related`) plus a video→image→placeholder media fallback chain; `ExerciseRowCard` extracted from `LibraryView` for reuse by both screens. 25/25 backend e2e + 38/38 iOS XCTests passing, all live-verified on-device.
- ✅ **Story 03-01 — Create a New Habit** ([log](docs/workflow/03-01-create-habit.md)): the first Habit Management story — `HabitsModule` (`POST /habits`, conditional `selectedDays` validation) and iOS's create-mode Edit Existing form (6-icon grid, Daily/Specific Days day-chip multi-select, Reminders disable). Two live-testing follow-ups pulled forward most of Story 03-04 early: `GET /habits` + a stubbed `streak` field so the list survives an app relaunch, and a full list redesign (`HabitRowCard`, empty state, floating **+**) against a user-supplied `docs/ui/HabbitList.html` reference — deliberately dropping its colored underline bar per spec step 08 and aligning its header to `LibraryView`'s plain wordmark for cross-tab consistency. 39/39 backend e2e + 55/55 iOS XCTests, live-verified on-device.
- ✅ **Story 03-02 — Edit an Existing Habit** ([log](docs/workflow/03-02-edit-habit.md)): extended the shared Edit Existing form to edit mode — `GET /habits/:id`/`PATCH /habits/:id` (`UpdateHabitDto = PartialType(CreateHabitDto)`), row tap → pre-filled form → in-place list update. Fixed a real toolchain gap (`@nestjs/mapped-types@12` ships ESM-only, incompatible with this repo's CommonJS Jest — pinned to `2.1.1`) and a real Mongoose gotcha (switching Specific Days back to Daily needs an explicit `$unset` for `selectedDays`, or the field goes stale instead of clearing). 48/48 backend e2e + 61/61 iOS XCTests, live-verified on-device.
- ✅ **Story 03-03 — Delete a Habit** ([log](docs/workflow/03-03-delete-habit.md)) — **Epic 03 (Habit Management) now fully complete**: DELETE HABIT (edit-mode-only, behind a confirmation alert) → `DELETE /habits/:id` (hard delete, `204 No Content`); refactored `APIClient` (a shared `perform()` under both `send` and a new `sendNoContent`) to support endpoints with no response body. Also closed out Story 03-04's stale open item (row-tap → edit navigation, actually finished back in 03-02). 52/52 backend e2e + 66/66 iOS XCTests, live-verified on-device.
- ✅ **Story 04-01 — View Today's Due Habits on Dashboard** ([log](docs/workflow/04-01-view-todays-due-habits.md)): first Epic 04 story — `GET /habits/due?date=` (local-time-safe date parsing, round-trip-validated) computes today's due habits dynamically from each habit's `repeat`/`selectedDays`; landed on the `WorkoutView` placeholder (the real Dashboard doesn't exist until Epic 06/08) with a row list + tappable empty-state link to the Habits tab, which needed `AppRootNavigation` to gain its first programmatic tab-switching. 58/58 backend e2e + 71/71 iOS XCTests, live-verified on-device.
- ✅ **Story 04-02 — Check Off / Un-check a Habit for Today** ([log](docs/workflow/04-02-check-off-habit.md)): habit-completions data model — `POST`/`DELETE /habits/:id/completions/:date` (today-only, idempotent-safe), `GET /habits/due` now merges real `isDone` state; also fixed Story 03-03's deferred cascade-delete and backfilled Story 03-02's deferred Criterion 4 test now that the collection exists. Separately, a full Dashboard redesign against a user-supplied `docs/ui/dashboard.html` reference — real Apple Health/Daily Habits content, static-but-flagged placeholders for everything Epic 06/08 still owns (workout card, sparklines, rings, calendar status), and all four tab-root headers now consistently bell-less. 71/71 backend e2e + 75/75 iOS XCTests, live-verified on-device.
- ✅ **Story 04-03 — End-of-Day Missed Habit Sweep & Streak Calculation** ([log](docs/workflow/04-03-end-of-day-missed-sweep-streaks.md)) — **Epic 04 (Daily Habit Tracking) now fully complete**: `HabitSweepService` (`@nestjs/schedule` midnight cron) writes a `Missed` entry for every due-but-incomplete habit, idempotent and never touching a `Done` entry or an off-day; `habit-streak.calculator.ts`/`HabitStreakService` compute real per-day-of-week-independent streaks (minimum-of-active-streaks display) in place of every `streak: 0` stub since Story 03-01; iOS gets the real value end-to-end plus an optimistic ±1 nudge and a per-row loading-spinner guard against a racing double-tap toggle. 80/80 backend e2e + 10/10 unit passing, backend live-verified against real MongoDB Atlas — iOS on-device XCTest run is still outstanding, blocked by an in-progress Xcode/Apple Developer team signing issue (see the workflow log's Follow-ups).
- ✅ **Epic 05 — Weekly Exercise Planning** (05-01 – 05-04): Exercise Planner — per-weekday plans, add from the Library, inline sets/reps/weight editing, delete. Live-verified.
- ✅ **Epic 06 — Workout Execution** (06-01 – 06-05): Dashboard workout card → Today's Exercise List (restyled to `docs/ui/excercise-list.html`), mark done, exercise detail, optional selfie (private R2 bucket, signed URLs), gated Complete Workout + Completion Summary. Live-verified.
- ⬜ **Epic 07 — Workout History** (07-01, 07-02): Workout Diary (Ledger) and Session Detail — built and tested; live check pending (needs a workout completed on an earlier day).
- ✅ **Epic 08 — Dashboard Widgets** (08-01 – 08-03): Apple Health stat cards (progress rings removed — redesign is post-MVP), weekly calendar strip, tappable days switching the workout card. Live-verified.
- ✅ **Epic 09 — Settings & Profile** (09-01 – 09-03): profile + avatar, Apple Health sync toggle, notifications permission screen. Live-verified.
- ✅ **Epic 10 — Habit Reminder Notifications** (10-01): on-device local notifications (switched from FCM). Live-verified.
- ✅ **Epic 11 — Weight Tracking** (11-01, 11-02, added after the original plan): daily weight log (one entry a day, today editable) and a 7D/30D weight trend chart on the Dashboard. Live-verified.
- ✅ **Production launch** (2026-09-29): API-key auth and a configurable server timezone; backend deployed to Render behind https://thryve.zyrozhq.com and the exercise catalog seeded; catch-up habit sweep triggered from the splash (the free plan sleeps); dev-only UI and logging compiled out of Release; app icon; iOS 1.0.0 distributed via Firebase App Distribution. See [Production](#production).
- ⬜ **Next:** live-check 07-01/07-02 once today's workout appears in the Workout Diary.

Open flags (see [step-12 log](docs/workflow/12-epics-stories-plan-restructure.md)'s Follow-ups for full detail):
1. Icon/brand-name inconsistencies in the Stitch source itself, undecided (lowest priority — cosmetic/consistency pass, not a product decision) — the one remaining spec-side item, now tracked as its own `docs/plan/todo.md` line.
2. A handful of smaller deferred spec items accumulated across steps 05–10 (backend/data-architecture questions, reseed mechanism, `equipments`/`sortPriority` fields, Settings' reserved-but-undesigned placeholder slots) — see each step's own Follow-ups; most will get resolved naturally as their corresponding stories are implemented.

Full history: [`docs/workflow/`](docs/workflow/) (one file per completed step, oldest-first index in its `README.md`).
- ✅ **Epic 17 — One-time Plans** ([17-01](docs/workflow/17-01-one-time-workout-plans.md) · [17-02](docs/workflow/17-02-plan-date-workout-ios.md) · [17-03](docs/workflow/17-03-one-time-habits.md) · [17-04](docs/workflow/17-04-make-it-recurring.md) · [17-05](docs/workflow/17-05-plan-dates-admin-skill.md), 2026-11-18): on top of the weekly plan, any **date** can have its own workout (it replaces that weekday's plan for that date; empty = rest day) and habits can be **One time** (due on one date, no streak, gone from the list once done or past). Plan from the Dashboard (PLAN), Today's list (EDIT TODAY'S PLAN), the admin **Calendar**, or `/recommend-exercise week`; Move to…, Reset to weekly plan and Make it recurring. Live-verified against the local backend; **not yet deployed** — ship the backend and a new iOS build together.
- ✅ **Epic 14 — Planner Enhancements** ([14-01](docs/workflow/14-01-clone-day-plan.md), 2026-11-25): **Clone from…** copies another weekday's exercises (sets, reps, weight) onto the end of the selected day, skipping ones it already has and hidden ones — on the iPhone planner and each admin day column. Not committed or deployed yet.
