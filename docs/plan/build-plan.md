# Build Plan

Chunked implementation steps for Thryve Habbit, derived from `docs/spec/idea.md` (screen-by-screen source of truth) and `docs/spec/spec.md` (formal per-flow specs, steps 03–10). Each backend step follows `AGENTS.md`'s TDD cycle exactly — tests first, red, implement, green, full suite, user confirmation, workflow log, this file updated, commit only when asked.

Per `README.md`'s Tech Stack: **iOS-only build focus for now** (Android deferred, not scoped below). Backend steps come first since the iOS client depends on the API; iOS steps are listed at a high level for visibility and get their own detailed chunking once backend is far enough along (the iOS TDD cycle itself isn't formally defined yet — see `docs/standards/ios.md`'s note).

Step numbering continues the same sequence used in `docs/workflow/` (00–10 were spec-only steps; 11 is this plan's own creation — see `docs/workflow/11-build-plan-created.md`). The Todo List below starts at 12.

## Execution Status

- **Current:** none — plan just created, no build step started yet
- **Completed:** 00–11 (spec work + this plan's creation — see `docs/workflow/` for the full log index)
- **Next:** 12 — Backend App Scaffold

## Todo List

### Backend Foundation

- [ ] **12 — Backend App Scaffold.** Nx workspace init (`pnpm install`, `nx.json`, `tsconfig.base.json` with the `@shared-types` alias), `backend/` app via `nx g @nx/nest:app`, `packages/shared-types` skeleton. Core infra per `docs/standards/backend.md`: `core/config` (typed config + env validation schema), `core/database` (Mongoose connection to MongoDB Atlas, `.env`/`.env.example`/`.env.test`), `core/exceptions` (RFC 9457 exception filter), `core/interceptors` (`{ data }`/`{ data, meta }` response wrapper), `core/middleware` (request-ID). Global `ValidationPipe({ whitelist: true })`. A `/health` endpoint (`@nestjs/terminus`, DB connectivity check) is this step's one real endpoint — e2e-tested first per the TDD cycle. `docs/spec/design-system.md`/`idea.md` not directly relevant to this step (no UI yet).

- [ ] **13 — Exercise Library Module (read-only).** Schema from the real dataset shape (`dataset/massaged_excersise.json`): `name`, `imageUrl`, `videoUrl` (optional), `equipments[]`, `bodyParts[]`, `exerciseType` (`weight_reps`/`duration`/`distance_duration`), `targetMuscles[]` (optional), `synergistMuscles[]`, `relatedExercises[]` (stored, unused by any endpoint yet per spec step 09), `sortPriority`. A seed script (`backend/src/scripts/seed-exercises.ts`) imports all 5,125 records from `dataset/` — reseedable, not a live sync. Repository/service/controller: `GET /exercises` (filter by `bodyPart`, search by name, paginated, `All` = no filter), `GET /exercises/:id`. Response DTO omits Description/Instructions/Key Tips entirely (spec step 09 — 0% populated in source data) and omits `videoUrl`/`targetMuscles` fields when absent rather than nulling them. No auth, no write endpoints — this catalog is seed-only per spec step 09.

- [ ] **14 — Exercise Planner Module.** Weekly plan schema: one document per weekday (`M`–`Su`) holding an ordered list of `{ exerciseId, sets, reps, weight, addedAt }`. Endpoints: `GET /planner/:day`, `POST /planner/:day/exercises` (append at end with placeholder values 3/10/—, rejects duplicates — spec step 04), `PATCH /planner/:day/exercises/:entryId` (inline Sets/Reps/Weight edit), `DELETE /planner/:day/exercises/:entryId`. No exercise-type filtering on add (spec step 09 — `duration`/`distance_duration` exercises stay equally addable).

- [ ] **15 — Today's Exercise List & Workout Session Module.** Derives today's session from the Planner's entry for the current weekday. Per-exercise DONE toggle, reversible (`PATCH`, idempotent), same-day editable including after completion (spec step 06). `POST /workout-sessions/today/complete` gated on every exercise DONE — writes/updates **one Ledger entry per calendar day**, never a duplicate (spec step 06's update-in-place rule). Session becomes read-only once the day rolls over — likely a scheduled boundary check rather than per-request date math; flag as a design decision to confirm at implementation time (spec step 06's open question on the exact end-of-day boundary).

- [ ] **16 — Selfie Upload.** Cloudflare R2 integration (per `README.md`'s Tech Stack) for the one-selfie-per-session flow (spec step 03) — upload replaces any existing selfie for that session, attached to the Workout Session Module's today/session record from step 15.

- [ ] **17 — Workout Ledger & Session Detail.** `GET /workout-sessions` (paginated, "Load Previous Logs" — date-range filterable), `GET /workout-sessions/:id` (read-only recap: selfie + Exercise Count, spec step 03). Past sessions read directly from stored records, never recomputed.

- [ ] **18 — Habits CRUD Module.** Schema: `name`, `icon` (6-option enum incl. pill — spec step 08), `repeat` (`daily`/`specificDays`), `selectedDays[]` (only for `specificDays`, ≥1 required), `timeOfDay`, `remindersEnabled`, `remindBeforeMinutes`. **Deletion is a full, irreversible hard delete** (spec step 08 — confirm this against `docs/standards/backend.md`'s soft-delete-by-default convention as a deliberate, documented exception) with a confirmation step enforced client-side. `POST/GET/PATCH/DELETE /habits`.

- [ ] **19 — Habit Daily Tracking Module.** The core data model from spec step 07: `GET /habits/due?date=` computes the due list **dynamically from config** for today/future dates (no pre-materialization); a completion-entry collection (`habitId`, `date`, `status: done|missed`) is written to **only on actual completion** (`POST`/`DELETE /habits/:id/completions/:date`, reversible same-day); past dates are read directly from stored entries, **never recomputed**; a scheduled end-of-day sweep (`@nestjs/schedule`) writes `missed` entries for every due-but-incomplete habit, finalizing that day's record. Streaks computed **independently per selected day** for `specificDays` habits; the Habits-list response exposes the **minimum** of the active per-day streaks as the single displayed number (spec step 08).

- [ ] **20 — User Profile & Onboarding Module.** Single-user, no-auth — effectively one implicit profile document. Physical Baseline capture (current/goal weight, height, body fat, unit preference, live CUT/BULK/MAINTENANCE label), profile edit (name, avatar photo via Cloudflare R2). Health Sync's on/off state and HealthKit data itself live on-device (iOS/HealthKit) — confirm during step 20 whether any of it needs backend persistence at all, or stays device-local (flagged open in spec steps 05/06).

- [ ] **21 — Push Notifications.** Firebase Cloud Messaging wiring — device token registration, scheduled dispatch tied to each habit's `timeOfDay` + `remindBeforeMinutes` (only when `remindersEnabled`).

### iOS Client (high-level — detailed chunking once backend is far enough along)

- [ ] **22+ — iOS App Scaffold & Screens.** SwiftUI project setup, MVVM base (`docs/standards/ios.md`), networking layer against the backend's REST API, then screen-by-screen implementation following `docs/spec/idea.md`'s sitemap: Splash → Onboarding → Dashboard → Today's Exercise List → Completion Summary → Library/Exercise Video Demo → Habits → Planner → Ledger/Session Detail → Settings. Exact step breakdown deferred until backend steps 12–21 are further along.

### Deferred / Lower Priority

- [ ] **Icon/brand-name consistency pass** — cosmetic only, no functional impact; can happen any time, not blocking.
- [ ] **Android client** — out of scope per the current iOS-only focus decision (spec step 06); revisit if/when scope changes.
