# 03 — Workout Completion & Selfie Spec

## What was done

Ran `docs/prompts/idea-spec.md`'s "ask one question at a time" interview process against the one flagged gap in `idea.md` with zero designed screen: the workout-complete + selfie-capture flow (Today's Exercise List had a reserved-but-empty floating-button container, and a header Selfie action with no defined behavior). Worked through the flow one product decision at a time:

- **Selfie capture is optional**, available any time during the session (not gated on exercise completion). Tapping the header button opens the camera, then a preview step (retake/confirm) before it's attached. Only one selfie per session — tapping again re-opens the camera and replaces it. If none is taken, nothing downstream mentions or prompts for it.
- **Complete Workout** CTA (the previously-empty floating button) is disabled/hidden until every exercise is marked DONE.
- Tapping it opens a new **Workout Completion Summary** screen (not sourced from Stitch — designed fresh in this pass): shows the session's stat(s) plus the selfie large if one was taken; a single Done action logs the session and goes to the Workout Ledger.
- Tapping a Workout Ledger row (new behavior — the row previously had no confirmed tap target) opens a new **Workout Session Detail** screen: selfie + the same stat(s), read-only, no edit/delete after logging.

Along the way, resolving what the completion summary/Ledger should actually show as "stats" surfaced a real inconsistency: the Ledger's already-documented 3-stat schema (Duration / Total Weight Moved / Exercise Count for strength; Duration / Avg Heart Rate / Calories Burned for cardio) assumed data nothing in the app actually captures — "MARK AS DONE" is a simple toggle against the *planned* Sets/Reps/Target, not an actual-performance logger, and there's no cardio-type Today's-List flow anywhere in the doc. Per product decision: **Duration and Total Weight Moved are dropped**, and **cardio-type sessions are out of scope** until a real cardio execution flow and data source exist. **Exercise Count** is the one stat that survives (it's just the length of the completed plan, no extra tracking needed).

Also asked whether other modules needed the same treatment before wrapping up. Library itself is in good shape (confirmed screens, its one context-dependent CTA already resolved), but the Exercise Planner's "+" button → Library add-exercise flow is unconfirmed/undesigned — deferred to a future step per user's choice to write up the current flow first.

## Affected files
- `docs/spec/idea.md` — sitemap and full-navigation mermaid diagrams updated (new Completion Summary / Session Detail nodes); Today's Exercise List bullet rewritten (selfie behavior, Complete Workout CTA); new Workout Completion Summary and Workout Session Detail bullets added; Workout Ledger bullet revised (single Exercise Count stat, tap-to-detail) with a scope-decision callout explaining the dropped stats/cardio deferral; workout core-loop mermaid diagram updated
- `README.md` — Progress section: added this step; open flags list: removed the now-resolved selfie/completion flag, added the newly-surfaced Planner→Library flag
- `docs/workflow/README.md` — index updated with this step

## Changelog
- Updated `idea.md`'s sitemap + full-navigation diagrams with Completion Summary and Session Detail nodes
- Rewrote Today's Exercise List's selfie/Complete-Workout behavior in `idea.md`
- Added Workout Completion Summary and Workout Session Detail screen descriptions to `idea.md`
- Revised Workout Ledger's stat schema in `idea.md`; added scope-decision callout (Duration/Weight Moved dropped, cardio deferred)
- Updated `idea.md`'s workout core-loop diagram to match
- Updated `README.md` Progress and open-flags sections
- Updated `docs/workflow/README.md` index

## Tests
`N/A` — spec/documentation step, no application code exists yet.

## Follow-ups

**Next session — resume in this order** (each via the same `docs/prompts/idea-spec.md` one-question-at-a-time interview process used in this step):

1. **Exercise Planner's "+" button → Library add-exercise flow** — the biggest remaining gap. Undesigned: does it open Library in a picker mode? does selecting an exercise add-and-return, or reuse the normal detail page with a repurposed CTA? Flagged during this session as needing the same interview treatment; user explicitly chose to defer it and write up the completion/selfie spec first.
2. **Habit Protocol picker** (onboarding) — habit-card markup is missing from the Stitch source entirely, so the specific habit options/categories offered on that screen are still unconfirmed. Not addressed this pass.
3. **Icon/brand-name inconsistencies** in the Stitch source (wordmark varies per screen, tab-bar icon/color drift) — lowest priority, cosmetic/consistency-pass work rather than a product decision. Not addressed this pass.

Start wherever the user picks up, but absent other direction, #1 is the natural next thread — it was mid-discussion when this step's write-up began.
- If/when actual-performance logging (real reps/weight lifted, elapsed time) gets designed, revisit reintroducing Duration and Weight Moved to the completion summary/Ledger/session detail, and decide whether cardio-type sessions get their own execution flow.
- No camera-permission-denied or upload-failure states were specified for the selfie flow — reasonable to treat as standard platform-default handling (permission prompt via OS, retry/toast on upload failure) rather than a product decision, but worth confirming once implementation starts.
