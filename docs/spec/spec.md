# Thryve Habbit — Feature Specs

One document, one section per flow/feature designed via `docs/prompts/idea-spec.md`'s interview process. `docs/spec/idea.md` keeps a concise per-flow summary and links here for detail; this file holds the full developer-handoff spec — Overview / Entry points / Preconditions / Flow / UI states / Edge cases / Acceptance criteria / Out of scope — one section per flow, appended (not replaced) as new flows get interviewed.

Not every screen in `idea.md` has a section here — only flows that went through the interview process because they weren't already confirmed from the Stitch design source. A screen pulled directly from Stitch and already fully described in `idea.md` doesn't need a duplicate section.

## Required section template

```markdown
## <step-id> — <Flow Title>

### Overview
### Entry points
### Preconditions
### Flow
### UI states
### Edge cases
### Acceptance criteria
### Out of scope / open questions
```

## Index

| Step | Title | Summary |
|---|---|---|
| [03](#03--workout-completion--selfie-spec) | Workout Completion & Selfie Spec | *(retrofitted during step 04, no new interview)* Optional session-level selfie (any time, camera → preview/confirm, one per session), gated Complete Workout CTA, Completion Summary screen, read-only Session Detail screen |
| [04](#04--exercise-planner-add-exercise-flow) | Exercise Planner Add-Exercise Flow | The Planner's `+` button: stacked Library screen, three-way context-sensitive "Add to Current Workout" / "Add to [Day]'s Plan" CTA, duplicate blocking, placeholder-value add + inline edit, append-at-end ordering |

---

## 03 — Workout Completion & Selfie Spec

> Retrofitted into this format during step 04, after the single-`spec.md` convention was adopted. No new interview was run for this retrofit — content is a direct extraction/restructuring of what step 03's interview already produced in `docs/spec/idea.md` and its workflow log; see `docs/workflow/03-workout-completion-and-selfie-spec.md` for the original interview narrative.

### Overview

Covers three connected pieces of the daily workout-execution loop that were previously undesigned: an optional session-level proof-of-workout **selfie**, a completion gate (**Complete Workout**) that only unlocks once every exercise is done, and the two screens that follow from it — a **Completion Summary** shown immediately, and a **Session Detail** read-only recap reachable later from the Ledger.

### Entry points

- **Selfie capture** — the header **Selfie** button on **Today's Exercise List**, tappable any time during the session.
- **Complete Workout** — the floating **COMPLETE WORKOUT** pill on **Today's Exercise List**.
- **Workout Session Detail** — tapping any row on the **Workout Ledger / History** screen (Progress tab → Workout Diary).

### Preconditions

- Selfie capture has no precondition — available regardless of how many exercises are marked done.
- **Complete Workout** is disabled/hidden until **every** exercise on today's list is marked **DONE**.
- **Session Detail** is only reachable for already-logged (past) sessions already in the Ledger — there's no equivalent detail view for the in-progress session (that's Today's Exercise List itself).

### Flow

**A — Selfie capture**
1. User taps the **Selfie** button in Today's Exercise List's header, any time during the session.
2. Camera opens.
3. User takes a shot, landing on a **preview** step with retake/confirm actions — nothing is auto-saved straight off the shutter.
4. Confirming attaches the selfie to this session. Only one is kept per session.
5. Tapping the Selfie button again re-opens the camera and **replaces** the existing selfie (steps 2–4 repeat).
6. If no selfie is ever taken, nothing downstream (Completion Summary, Session Detail) mentions or prompts for one.

**B — Complete Workout**
1. User marks each exercise card's **MARK AS DONE** button as they finish it (simple toggle against the planned Sets/Reps/Target — not an actual-performance logger).
2. Once every exercise on the list is DONE, the **COMPLETE WORKOUT** pill becomes enabled/visible.
3. User taps it, opening the **Workout Completion Summary** screen.
4. Summary shows the session's **Exercise Count** and, if one was taken, the selfie shown large and prominent. If none was taken, the screen makes no mention of it.
5. User taps the single **Done** action, which logs the session and navigates to the **Workout Ledger / History** (not back to the Dashboard) — landing where the new entry appears.

**C — Viewing a past session**
1. User taps a row on the **Workout Ledger / History** screen (not its ⋮ overflow menu, which is reserved for other row-level actions).
2. **Workout Session Detail** opens: the selfie (if one was taken that session) plus the same stat shown on the Ledger row (currently just Exercise Count).
3. Nothing on this screen is editable — no deleting/replacing the selfie, no re-opening the session. It's a fixed historical record once logged.

### UI states

- **Selfie button** — same control regardless of whether a selfie already exists this session; tapping always opens the camera (fresh capture or replace).
- **Camera preview** — retake / confirm, no auto-save state.
- **Complete Workout pill** — disabled/hidden while any exercise is pending; enabled once all are DONE.
- **Completion Summary** — with-selfie and without-selfie variants (selfie section simply omitted, not blanked/placeholder'd).
- **Session Detail** — read-only; no edit/delete affordances exist in this screen's state model.

### Edge cases

- **No selfie taken**: Completion Summary and Session Detail both render with no selfie section and no prompt to add one after the fact.
- **Selfie re-capture**: re-tapping the header button always replaces the prior selfie — no "keep both" or gallery of session selfies.
- **Camera permission denied / upload failure**: not specified by this spec — treated as standard platform-default handling (OS permission prompt, retry/toast on upload failure) rather than a product decision; confirm once implementation starts (carried over from the original step-03 log's Follow-ups).
- **Ledger stat scope**: the Ledger's originally-documented 3-stat schema (Duration / Total Weight Moved / Exercise Count for strength; Duration / Avg Heart Rate / Calories Burned for cardio) assumed data this app doesn't capture. **Duration and Total Weight Moved are dropped**; **cardio-type sessions are out of scope** until a real cardio execution flow and data source exist. **Exercise Count** is the one stat shown on the Completion Summary, the Ledger row, and Session Detail — it's just the length of that day's completed plan.

### Acceptance criteria

- [ ] Selfie button is tappable at any point during the session, regardless of exercise-completion state.
- [ ] Tapping it opens the camera, then a retake/confirm preview — never an instant auto-save.
- [ ] Only one selfie is retained per session; re-capturing replaces it.
- [ ] Complete Workout is disabled/hidden until every exercise is marked DONE.
- [ ] Tapping Complete Workout opens the Completion Summary showing Exercise Count (+ selfie if present).
- [ ] Completion Summary's Done action logs the session and navigates to the Workout Ledger (not the Dashboard).
- [ ] Tapping a Ledger row opens Session Detail (selfie if present + Exercise Count), not the ⋮ menu's actions.
- [ ] Session Detail has no edit/delete controls for the selfie or the logged session.
- [ ] Duration and Total Weight Moved do not appear anywhere in this flow (Completion Summary, Ledger row, Session Detail).

### Out of scope / open questions

- **Camera-permission-denied / upload-failure states** — not specified; assumed standard platform defaults, worth confirming at implementation time.
- **Duration / Total Weight Moved reintroduction** — deferred until actual-performance logging (real reps/weight lifted, elapsed time) is designed; revisit the completion summary/Ledger/session detail schema then.
- **Cardio-type sessions** — out of scope until a real cardio execution flow and a data source for heart rate/calories exist.

---

## 04 — Exercise Planner Add-Exercise Flow

### Overview

Lets the user add an exercise to a specific weekday's plan from the **Exercise Planner** (`docs/spec/idea.md`'s "Refined Monolith Planner"), by browsing the shared Exercise Library rather than any Planner-specific picker. Previously undesigned — the Planner's `+` button was documented only as "presumably pulling from the Library," with no confirmed screen, CTA behavior, or return path.

### Entry points

- **Exercise Planner** screen, floating **+** button (bottom-right) — the only entry point into this flow. The Planner is itself reached from Progress tab → Performance & Settings → "Exercise Planner" row.

### Preconditions

- A weekday is selected on the Planner's M/T/W/T/F/S/S day selector (the day the exercise will be added to). Any day may be edited, not just today's.

### Flow

1. User is on the Exercise Planner with a weekday selected (e.g. Friday), viewing that day's current list of exercise cards.
2. User taps **+**. The **Exercise Library** is pushed on top of the Planner as a stacked screen — the same search bar, category filter chips, and full scrollable list as the Library tab's home view. This is a navigation push, **not** a bottom-tab switch — the Progress tab stays highlighted in the tab bar underneath.
3. User searches/filters and taps an exercise row, opening the shared **Exercise Video Demo** detail screen (video, description, target muscles, instructions, key tips — same content as every other entry point).
4. The screen's add CTA reflects this entry context specifically:
   - If the exercise is **not yet** in Friday's plan: CTA reads **"ADD TO FRIDAY'S PLAN"** (day name substituted for whichever day is selected on the Planner), enabled.
   - If the exercise is **already** in Friday's plan: CTA reads **"ALREADY IN FRIDAY'S PLAN"**, disabled — see Edge cases.
5. User taps the enabled CTA. The exercise is appended to the **end** of Friday's list with placeholder values: **3 sets / 10 reps / — weight** (no unit/value set). No sets/reps/weight input step happens here — the Library and Exercise Video Demo screens are pure reference views with no such fields.
6. A brief confirmation appears (exact copy TBD at implementation time — e.g. a toast: "Added to Friday's plan").
7. Navigation returns to the **Library list** (step 2's screen) — not all the way back to the Planner — so the user can repeat steps 3–6 to add more exercises to the same day in one visit.
8. User taps **back** on the Library screen when done, returning to the **Exercise Planner**, where Friday's list now shows every exercise added this visit, each still carrying its placeholder Sets/Reps/Weight.
9. On the Planner, user taps an exercise card's Sets/Reps/Weight stat grid to make it **editable in place** (inline edit, no separate screen) and replaces the placeholder values with the real plan (e.g. 4 sets / 8 reps / 60 kg).

### UI states

- **Add CTA — enabled**: "ADD TO [DAY]'S PLAN," normal interactive styling.
- **Add CTA — disabled (duplicate)**: "ALREADY IN [DAY]'S PLAN," visually disabled (not just inert-but-identical — the label itself must communicate why).
- **Planner card — placeholder values**: 3 sets / 10 reps / — weight, not visually distinguished from user-edited values in this spec (no separate "unedited" badge was specified — open question, see below).
- **Planner card stat grid — inline edit**: tapping switches the three fields to an editable state in place; no confirm/cancel modal.
- **Library list, reached via Planner**: identical layout/content to the Library tab's own home view — no stripped-down or Planner-specific variant.

### Edge cases

- **Duplicate add attempt**: if the exercise is already in the selected day's plan, the CTA is disabled and relabeled *before* the user can tap it (not a post-tap error toast). No duplicate entries are ever allowed for the same exercise on the same day.
- **Adding to a day that isn't today**: fully supported and the reason the CTA label is dynamic — "current workout" language is deliberately avoided when the target day isn't today.
- **Multiple adds in one visit**: supported by design (return-to-Library-list behavior in Flow step 7) — no limit on how many exercises can be added per visit.
- **No exercises ever added to a day**: not addressed by this spec — see Out of scope.

### Acceptance criteria

- [ ] Tapping **+** on the Planner pushes the Library as a stacked screen; the bottom tab bar still shows Progress as active.
- [ ] Exercise Video Demo's CTA reads "ADD TO [DAY]'S PLAN" (day matching the Planner's currently-selected day) when reached via this flow.
- [ ] Exercise Video Demo's CTA reads "ALREADY IN [DAY]'S PLAN" and is disabled when the exercise is already in that day's plan.
- [ ] Tapping the enabled CTA appends the exercise to the end of the selected day's list with 3 sets / 10 reps / — weight.
- [ ] After adding, navigation lands back on the Library list, not the Planner.
- [ ] The same exercise cannot be added twice to the same day.
- [ ] Back-navigating from the Library (reached via this flow) returns to the Planner, showing all exercises added during the visit.
- [ ] Tapping a Planner card's stat grid makes Sets/Reps/Weight editable in place.
- [ ] New exercises are always appended at the end of the day's list — no reordering/positioning control exists.

### Out of scope / open questions

- **Toast/confirmation copy** — exact wording not specified; left as an implementation-time copy decision.
- **Library search/filter-chip state persistence** — whether it resets each time the Library is reopened via this flow, or persists within the session, wasn't addressed.
- **Empty-state for a day with zero exercises** — what the Planner shows before the first exercise is added to a given day isn't described anywhere in the spec yet.
- **Placeholder-value visual distinction** — whether an exercise still carrying its default 3/10/— values looks different from one the user has already edited (e.g. a badge or highlight) wasn't decided; assume no visual distinction unless revisited.
- **Reordering/drag-to-position** — explicitly out of scope; append-at-end is the only supported ordering.
