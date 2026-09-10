# 10 — Progress Tab Settings Simplification

## What was done

Closed the last remaining screen-level gap from the original Step 00 pass: the Progress tab's home screen ("Performance & Settings" in the Stitch source) had always carried an empty, never-designed "Performance" section — present in the pulled source only as a code comment, with no actual charts/stats content behind it, despite the screen's own title promising performance metrics.

Rather than design new performance content to fill that gap (workout consistency, habit completion rates, weight progress, and HealthKit trend charts were all discussed as candidate directions), the user opted to **keep it simple** — drop the Performance section entirely rather than invent new scope. The screen is renamed **"Settings"** to match what it actually is now. The bottom-nav tab itself stays labeled **Progress** — only this one screen's own header changes.

## Affected files
- `docs/spec/idea.md` — Progress tab's home-screen bullet rewritten (renamed to "Settings," Performance section drop documented as a resolved gap, link into `spec.md`); sitemap and full-navigation mermaid diagrams' `ProgressHome` node label updated from "Performance and Settings" to "Settings"
- `docs/spec/spec.md` — new `## 10 — Progress Tab Settings Simplification` section; index updated
- `README.md` — Progress section: added this step; open flags updated
- `docs/workflow/README.md` — index updated with this step

## Changelog
- Rewrote the Progress tab home-screen bullet in `idea.md`: renamed "Settings," documented the Performance-section drop
- Updated both mermaid diagrams' `ProgressHome` node label
- Added `## 10 —` section to `docs/spec/spec.md`, with index entry
- Updated `README.md` Progress and open-flags sections
- Updated `docs/workflow/README.md` index

## Tests
`N/A` — spec/documentation step, no application code exists yet.

## Follow-ups

With this step, every tab (Workout, Habits, Library, Progress) has had its flagged gaps closed. Remaining open items across the whole spec:
1. Icon/brand-name inconsistencies in the Stitch source — lowest priority, cosmetic only.
2. **Reserved-but-undesigned placeholder slots** on the Settings screen (extra Tools/Data & Sync/Account items, including a commented-out "Log Out") — unchanged from the original pass, still not designed.
3. **Future performance content**, if ever wanted — would need its own fresh design pass against real data sources (Ledger, habit streaks, HealthKit), not attempted here since this step deliberately simplified rather than designed it.
4. Smaller deferred items from steps 05–09 (backend/data-architecture questions, reseed mechanism, `equipments`/`sortPriority` fields) — see each step's own Follow-ups.

**Next session:** with the full spec now mature across all four tabs, the natural next move is either the low-priority icon/brand-name cosmetic pass, or starting `docs/plan/build-plan.md` and the first real build step — NestJS backend scaffold + MongoDB Atlas + health-check, including a seed script for the Library dataset.
