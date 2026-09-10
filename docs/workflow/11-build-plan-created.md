# 11 — Build Plan Created

## What was done

Created `docs/plan/build-plan.md` — the build plan, Todo List, and Execution Status block that `AGENTS.md` and `README.md` have referenced as "not yet created" since step 00. This is the first step that isn't spec/documentation work in the product sense; it's the planning artifact that turns the now-mature spec (steps 00–10, covering all four tabs plus onboarding) into a chunked, trackable implementation sequence.

Grounded the plan in the actual engineering standards (`docs/standards/backend.md`, `api.md`, `monorepo.md`) rather than inventing structure from scratch — read all three before drafting. Chunked backend work into 10 steps (12–21), one NestJS module (or tightly related pair) per step, each following `AGENTS.md`'s TDD cycle:

12. Backend App Scaffold (NestJS skeleton, MongoDB Atlas, `/health`, RFC 9457, response envelope)
13. Exercise Library Module (read-only, seeded from `dataset/`)
14. Exercise Planner Module
15. Today's Exercise List & Workout Session Module
16. Selfie Upload (Cloudflare R2)
17. Workout Ledger & Session Detail
18. Habits CRUD Module
19. Habit Daily Tracking Module (the step 07 data model — dynamic due-list, completion-only writes, end-of-day sweep, per-day streaks)
20. User Profile & Onboarding Module
21. Push Notifications (FCM)

Ordered backend-first (iOS depends on the API) and roughly by dependency (Exercises before Planner before Today's List before Ledger; Habits CRUD before Habit Daily Tracking). iOS work is listed as a single high-level placeholder (22+) rather than chunked in detail — the iOS TDD cycle itself isn't formally defined yet (`docs/standards/ios.md` notes this), so detailed iOS chunking is deferred until backend is far enough along to actually build screens against.

Each backend step's description cross-references the specific spec-step decision it implements (e.g. step 18's hard-delete note flags a deliberate deviation from `docs/standards/backend.md`'s soft-delete-by-default convention, sourced from spec step 08's "deletion is a full, irreversible removal" decision) — so nothing gets re-derived from scratch when that step's TDD cycle actually starts.

Also surfaced one thing worth resolving before/during step 12: `.claude/settings.json`'s `apps/backend`/`apps/mobile` permission-path mismatch, flagged back in step 01 but never fixed — it directly affects backend work now that backend work is imminent.

## Affected files
- `docs/plan/build-plan.md` — **new**: Execution Status block, Todo List (steps 12–21 backend, 22+ iOS placeholder, deferred/lower-priority items)
- `README.md` — Progress section: added this step, updated "Next candidate" to name step 12 specifically; open flags updated (framed as spec-side flags, since implementation is now the active track)
- `docs/workflow/README.md` — index updated with this step

## Changelog
- Read `docs/standards/backend.md`, `api.md`, `monorepo.md` to ground the plan in real conventions
- Created `docs/plan/build-plan.md` with Execution Status and a 10-step backend Todo List + iOS placeholder
- Renumbered so this step itself occupies 11, keeping the Todo List's first real build step cleanly at 12
- Updated `README.md` Progress and open-flags sections
- Updated `docs/workflow/README.md` index

## Tests
`N/A` — planning artifact, no application code written yet.

## Follow-ups

- **`.claude/settings.json`'s permission-path fix** (step-01 Follow-up, still open) — resolve before or during step 12, since backend work is starting now.
- **Step 12 is next** — per `AGENTS.md`'s TDD cycle: read the relevant `idea.md`/`spec.md` sections (already done, cross-referenced in the build plan), write failing e2e tests for `/health` first, confirm red, implement, confirm green, get user confirmation, log, update the build plan's checkbox + Execution Status, commit only when asked.
- The build plan's per-step descriptions are deliberately not exhaustive DTO/schema specs — full detail gets fleshed out at the start of each step's own TDD cycle, matching how the product spec itself was built incrementally rather than all at once.
