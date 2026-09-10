# 12 — Epics/Stories/Tasks Plan Restructure

## What was done

The user asked for a full project-management breakdown — epics from scaffolding/tooling/base through every module to the end of project scope, stories under each epic (one md file per epic linking its stories), each story a "frontend functional story" with Backend/Testing/Migration tasks embedded in the same file, and a `todo.md` tracking execution order and progress. A story is only "done" when its functionality is actually working on the live app.

Before generating anything, flagged a real structural conflict: `docs/plan/build-plan.md` (created last step, step 11) and `AGENTS.md`'s TDD workflow already reference it directly. Asked the user whether the new system should replace it or coexist — **user chose replace**. Also flagged that `docs/prompts/epic.md` and `docs/prompts/story.md` were byte-identical (both the same "User Story" template, no distinct epic-level template existed) — designed a proper epic template rather than reusing the story one verbatim.

Read every doc in `docs/` (idea.md, spec.md, all workflow logs, the standards) to derive the breakdown, then:

- **Removed** `docs/plan/build-plan.md`.
- **Rewrote** `docs/prompts/epic.md` as a real epic template (Goal/Overview/Scope/Stories-links/Definition-of-Done/Out-of-Scope) and `docs/prompts/story.md` to add the required **Tasks** section (Backend/iOS/Testing/Migration) alongside the existing As-a/I-want-to/So-that + Acceptance Criteria structure.
- **Created 11 epics** (`docs/plan/epics/epic-00-foundation-tooling.md` through `epic-10-push-notifications.md`), ordered to match a natural build + user-journey sequence: Foundation & Tooling → Onboarding → Exercise Library Foundation → Habit Management → Daily Habit Tracking → Weekly Exercise Planning → Workout Execution → Workout History → Dashboard Health & Progress Widgets → Settings & Profile → Push Notifications.
- **Created 34 stories** (`docs/plan/stories/story-<epic>-<n>-<slug>.md`), each a vertical slice — user story, acceptance criteria referencing the exact spec decision it implements (`docs/spec/idea.md`/`docs/spec/spec.md` anchors), API endpoints, dependencies on other stories, and Backend/iOS/Testing/Migration tasks all in one file. Epic 00's foundation stories are framed as developer-facing (no live-app user flow exists yet to write an end-user story against) — a deliberate, noted adaptation of the template for infra-only work.
- **Created `docs/plan/todo.md`** — Execution Status (Current/Completed/Next, mirroring `build-plan.md`'s old pattern but at story granularity), a per-epic progress table (0/11 epics, 0/34 stories initially), and the full execution-ordered checklist linking every epic and story.
- **Updated `AGENTS.md`**: TDD workflow step 8 now points at `todo.md` + the story's own file instead of `build-plan.md`; the `/preheat`/`/tdd` command descriptions and the "Project Structure — Memory & Docs" section updated to match.
- **Updated `README.md`**: Project Structure list, Documentation table, Progress section, and open flags all repointed from `build-plan.md` to `todo.md`/`epics/`/`stories/`.

## Affected files
- `docs/plan/build-plan.md` — **removed**, superseded by this restructure
- `docs/plan/todo.md` — **new**: execution-order + progress tracker
- `docs/plan/epics/epic-00-*.md` through `epic-10-*.md` — **new**: 11 epic files
- `docs/plan/stories/story-*.md` — **new**: 34 story files
- `docs/prompts/epic.md` — rewritten as a real epic template (was a duplicate of `story.md`)
- `docs/prompts/story.md` — Tasks section added
- `AGENTS.md` (symlinked `CLAUDE.md`) — TDD workflow step 8, `/preheat`/`/tdd` descriptions, Project Structure section updated to reference the new plan structure
- `README.md` — Project Structure, Documentation table, Progress section, open flags updated
- `docs/workflow/README.md` — index updated with this step

## Changelog
- Removed `docs/plan/build-plan.md`
- Rewrote `docs/prompts/epic.md` and `docs/prompts/story.md`
- Created 11 epic files under `docs/plan/epics/`
- Created 34 story files under `docs/plan/stories/`
- Created `docs/plan/todo.md`
- Updated `AGENTS.md`'s TDD workflow, slash-command descriptions, and Project Structure section
- Updated `README.md`'s Project Structure, Documentation table, Progress, and open-flags sections
- Updated `docs/workflow/README.md` index

## Tests
`N/A` — planning artifact, no application code written yet.

## Follow-ups

- **Story 00-01 is next** — per `AGENTS.md`'s TDD cycle, once implementation actually starts.
- **Epic 00's stories are developer-facing by necessity** (no live-app UI exists yet to frame an end-user story against) — a deliberate template adaptation, worth keeping in mind if a future session audits story consistency.
- Several stories note open questions inherited from the spec (end-of-day boundary/timezone, HealthKit server-persistence-vs-live-read, reseed mechanism) as **Technical Notes** rather than blocking Acceptance Criteria — resolve each at that story's own implementation time, not before.
- `.claude/settings.json`'s `apps/backend`/`apps/mobile` permission-path fix (open since step 01) should be resolved before or during Story 00-01.
- As stories complete, `docs/plan/todo.md`'s progress table and Execution Status need updating alongside each story's own checkbox — per `AGENTS.md`'s TDD workflow step 8, now pointing here instead of the old `build-plan.md`.
