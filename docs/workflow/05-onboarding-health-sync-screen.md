# 05 — Onboarding Health Sync Screen

## What was done

Ran `docs/prompts/idea-spec.md`'s "ask one question at a time" interview process against the next flagged gap from step 04's Follow-ups: the onboarding **Habit Protocol & Health Sync** screen (Step 02/02), whose habit-picker section had unconfirmed content (script referenced selectable habit cards, an "N Selected" counter, and an "Activate Protocol" CTA, but the actual card markup was missing from the Stitch source). Worked through the flow one product decision at a time:

- **Habits start empty** — there's no pre-built catalog to pick from at onboarding time. The user creates their first habit later via the Habits tab's own `+` → Edit Existing (create mode) flow (already confirmed elsewhere in `idea.md`). This single decision resolves the entire gap: the habit-picker section doesn't belong on this screen at all.
- The habit-picker section (cards, counter, "Activate Protocol" CTA) is **dropped entirely**. The screen now contains only the **Apple Health Integration** card + the standard Skip/Continue footer.
- Since the screen's content is now purely health-sync, its chrome was renamed to match: title **"Health Sync"** (was "Habit Architecture"), eyebrow **`STAGE 02 // SYNC PROTOCOL`** (was `Thryve Habbit` / `STEP 02/02` / `SETUP PHASE`) — mirroring Step 01's `STAGE 01 // METRIC PROTOCOL` pattern. User explicitly confirmed the Stitch source is reference-only here, not a constraint — free to rename as needed.
- Turning the Auto-Sync toggle on plays a brief **syncing animation** before settling to on, reusing the feel of the removed CTA's `Syncing...` → `Protocol Activated!` transition.
- Apple Health permission denial/unavailability is a **non-blocking non-event**: Continue proceeds regardless, sync just stays off, recoverable later via the Progress tab's already-documented Data & Sync toggle.

## Affected files
- `docs/spec/idea.md` — Onboarding Step 02/02 bullet fully rewritten (renamed screen, dropped habit-picker, sync-animation + permission-denial behavior added, linked into `spec.md`); launch-flow one-liner and both mermaid diagrams' `OB2` node label updated from "Habit Protocol and Health Sync" to "Health Sync"; the now-resolved "still to confirm: habit protocol selection card styling" note in the Design language section rewritten to point at the resolution instead
- `docs/spec/spec.md` — new `## 05 — Onboarding Health Sync Screen` section (Overview/Entry points/Preconditions/Flow/UI states/Edge cases/Acceptance criteria/Out of scope); index updated
- `README.md` — Progress section: added this step; open flags list: removed the now-resolved Habit Protocol picker flag, leaving only the icon/brand-name cosmetic flag
- `docs/workflow/README.md` — index updated with this step

## Changelog
- Rewrote onboarding Step 02/02's bullet in `idea.md` — dropped habit-picker section, renamed screen ("Health Sync" / `STAGE 02 // SYNC PROTOCOL`), added sync-animation and permission-denial behavior
- Updated the launch-flow summary line and both mermaid diagrams' `OB2` node label to match the rename
- Resolved the "still to confirm: habit protocol selection card styling" open note in the Design language section
- Added `## 05 — Onboarding Health Sync Screen` to `docs/spec/spec.md`, with index entry
- Updated `README.md` Progress and open-flags sections
- Updated `docs/workflow/README.md` index

## Tests
`N/A` — spec/documentation step, no application code exists yet.

## Follow-ups

**Next session:** the user asked to move on to a broader discussion of the **Habits, Library, and Workout tabs** next — not necessarily another single-flow `idea-spec.md` interview like steps 03–05, but an open discussion, so come in ready to scope what's actually being asked (gaps to close vs. a general review) rather than assuming the same format.

Smaller open items surfaced but not resolved this pass:
- **Metric mirror grid's off/unsynced empty state** (Health Sync screen) — exact placeholder visuals not specified.
- **Habits tab empty state** — what the Icon-Anchored List shows with zero habits (which is now the actual first-run state, given this step's decision) isn't specified anywhere yet. Given this step just made the empty-habits state the universal first-run experience, this is now a more load-bearing gap than before and worth prioritizing early in the Habits-tab discussion.
- Icon/brand-name inconsistencies in the Stitch source — still the one remaining flagged item from the original open-flags list, still lowest priority/cosmetic.
