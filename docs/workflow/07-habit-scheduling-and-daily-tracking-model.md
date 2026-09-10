# 07 — Habit Scheduling & Daily Tracking Model

## What was done

A question about the Dashboard's Daily Habits preview module's data source (raised while closing out step 06) led into a full redesign of habit scheduling and the underlying daily-tracking model — a substantially bigger scope than a single UI gap:

- **Dashboard's Daily Habits preview is not a capped 1–2 item preview** (despite how the Stitch source visually rendered it) — it's the **complete list of today's due habits**, which could be 0, 2, or 10 depending on what's configured. This directly motivated defining how "due today" actually gets computed.
- **Schedule field redesigned**: the original Daily/Weekly/Monthly frequency selector couldn't actually express "Monday, Wednesday, and Friday" — it was a frequency label, not a day picker. Replaced with **Repeat: Daily or Specific Days** (Monthly dropped from scope per the user — "no need of monthly for now"). Specific Days shows a day-of-week multi-select chip row (M/T/W/T/F/S/S, reusing the Exercise Planner's chip style), letting the user pick any combination of one or more days — a single day covers "once a week," several days covers patterns like Mon/Wed/Fri.
- **Data model defined end-to-end**, per the user's explicit description:
  - Today/future dates: the due-habit list is **computed dynamically at request time** from each habit's config, never pre-materialized.
  - A **database entry is written only on actual completion** — nothing is written just for being scheduled/pending.
  - **Past dates are read directly from stored entries**, never recomputed from the current config (so a later schedule edit never rewrites history).
  - An **end-of-day sweep** writes a "missed" entry for every habit that was due that day with no completion — this is what actually finalizes a day's history and is the real mechanism behind a broken streak, not a client-side inference.
- **Streak semantics for Specific Days habits**: a habit spanning multiple days (e.g. Mon/Wed/Fri) is genuinely **3 independent tracked occurrences** — missing Wednesday only resets Wednesday's streak, Monday's and Friday's are untouched — even though it's one config with one Habits-tab row and one edit form ("no connection to all the 3," per the user, "when we edit it, we still edit it as a group of 3"). The combined row's single `STREAK: N DAYS` number shows the **minimum** of the active per-day streaks — this specific display choice was the assistant's own call (user said "continue" rather than picking one of the offered options), flagged clearly in the spec as revisitable.

## Affected files
- `docs/spec/idea.md` — Habits tab's Icon-Anchored List bullet updated (one-row-per-config rule, min-of-streaks display, schedule-line wording for Specific Days); Edit Existing's Schedule field bullet fully rewritten (Repeat: Daily/Specific Days, Monthly dropped); Dashboard's Daily Habits preview bullet rewritten (full due-list, not capped) — done together with step 06's Dashboard edits in the same file pass
- `docs/spec/spec.md` — new `## 07 — Habit Scheduling & Daily Tracking Model` section; index updated
- `README.md` — Progress section: added this step; open flags updated to reflect remaining Habits-tab gaps
- `docs/workflow/README.md` — index updated with this step

## Changelog
- Rewrote Edit Existing's Schedule field: Repeat (Daily/Specific Days multi-select), Monthly dropped
- Rewrote the Icon-Anchored List bullet: one row per config regardless of day count, min-of-streaks display rule
- Rewrote the Dashboard's Daily Habits preview bullet: full due-list (0–N), not a capped preview
- Added `## 07 —` section to `docs/spec/spec.md` (Overview/Entry points/Preconditions/Flow/UI states/Edge cases/Acceptance criteria/Out of scope), with index entry
- Updated `README.md` Progress and open-flags sections
- Updated `docs/workflow/README.md` index

## Tests
`N/A` — spec/documentation step, no application code exists yet.

## Follow-ups

**Next session — continuing the Habits tab gap-closing pass** (per the user's "close remaining gaps" direction from before this step):
1. **Icon picker mismatch** — Edit Existing's 5-option icon picker (water drop, flame, dumbbell, meditating figure, book) is missing the 6th icon ("pill," used by "Vitamin Intake" on the list) — still open.
2. **Colored underline bar** on each Icon-Anchored List row — meaning still unconfirmed, possibly just decorative.
3. **Habits tab empty state** — now more load-bearing than before (per step 05, habits start empty as the universal first-run state) — what the Icon-Anchored List and the Dashboard's Daily Habits preview actually show with zero habits configured is still unspecified.
4. **DELETE HABIT's edit-mode-only visibility** — "presumably" only shown in edit mode; worth an explicit confirmation.

Also flagged, not addressed this pass:
- **Streak display alternative to min-of-streaks** — this was the assistant's own call, not an explicit product decision; revisit if a different representation is wanted (e.g. per-day mini-badges instead of one combined number).
- **End-of-day sweep's implementation mechanism and exact timing** (cron vs. lazy on-open evaluation, timezone boundary) — a backend implementation detail, not decided here.
- **Missed-day visual treatment** — whether a missed day shows any distinct indicator anywhere (vs. only silently affecting the streak number) wasn't addressed.
