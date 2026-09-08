# 00 — Design & Tech Stack

## What was done

This step covered product design and technical planning for **Thryve Habbit**, before any code was written.

1. **Rebrand.** The project's working name moved from "Kinetic Pulse" (the Stitch template's original name) → "Thryve Fitness" → its final name, **Thryve Habbit** — the name the actual splash-screen design renders.
2. **Screen-by-screen UX reconciliation.** `docs/spec/idea.md` started as a guess derived from a Stitch project sitemap. Ten screens were pulled from the live Stitch source (via the Stitch MCP tool, and directly via pasted HTML when the MCP tool returned stale cached content) and used to correct that guess against ground truth:
   - Splash Screen
   - Onboarding: Physical Baseline & Weight Goals (step 1/2)
   - Onboarding: Habit Protocol & Health Sync (step 2/2)
   - Dashboard (Workout tab home)
   - Today's Exercise List
   - Exercise Video Demo (shared detail screen)
   - Immersive Exercise Library (Library tab home)
   - Habits: Icon-Anchored List (Habits tab home)
   - Habits: Edit Existing (shared edit/create form)
   - Progress: Performance & Settings (Progress tab home)
   - Refined Monolith Planner (the weekly Exercise Planner)
   - Workout Ledger / History
3. **Diagrams added to `idea.md`:** a sitemap (information architecture tree), a full navigation map (launch flow + 4-tab bar + every confirmed screen), and two core-loop diagrams (workout: Plan → Dashboard → Today's List → Ledger; habit: configure ↔ daily check-in).
4. **Design system finalized.** `docs/standards/design-system.md` was overwritten with the Thryve Habbit ("Kinetic Pulse" internally in the source YAML, normalized to Thryve Habbit) design system — colors, typography, spacing, elevation, shapes, and component specs. This previously held an unrelated design system ("Atelier Archive") for a different, template project that doesn't apply here.
5. **Tech stack decided**, one area at a time by discussion — recorded in `idea.md`'s "Tech stack" section (see there for full rationale per choice): native iOS (Swift/SwiftUI) + native Android (Kotlin/Compose) clients, NestJS + TypeScript + MongoDB Atlas backend on a self-hosted VPS, REST + RFC 9457 API, no auth (single-user app), online-only with light caching, Cloudflare R2 for images, direct MP4 URL streaming for exercise videos, Firebase Cloud Messaging for push, one monorepo with top-level `ios/`/`android/`/`backend/` folders (Nx/pnpm scoped to `backend/` only), manual signing + Firebase App Distribution, no crash reporting/analytics yet.
6. **`AGENTS.md` rewritten** for Thryve Habbit's actual current state (the previous content described a different, never-built "Digital Closet" project whose referenced files — `digital-wardrobe-spec.md`, `digital-wardrobe-build-plan.md`, `apps/`, `docs/design/` — don't exist in this repo). Updated product context, engineering standards, tech stack table, and file paths (`backend/` instead of `apps/backend/`) to match.
7. **`CLAUDE.md` fixed to be a real symlink** to `AGENTS.md`. It was previously a plain file with duplicated (and by then stale) content, despite a note claiming it was a symlink — replaced with an actual `ln -s AGENTS.md CLAUDE.md` so edits to one now always show up in the other, with no risk of drift.

## Affected files
- `docs/spec/idea.md` — extensively rewritten and expanded (rebrand, 10 screens reconciled against Stitch source, 4 diagrams added, tech stack table added)
- `docs/standards/design-system.md` — overwritten (was "Atelier Archive" for an unrelated project; now the Thryve Habbit system)
- `AGENTS.md` — rewritten for Thryve Habbit's actual project state
- `CLAUDE.md` — changed from a plain file to a real symlink (`-> AGENTS.md`)
- `docs/workflow/README.md` — created (this template)
- `docs/workflow/00-design-and-tech-stack.md` — created (this entry)

## Changelog
- Renamed project: Kinetic Pulse → Thryve Fitness → Thryve Habbit
- Documented app launch flow (first-launch onboarding vs. every-launch straight-to-dashboard) and the 4-tab navigation (Workout / Habits / Library / Progress)
- Reconciled all 5 "Gym / Workout Tracking" pillar screens, both Habit Tracking screens, both Onboarding screens, the Progress & Settings screen, and the Splash screen against live Stitch source
- Corrected several original guesses along the way: onboarding step order was reversed; the Habits list turned out to be a manage-only screen (no check-in control) with check-in living on the Dashboard instead; "Add to Current Workout" turned out to be a controlled/conditional CTA shared between two entry points, not a design inconsistency
- Flagged, rather than guessed at, several real gaps: the habit-selection picker on the Habit Protocol & Health Sync onboarding screen renders empty in source; the workout-complete + selfie flow has no designed screen yet; stat-schema and icon/brand-name inconsistencies across screens
- Added a Sitemap, a full Navigation Map, and Workout/Habit loop diagrams (Mermaid) to `idea.md`
- Decided the full tech stack via 13 sequential discussion points
- Rewrote `AGENTS.md` and fixed the `CLAUDE.md` symlink

## Tests
`N/A` — this was a design and planning step; no application code was written.

## Follow-ups
- **Habit Protocol & Health Sync onboarding screen** — the habit-selection picker UI is unconfirmed (renders empty in the pulled source); needs a re-pull from Stitch or a design decision on the actual habit options offered.
- **Workout-complete flow** — marking a full workout complete + the selfie capture UX has no designed screen yet (Today's Exercise List has a header Selfie button and per-exercise Done toggles, but no "workout finished" summary/confirmation screen).
- **Icon/brand-name inconsistencies** in the Stitch source itself (documented in `idea.md`'s "Brand-name inconsistency" and "Bottom tab bar also drifts" sections) — worth a consistency pass in the actual Stitch project, independent of this repo's docs.
- **No formal feature spec yet** — `docs/spec/idea.md` is currently the sole source of truth. `docs/prompts/spec-plan.md` describes the process for turning a formal spec into a chunked build plan (`docs/plan/`); that hasn't been run yet since there's no formal spec to plan from.
- **`docs/plan/thryve-habbit-build-plan.md` doesn't exist yet** — `AGENTS.md`'s TDD workflow and `/preheat` depend on it for session resume context. Create it once implementation actually starts (first candidate: backend scaffold — NestJS app skeleton + MongoDB Atlas connection + health-check endpoint).
- **Native app TDD conventions** (XCTest/Swift Testing for iOS, JUnit/Espresso for Android) aren't formalized anywhere yet — only the backend's TDD cycle is documented in `AGENTS.md`.
