# 06 — Workout Tab: Dashboard & Today's List Refinements

## What was done

Ran a gap-closing pass over the Workout tab (user-requested, going tab-by-tab rather than a single named flow) against the items flagged after step 05: Dashboard's "VIEW WORKOUTS presumably opens Today's Exercise List," and Today's Exercise List's "tapping a card presumably still opens its detail page... isn't confirmed." Worked through each in order:

- **VIEW WORKOUTS confirmed as the sole entry point** into Today's Exercise List — tapping elsewhere on the Current Workout CTA card does nothing.
- **Exercise card tap zones resolved**, closing the source's "buggy done-toggle script on card click" ambiguity: the MARK AS DONE/DONE pill toggles completion only; tapping anywhere else on the card opens Exercise Video Demo. Two distinct zones, no overlap.
- **DONE is reversible** — tapping the pill again un-marks it, any number of times, same day. This is a "good to have," per the user.
- That reversibility raised a follow-on question, resolved in the same pass: **COMPLETE WORKOUT re-disables** if any exercise gets un-marked after all were DONE, and **Today's Exercise List stays fully editable all day** (even after the workout was already completed once) — it only locks once the day rolls over, at which point Session Detail's existing "read-only" rule applies. Re-completing after edits **updates the same day's Ledger/Session Detail entry in place**, never creating a duplicate — a calendar day is always exactly one session.
- A tangent into "what data source do the Dashboard's habit/metric modules use" surfaced two real gaps: the Progress bento's ring mapping was never defined, and Apple Health is iOS-only with no Android equivalent addressed anywhere. Resolved:
  - **Progress bento rings**: cyan = Steps, volt-green = Calories Burned, pink = Active Minutes — all HealthKit metrics, the same data source as the existing Steps/Calories stat cards (assistant's proposal, confirmed by user).
  - **Scope decision: iOS-only build focus for now.** Android's Health Connect equivalent is deferred rather than designed — this closes the cross-platform gap without inventing new scope. Recorded in `README.md`'s and `idea.md`'s Tech Stack (Android marked deferred, not removed from the eventual plan).
- Two items were deliberately **not** resolved this pass and flagged as follow-ups instead: whether synced HealthKit data gets persisted in the backend vs. read live (a backend/data-architecture question, premature before backend design starts), and the exact end-of-day boundary (assumed local device midnight).

## Affected files
- `docs/spec/idea.md` — Dashboard bullet rewritten (Progress bento ring mapping + iOS-only scope note, VIEW WORKOUTS sole-entry-point confirmation, Daily Habits preview note relocated to step 07's changes); Today's Exercise List bullet rewritten (tap zones, reversibility, same-day editability) and its now-resolved "card tap presumably..." line removed; Complete Workout bullet rewritten (re-gating, update-in-place Ledger semantics); Tech stack table's Mobile client row annotated with the iOS-only scope decision
- `docs/spec/spec.md` — new `## 06 — Workout Tab: Dashboard & Today's List Refinements` section; index updated
- `README.md` — Tech Stack table's iOS/Android rows annotated (current focus / deferred); Progress section: added this step; open flags updated
- `docs/workflow/README.md` — index updated with this step

## Changelog
- Rewrote Dashboard's Progress bento bullet with the ring-to-metric mapping and the iOS-only scope decision
- Confirmed and documented VIEW WORKOUTS as Today's Exercise List's sole entry point
- Rewrote Today's Exercise List's exercise-card bullet with tap-zone and reversibility rules; removed the now-resolved "card tap presumably opens detail" line
- Rewrote the Complete Workout bullet with re-gating and Ledger update-in-place behavior
- Added `## 06 —` section to `docs/spec/spec.md`, with index entry
- Annotated `README.md` and `idea.md`'s Tech Stack tables with the iOS-only scope decision
- Updated `README.md` Progress and open-flags sections
- Updated `docs/workflow/README.md` index

## Tests
`N/A` — spec/documentation step, no application code exists yet.

## Follow-ups

- **Whether synced HealthKit data persists in the backend** (for historical display) vs. being read live each request — a backend/data-architecture question, deferred until backend design actually starts.
- **End-of-day boundary** for when "today's" editability closes — assumed local device midnight, not explicitly confirmed; worth double-checking at implementation time.
- Continuing the Habits/Library/Workout gap-closing pass: this step's Dashboard tangent led straight into the Habits tab (see step 07's own log) — Habits still has its icon-picker mismatch, colored underline bar, DELETE HABIT visibility, and empty-state gaps open.
