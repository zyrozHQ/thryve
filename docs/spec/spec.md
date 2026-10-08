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
| [05](#05--onboarding-health-sync-screen) | Onboarding Health Sync Screen | Onboarding's Step 02/02 redesigned: the Stitch source's undesigned habit-picker section is dropped entirely (habits start empty, created later via the Habits tab), screen renamed "Health Sync," Apple Health toggle gets a brief sync animation, permission denial doesn't block Continue |
| [06](#06--workout-tab-dashboard--todays-list-refinements) | Workout Tab: Dashboard & Today's List Refinements | Closed remaining Workout-tab gaps: Dashboard's sole entry point, exercise-card tap zones + reversible DONE, same-day editability through/past completion with update-in-place Ledger entries, Progress bento ring mapping (Steps/Calories/Active Minutes via HealthKit), iOS-only scope decision |
| [07](#07--habit-scheduling--daily-tracking-model) | Habit Scheduling & Daily Tracking Model | Redesigned habit Schedule field (Daily / Specific Days multi-select, Monthly dropped) and defined the full daily-tracking model: dynamic today/future computation, completion-only DB writes, past dates read from storage, end-of-day "missed" sweep, independent per-day streaks with min-of-streaks display |
| [08](#08--habits-tab-gap-closing) | Habits Tab Gap Closing | Closed the Habits tab's remaining flagged gaps: icon picker gains the missing "pill" option, the decorative colored underline bar is dropped, DELETE HABIT confirmed edit-mode-only with a confirmation prompt, and empty states added for both the Icon-Anchored List and the Dashboard's Daily Habits preview |
| [09](#09--library-tab-data-reconciliation) | Library Tab Data Reconciliation | Reconciled the Library/Exercise Video Demo spec against the real 5,125-exercise dataset (`dataset/massaged_excersise.json`): filter chips match real `body_parts` exactly (no grouping), all color-coding dropped, Description/Instructions/Key Tips dropped (100% absent in data), video and Target Muscles sections drop per-exercise when missing, no filtering by `exercise_type`, `related_exercises` left unused |
| [10](#10--progress-tab-settings-simplification) | Progress Tab Settings Simplification | The Progress tab's home screen drops its never-designed, empty "Performance" section entirely and is renamed "Settings" to match — keeping it simple/settings-only rather than designing new charts/stats content. Bottom-nav tab label unaffected. |
| [08-03](#08-03--calendar-day-workout-view) | Calendar Day Workout View | Weekly Calendar Strip days become tappable: today opens the interactive Today's Exercise List; any other day opens a read-only version (planned exercises, past-day DONE status and selfie, exercise detail on tap, no actions) |
| [11-01](#11-01--log-todays-weight) | Log Today's Weight | Daily body-weight log from Settings → Weight Log: one entry per day (kg), editable only today, past entries read-only, no future dates; syncs the profile's current weight |
| [11-02](#11-02--dashboard-weight-trend-chart) | Dashboard Weight Trend Chart | Full-width Weight card below the Dashboard's Apple Health cards: line chart of logged weight, 7D / 30D toggle, logged days connected, latest weight + change in the header, taps into Weight Log |
| [12-01](#12-01--mandatory-workout-selfie) | Mandatory Workout Selfie | Changes §03: Complete Workout needs every exercise DONE **and** an uploaded selfie; "Take a selfie to complete" hint; camera only with Open Settings on denial; upload failure → Retry; backend returns 409 without a selfie |
| [12-02](#12-02--share-workout-card) | Share Workout Card | Share on the Completion Summary only: an on-device 9:16 card (selfie, exercise count, Thryve watermark) through the iOS share sheet; visual layout pending the user's design |

---

## 03 — Workout Completion & Selfie Spec

> Retrofitted into this format during step 04, after the single-`spec.md` convention was adopted. No new interview was run for this retrofit — content is a direct extraction/restructuring of what step 03's interview already produced in `docs/spec/idea.md` and its workflow log; see `docs/workflow/03-workout-completion-and-selfie-spec.md` for the original interview narrative.

### Overview

> **Changed 2026-09-30 by [12-01](#12-01--mandatory-workout-selfie):** the selfie is now **mandatory** to complete a workout. Where this section says optional, or describes the no-selfie variant for new sessions, 12-01 takes precedence; the no-selfie rendering remains only for sessions logged before the change.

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

---

## 05 — Onboarding Health Sync Screen

### Overview

Redesigns onboarding's Step 02/02 — previously "Habit Protocol & Health Sync" in the Stitch source, now just **"Health Sync."** The source screen's interaction script referenced a habit-picker (selectable habit cards, an add/check toggle, a running "N Selected" counter, an "Activate Protocol" CTA) but its actual card markup was never present, leaving what it offered unconfirmed. Resolved by removing the habit-picker concept entirely: per product, habits start empty and are created later via the Habits tab, so there's nothing valid to pre-select at onboarding time. The Stitch source for this screen is treated as visual reference only from this point on, not confirmed content.

### Entry points

- Reached automatically as the second and final step of first-launch **Onboarding**, immediately after "Physical Baseline & Weight Goals" (Step 01/02).

### Preconditions

- First app launch only — onboarding never shows again on subsequent launches.
- Step 01/02 (Physical Baseline & Weight Goals) has just been completed or skipped.

### Flow

1. User arrives on Step 02/02 after Step 01/02's Continue (or directly, if Step 01 was skipped — onboarding still proceeds through both steps regardless of skip).
2. Screen shows: back button, `STAGE 02 // SYNC PROTOCOL` eyebrow, **"Health Sync"** title, onboarding progress bar at 100%, and the **Apple Health Integration** card — an "Auto-Sync Enabled" toggle plus a live 3-metric mirror grid (Resting HR, Step Pace, Burn Goal).
3. User optionally taps the Auto-Sync toggle on. It plays a brief syncing animation/transition, then settles to on; the metric mirror grid reflects live values once synced.
4. If Apple Health permission is denied, or Health isn't available on the device, the toggle simply doesn't turn on / reverts — no error dialog, no retry prompt.
5. User taps **Continue** (or **Skip**) — either way, onboarding completes and the user lands on the **Dashboard**. Sync state (on, off, or never attempted) carries forward as whatever it was left at; there's no separate confirmation step.
6. From here on, habits are **empty** by default. The user creates their first habit via the **Habits tab → + → Edit Existing (create mode)**, a flow already confirmed elsewhere in `idea.md`.

### UI states

- **Auto-Sync toggle — off (default)**: metric mirror grid presumably shows placeholder/zeroed values (exact empty-state visuals not specified — see Out of scope).
- **Auto-Sync toggle — syncing (transient)**: brief animation while turning on, no interaction blocking implied beyond the animation's own duration.
- **Auto-Sync toggle — on**: metric mirror grid shows live values (Resting HR, Step Pace, Burn Goal).
- **Permission denied/unavailable**: toggle stays/reverts to off; screen is otherwise unchanged — Continue remains fully available.

### Edge cases

- **Permission denied or Health unavailable**: does not block Continue in any way; sync is simply off, and the Progress tab's existing Data & Sync toggle remains available to enable it later.
- **User skips both onboarding steps**: still lands on the Dashboard with zero habits and sync off — same end state as completing both steps without enabling sync.
- **Re-onboarding**: not applicable — onboarding is confirmed first-launch-only elsewhere in `idea.md`; this screen has no re-entry path after first launch.

### Acceptance criteria

- [ ] Step 02/02 shows only the Apple Health Integration card — no habit-selection UI of any kind.
- [ ] Screen title reads "Health Sync"; eyebrow reads "STAGE 02 // SYNC PROTOCOL."
- [ ] Turning the Auto-Sync toggle on plays a brief syncing transition before settling to on.
- [ ] Denying Apple Health permission (or it being unavailable) does not block or alter the Continue action.
- [ ] Completing onboarding (Continue or Skip, either step) always lands on the Dashboard with zero pre-created habits.
- [ ] The Habits tab shows an empty list immediately after onboarding, with its own `+` as the only way to add a habit.

### Out of scope / open questions

- **Metric mirror grid's off/unsynced empty state** — exact placeholder visuals (zeros, dashes, skeleton) not specified.
- **Habits tab empty state** — what the Icon-Anchored List itself shows with zero habits (empty-state illustration/copy vs. just a blank list) isn't specified; worth confirming when that screen gets its own detailed pass.
- **Health-sync data usage beyond onboarding** — this spec only covers the onboarding toggle itself; how/where synced Apple Health data actually flows into the Dashboard's stat cards is assumed already covered by the Dashboard's existing spec in `idea.md`, not re-derived here.

---

## 06 — Workout Tab: Dashboard & Today's List Refinements

### Overview

Closes the remaining Workout-tab gaps flagged in `idea.md`: confirms the Dashboard's sole entry point into Today's Exercise List, defines exercise-card tap zones and DONE-toggle reversibility, extends same-day editability through and past workout completion (with Ledger entries updated in place rather than duplicated), and resolves the Progress bento's ring-to-metric mapping. Also records a scope decision — **iOS-only focus for now** — that closes the Apple Health cross-platform gap without an Android equivalent needing to be designed.

### Entry points

- **Dashboard** (Workout tab home) — VIEW WORKOUTS button, the sole entry point into Today's Exercise List.
- **Today's Exercise List** — reached only via the above; no other entry point exists.
- **Workout Ledger / History** — existing entry point (Progress tab → Workout Diary), unaffected by this step except for the update-in-place clarification below.

### Preconditions

- None beyond what's already documented for each screen (e.g. a scheduled workout exists for today via the Planner).

### Flow

**A — Dashboard → Today's Exercise List**
1. **VIEW WORKOUTS** (on the Current Workout CTA card) is the **only** way to reach Today's Exercise List — tapping elsewhere on the card does nothing.

**B — Exercise card tap zones**
1. Each exercise card on Today's Exercise List has two independent tap zones: the **MARK AS DONE / DONE pill** toggles completion only; tapping **anywhere else on the card** (thumbnail, name, stat row) opens **Exercise Video Demo** for that exercise.
2. DONE is **reversible** — tapping the DONE pill again un-marks it back to MARK AS DONE, any number of times, same day.

**C — Completion gate & same-day editability**
1. **COMPLETE WORKOUT** is enabled only while every exercise is currently DONE. Un-marking any exercise after all were DONE immediately re-disables it — all must be DONE again to re-enable.
2. Today's Exercise List (and its done-toggles) stays fully editable **all day**, including after the workout has already been completed once — VIEW WORKOUTS keeps opening the same day's list, showing current state, with toggles still live.
3. Only when the **day rolls over** does that day's list become fixed/historical — matching Workout Session Detail's existing "read-only, no edit after logging" rule (that rule now specifically means "after the day passes," not "after Complete Workout was first tapped").

**D — Ledger entry semantics**
1. Completing (or re-completing, after edits) a workout on a given day always writes to **that day's single Ledger/Session Detail entry** — never a duplicate. Re-tapping COMPLETE WORKOUT after un-marking and re-marking exercises updates the existing entry in place.

**E — Progress bento ring mapping**
1. The Dashboard's triple-ring indicator maps to three HealthKit metrics, reusing the same data source as the existing Steps/Calories stat cards: **cyan = Steps** (vs. daily step goal), **volt-green = Calories Burned** (vs. KCAL goal), **pink = Active Minutes** (vs. minutes goal).

### UI states

- Exercise card — DONE vs. MARK AS DONE, both tappable/reversible.
- COMPLETE WORKOUT — disabled (any exercise pending) vs. enabled (all DONE).
- Today's Exercise List — editable (today) vs. read-only/historical (any past day, reachable via Session Detail rather than this screen).

### Edge cases

- Un-marking an exercise after the day's workout was already completed and logged: COMPLETE WORKOUT re-disables; re-marking and re-completing updates the same Ledger entry rather than creating a new one.
- No separate "are you sure" or warning when un-marking a completed exercise — same lightweight toggle both directions.

### Acceptance criteria

- [ ] VIEW WORKOUTS is the only path into Today's Exercise List.
- [ ] Tapping an exercise card outside its DONE pill opens Exercise Video Demo; tapping the DONE pill only toggles completion.
- [ ] DONE toggles are reversible any number of times, same day.
- [ ] COMPLETE WORKOUT re-disables immediately if any exercise is un-marked after being fully complete.
- [ ] Today's Exercise List remains editable via VIEW WORKOUTS for the entire current day, even after completion.
- [ ] Once the day passes, that day's list/session becomes read-only (Session Detail's existing rule applies).
- [ ] Re-completing a day after edits updates the existing Ledger/Session Detail entry — never creates a duplicate.
- [ ] Progress bento rings map to Steps (cyan), Calories Burned (volt-green), Active Minutes (pink) — all HealthKit-sourced.

### Out of scope / open questions

- **Android health-data equivalent** — out of scope; product is iOS-only for now (scope decision, this step). Revisit if/when Android becomes active scope.
- **Whether synced HealthKit data gets persisted in the backend** (for historical display) vs. read live each time — a backend/data-architecture question, deferred until backend design starts.
- **End-of-day boundary** (local device midnight vs. some other cutoff) for when "today's" editability closes — not specified; reasonable to assume local device midnight, confirm at implementation time.

---

## 07 — Habit Scheduling & Daily Tracking Model

### Overview

Redesigns the Habits tab's Schedule field for real flexibility (specific days of the week, not just a frequency label) and defines the full daily-tracking data model: how "today's habits" get computed, when database entries are actually written, how history is preserved, and how streaks behave for a schedule with independent per-day tracking. Also resolves the Dashboard's Daily Habits preview, which turns out to be the complete list of today's due habits (not a capped 1–2 item preview as the Stitch source visually showed).

### Entry points

- **Edit Existing** (Habits tab, create/edit form) — where a habit's schedule is configured.
- **Dashboard** — Daily Habits preview, where today's due habits are shown and checked off.
- **Habits tab** (Icon-Anchored List) — the manage/configure list, one row per habit config.

### Preconditions

- None — applies to all habits, new and existing.

### Flow

**A — Configuring a schedule**
1. On Edit Existing, **Repeat** is Daily or Specific Days (Monthly dropped from scope for now).
2. **Daily**: no further input; due every day.
3. **Specific Days**: a day-of-week multi-select chip row (M/T/W/T/F/S/S, same single-letter style as the Exercise Planner) — the user picks any combination of one or more days.
4. **Time of Day** applies regardless of Repeat type, unchanged from before.
5. Saving writes **one habit config** — regardless of how many days are selected, there's no per-day duplication in the config or in the Habits tab list (one row, one form).

**B — Computing "today's habits" (Dashboard)**
1. Whenever the Dashboard is viewed for **today or a future date**, the list of due habits is **computed dynamically at request time** from every habit's config — not pre-materialized or stored ahead of time.
2. A habit appears in that list if its schedule says it's due that date (Daily → always; Specific Days → only if that date's weekday is one of the selected days).
3. This is the **entire** due list for the day — it can be 0, 2, 10, or more habits; it is not capped to a fixed preview count despite how the Stitch source visually rendered it.

**C — Completing a habit**
1. Checking a habit done writes a **database completion entry** for that specific habit + date. No entry is written merely for being due/pending — only on actual completion.
2. Checking off is **reversible same-day** — tapping again un-checks it (removing/invalidating that entry), same pattern as the Workout tab's DONE toggle.
3. Only once the day **rolls over** does that date's state become fixed/historical.

**D — End-of-day sweep**
1. At end of day, for every habit that was due that day with **no completion entry**, a **"missed" entry** gets written — finalizing that day's complete historical record (every due habit ends the day with either a completion or a missed entry).

**E — Past dates**
1. Any already-passed date is **read directly from stored entries** (completion or missed) — never recomputed from the current config. Editing a habit's schedule later never rewrites past history.

**F — Streak tracking (independent per scheduled day)**
1. For a **Specific Days** habit (e.g. Mon/Wed/Fri), each selected day tracks its **own independent streak** — a miss on Wednesday resets only Wednesday's streak; Monday's and Friday's streaks are unaffected. This applies even though it's all one habit config with one Habits-tab row.
2. The Habits tab's single combined row displays the **minimum** of the currently-active per-day streaks (assistant's call, flagged for revisit) — the weakest currently-running day, rather than overstating consistency by showing the highest.
3. A **Daily** habit has just one streak (every day is the same "day"), so this distinction doesn't apply to it.

### UI states

- Edit Existing — Repeat: Daily (no extra input) vs. Specific Days (day-chip multi-select visible).
- Dashboard Daily Habits preview — 0 to N rows, dynamically sized, no fixed cap.
- Habit toggle — done vs. pending, reversible same-day; locked/historical once the day passes.

### Edge cases

- **Specific Days with zero days selected**: not a valid save state — at least one day must be selected (reasonable validation guard, not explicitly specified by product but necessary for the model to make sense).
- **Editing a habit's schedule mid-stream** (e.g. removing Wednesday from an active Mon/Wed/Fri habit): only affects future due-dates; past history (already-written completion/missed entries) is untouched, per the "past dates read directly from stored entries" rule.
- **A habit due today with zero interaction by end of day**: gets a "missed" entry via the end-of-day sweep — this is how a broken streak actually gets recorded, not just inferred client-side.

### Acceptance criteria

- [ ] Edit Existing's Repeat field offers Daily and Specific Days only (no Monthly).
- [ ] Specific Days shows a day-of-week multi-select allowing one or more days.
- [ ] One habit config always renders as one row in the Habits tab list and one Edit Existing form, regardless of how many days are selected.
- [ ] Dashboard's Daily Habits preview shows the full set of today's due habits (0 to N), not a capped subset.
- [ ] A database entry is written only on actual completion — never merely for being scheduled/pending.
- [ ] Checking a habit done is reversible same-day; locks once the day passes.
- [ ] Past dates are read from stored entries, never recomputed from the current config.
- [ ] An end-of-day sweep writes a "missed" entry for every due-but-not-completed habit.
- [ ] For Specific Days habits, each selected day's streak is tracked and reset independently of the others.
- [ ] The Habits tab's combined row displays the minimum of the active per-day streaks.

### Out of scope / open questions

- **Streak display alternative** — showing the minimum per-day streak is the assistant's own call, not an explicit product decision; revisit if a different representation (e.g. per-day mini-badges) is preferred.
- **Monthly scheduling** — explicitly dropped from scope for now; revisit if/when needed.
- **End-of-day sweep mechanism** (cron job, on-next-app-open lazy evaluation, etc.) and its exact timing/timezone boundary — a backend implementation detail, not decided here.
- **Habits tab empty state** — still open from step 05's follow-ups (what renders with zero habits configured) — not addressed by this step either.
- **Missed-day visual treatment** — whether missed days show any distinct indicator anywhere in the UI (vs. just affecting the streak number silently) wasn't addressed.

---

## 08 — Habits Tab Gap Closing

### Overview

Closes the four remaining Habits-tab gaps flagged after step 05: the icon picker's missing "pill" option, the colored underline bar's unconfirmed meaning, DELETE HABIT's visibility/confirmation behavior, and the Habits tab's empty state (now the universal first-run state, per step 05's "habits start empty" decision).

### Entry points

- **Habits tab** (Icon-Anchored List) — the manage/configure list.
- **Edit Existing** — the create/edit form, reached from the list's rows or its **+** button.
- **Dashboard** — Daily Habits preview, affected by the empty-state decision.

### Preconditions

- None — these are default behaviors, not conditional flows.

### Flow

**A — Icon picker**
1. Edit Existing's Icon field now offers **6 options**: water drop, flame, dumbbell, meditating figure, book, and **pill** (added this step) — matching every icon actually used on the Icon-Anchored List. Still an explicit pick, not auto-derived from category.

**B — Colored underline bar**
1. The thin colored bar previously rendered under each Icon-Anchored List row is **removed from the design entirely** — confirmed decorative, no data it should have represented.

**C — DELETE HABIT**
1. On Edit Existing, DELETE HABIT is **hidden entirely in create mode** (the blank form opened via the list's + button) — a habit that doesn't exist yet can't be deleted.
2. In **edit mode**, DELETE HABIT is shown. Tapping it opens a **confirmation prompt** before anything is actually deleted (irreversible — the habit's full history/streak goes with it).

**D — Empty states**
1. **Icon-Anchored List** with zero habits configured: shows an empty-state message pointing at the **+** button (e.g. "No habits yet — tap + to create your first one").
2. **Dashboard's Daily Habits preview** with zero habits due that day: shows an empty-state message as a **tappable link that navigates to the Habits tab** — since the + button (the actual creation action) lives there, not on the Dashboard.

### UI states

- Icon picker — 6 selectable options, single-select.
- DELETE HABIT — absent (create mode) vs. present (edit mode) vs. mid-confirmation (tapped, awaiting confirm/cancel).
- Icon-Anchored List — populated vs. empty-state.
- Dashboard Daily Habits preview — populated (0 < N rows) vs. empty-state (tappable link).

### Edge cases

- **Deleting a habit with an active streak**: no special handling beyond the standard confirmation prompt — deletion is a full, irreversible removal of the habit and its history.
- **Empty state after deleting the last habit**: same empty-state treatment as never having created one — no distinct "you used to have habits" messaging.

### Acceptance criteria

- [ ] Edit Existing's Icon field offers exactly 6 options, including pill.
- [ ] The colored underline bar no longer renders anywhere on the Icon-Anchored List.
- [ ] DELETE HABIT is absent in create mode, present in edit mode.
- [ ] Tapping DELETE HABIT always shows a confirmation prompt before deleting.
- [ ] Icon-Anchored List shows an empty-state message + points at + when zero habits exist.
- [ ] Dashboard's Daily Habits preview shows a tappable empty-state link to the Habits tab when zero habits are due.

### Out of scope / open questions

- **Exact empty-state copy/illustration** — not specified beyond the general intent (message + pointer to creation); left as an implementation-time design/copy decision.
- **Confirmation prompt's exact copy/style** (native alert vs. custom modal, exact wording) — not specified.

---

## 09 — Library Tab Data Reconciliation

### Overview

The Library/Exercise Video Demo spec in `idea.md` was written from the Stitch design mock alone, before the actual exercise dataset was inspected. This step reconciles that spec against the real data — `dataset/massaged_excersise.json` (5,125 exercises) plus four small lookup tables (`body_parts.json`, `equipment.json`, `muscles.json`, `synergist_muscles.json`) — and resolves every mismatch found: a taxonomy that doesn't match the mock's filter chips, three content fields with zero data across the entire dataset, two fields with substantial (14–42%) missing data, an unused field, and a scope question tied to the existing cardio-out-of-scope decision (step 03).

### Entry points

- N/A — this is a data-reconciliation pass across the Library tab's home screen and the shared Exercise Video Demo screen, not a new user-facing flow.

### Preconditions

- The dataset (`dataset/` folder) is the confirmed source of truth for what gets seeded into MongoDB; product confirmed it's ready now and reseedable later if the source data changes.

### Flow

**A — Data source & ownership**
1. The exercise catalog is seeded into **our own MongoDB** from the existing dataset — not called live from any external API.
2. The Library is **read-only in-app**: no create/edit/delete UI for exercises. Updates happen by **reseeding** (re-running an import against a refreshed dataset) when the source data changes — not a continuously live sync.

**B — Filter chip taxonomy**
1. Filter chips match the dataset's real `body_parts` field **exactly, with no grouping** — every distinct category stays its own chip rather than being folded into a broader bucket (e.g. Thighs/Quadriceps/Hamstrings/Calves/Hips stay five separate chips, not merged into one "Legs" chip).
2. Only categories with **actual exercises** are shown: 15 of the 20 defined in `body_parts.json` (Full body, Plyometrics, Weightlifting, Yoga, Stretching currently have zero exercises and are excluded).
3. **All** is the first chip and the **default-selected** filter on screen load.
4. Final chip set: All, Chest, Back, Shoulders, Upper Arms, Forearms, Biceps, Triceps, Thighs, Quadriceps, Hamstrings, Calves, Hips, Waist, Cardio, Neck.

**C — Color-coding dropped**
1. Filter chips use simple **active/inactive** styling — no per-category colors.
2. Per-exercise muscle-group tags (on Library rows and Exercise Video Demo's category chips) are **plain neutral badges** — no per-group colors. The original 3-color scheme (Chest cyan / Back volt-green / Legs pink) doesn't scale to 15 real categories, so it's dropped everywhere it appeared, not just expanded.

**D — Content fields with zero data**
1. **Description, Instructions, and Key Tips** are **completely absent** (0% populated) across all 5,125 records — not partially missing, no data exists for any of the three anywhere in the dataset.
2. These three sections are **dropped entirely** from Exercise Video Demo — not rendered empty, not placeholder'd, simply not part of the screen.

**E — Content fields with partial data**
1. **Video** (`video_url`): present for ~58.4% of exercises (2,994/5,125), absent for ~41.6% (2,131/5,125). Missing → the video section is **omitted** for that exercise's detail screen (no placeholder image, no "unavailable" message). The exercise still shows normally everywhere else (list, search, filter, addable to plans).
2. **Target Muscles** (`target_muscles`): present for ~86% (4,402/5,125), absent for ~14% (723/5,125). Missing → the **Target Muscles card is omitted**, same drop-if-missing pattern as video.

**F — `exercise_type` and Planner addability**
1. Three values exist: `weight_reps` (4,940), `duration` (143), `distance_duration` (42). The latter two are timed/cardio-style exercises with no natural Sets/Reps/Weight.
2. **No filtering by `exercise_type`** — every exercise, regardless of type, remains equally browsable, searchable, and addable to the Exercise Planner. The Planner's Sets/Reps/Weight fields apply uniformly even to timed exercises; no special-casing.

**G — Unused field**
1. `related_exercises` (a list of related exercise IDs per record) exists in the dataset but has **no UI built against it** — left unused for now, available for a future "related exercises" feature if wanted. **Superseded by [Story 02-03](../plan/stories/story-02-03-view-exercise-detail.md):** a user follow-up during that story decided to surface it after all — `GET /exercises/:id/related` resolves the ids to full summaries, rendered as a "Related Exercises" section on Exercise Video Demo.

### UI states

- Filter chip row — All (default-selected) + 15 category chips, active/inactive styling only.
- Exercise Video Demo — video section present/omitted independently of Target Muscles card present/omitted; Description/Instructions/Key Tips never present at all.
- Library list row — neutral (uncolored) muscle-group tag badges.

### Edge cases

- An exercise with **neither** video nor target muscles: detail screen is just back-link/category chip + exercise name — the shortest possible variant, and a valid state, not an error.
- Searching/filtering never excludes exercises based on missing video/target-muscles/description data — those are display-only omissions, not filtering criteria.

### Acceptance criteria

- [ ] Library filter chips exactly match the dataset's `body_parts` values that have ≥1 exercise (15 categories), plus All, default-selected.
- [ ] No filter chip or exercise-row tag renders with per-category color — active/inactive and neutral badges only.
- [ ] Exercise Video Demo never renders Description, Instructions, or Key Tips sections.
- [ ] Exercise Video Demo omits its video section when `video_url` is absent, and omits its Target Muscles card when `target_muscles` is absent — independently of each other.
- [ ] No exercise is excluded from Library browse/search/filter or Planner-addability based on `exercise_type` or on missing video/target-muscles data.
- [x] ~~`related_exercises` data is not surfaced anywhere in the UI.~~ **Reversed by Story 02-03** — now surfaced as a "Related Exercises" section.

### Out of scope / open questions

- **`related_exercises`-powered UI** — deliberately left unused; revisit if a "related exercises" feature is wanted later. ~~*(Reversed by Story 02-03 — see section G above.)*~~
- **Reseed mechanism** — how/when a dataset refresh actually gets imported (manual script run, admin command, etc.) is a backend implementation detail, not decided here.
- **Equipment field** (`equipments`, with its own `equipment.json` lookup table) — present in the dataset but not discussed this pass; no UI currently planned against it. Worth a future look if equipment-based filtering/display is wanted.
- **`sortPriority`** — present in the dataset (a numeric field, source unclear) but not discussed; default list ordering behavior wasn't addressed this pass.

---

## 10 — Progress Tab Settings Simplification

### Overview

The Progress tab's home screen ("Performance & Settings" in the Stitch source) has always had an empty, never-designed "Performance" section — present in the source only as a code comment, with no charts/stats content behind it. Rather than design new performance content to fill that gap, this step resolves it by dropping the section entirely and simplifying the screen to what it actually is: settings-only. The screen is renamed **"Settings"** to match.

### Entry points

- **Progress tab** (bottom nav) — this is that tab's home/root screen, reached automatically by tapping the tab.

### Preconditions

- None.

### Flow

1. User taps the **Progress** tab in the bottom nav.
2. The screen shown is titled **"Settings"** (renamed from "Performance & Settings") — no Performance section, charts, or stats anywhere on it.
3. Confirmed content, unchanged from before: Profile card (avatar + name, inline edit), an unlabeled Tools group (Exercise Planner, Workout Diary), Data & Sync (Apple Health Sync toggle), Account (Notifications nav row), plus several reserved-but-undesigned placeholder slots (extra Tools/Data & Sync/Account items) already noted as not designed yet.

### UI states

- Single state — this is a static settings screen, no loading/empty/error variants beyond what's already covered by its individual sections (e.g. the Data & Sync toggle's own states, covered elsewhere).

### Edge cases

- N/A — removing an undesigned, never-populated section has no edge cases of its own.

### Acceptance criteria

- [ ] The Progress tab's home screen is titled "Settings," not "Performance & Settings" or "Performance."
- [ ] No Performance/charts/stats section renders anywhere on this screen.
- [ ] The bottom-nav tab itself remains labeled "Progress" — only this screen's own header changes.
- [ ] All previously-confirmed settings content (Profile card, Tools group, Data & Sync, Account) remains unchanged.

### Out of scope / open questions

- **Future performance content**: if workout/habit/health performance metrics are wanted on this screen later, that's a fresh design pass against real data sources (Ledger, habit streaks, HealthKit) — not attempted here; this step deliberately simplifies rather than designs that.
- **Reserved placeholder slots** (extra Tools/Data & Sync/Account items, including a commented-out "Log Out") — still undesigned, unchanged from the original pass; not addressed by this step.

---

## 08-03 — Calendar Day Workout View

> Designed in a short Q&A with the user on 2026-09-29 (not a full interview). Every decision below was the user's pick. **Revised the same day:** tapping a day first opened the list directly; the user asked instead that it *select* the day and change the Dashboard below the strip.

### Overview
The Weekly Calendar Strip (Story 08-02) becomes tappable. Tapping a day **selects** it: only the Current Workout card below the strip switches to that day — the Apple Health cards and Daily Habits stay on today (user decision). From the card, VIEW WORKOUTS opens that day's workout list — the existing, fully interactive Today's Exercise List for today, or the same screen in a **read-only** mode for any other day.

### Entry points
- Tapping any of the 7 day chips on the Dashboard's Weekly Calendar Strip.

### Preconditions
- None. Every day is tappable, including rest days and days with nothing logged.

### Flow
1. User taps a day chip. It becomes the **selected** day (outlined); today is selected by default.
2. The Current Workout card shows the selected day's workout — titled TODAY'S / PAST / UPCOMING WORKOUT (or REST DAY) with its exercise count. Nothing else on the Dashboard changes.
3. VIEW WORKOUTS on the card opens the selected day's list:
4. **Today** → Today's Exercise List, exactly as before (Mark as Done, Selfie, Complete Workout).
5. **Past or future day** → the same list screen in read-only mode:
   - The exercises planned for that weekday, from the Exercise Planner.
   - **Past days:** each exercise shows whether it was marked DONE that day (a status only — not tappable). If a selfie was taken that day, it's shown (no replace).
   - **Future days:** exercises shown without done status (nothing has happened yet).
   - Tapping an exercise opens its Exercise Video Demo (view only, no add button) — same as from today's list.
   - No Mark as Done, no Selfie button, no Complete Workout.
6. A **rest day** (nothing planned for that weekday) shows REST DAY on the card, with no VIEW WORKOUTS button.

### UI states
- **Today:** unchanged interactive list.
- **Read-only (past):** header names the date; exercises with a DONE / not-done status; selfie if taken.
- **Read-only (future):** header names the date; exercises with no status.
- **Rest day:** existing rest-day empty state.
- **Loading / failed fetch:** the same states the list already has (a failed fetch reads as an empty list — no crash).

### Edge cases
- The Planner is a per-weekday template, not a history. A past day shows **today's** plan for that weekday; if the plan changed since, it may not match exactly what was scheduled then. Done status comes from that date's own record, so an exercise marked done then but since removed from the plan won't be listed. Accepted for now.
- Days are whatever the strip renders (the current week, which starts on Sunday or Monday per the phone's region).

### Acceptance criteria
- [ ] Tapping a day chip selects it (outlined) without leaving the Dashboard; only the Current Workout card switches to that day (Apple Health cards and Daily Habits stay on today).
- [ ] With today selected, VIEW WORKOUTS opens the interactive Today's Exercise List, unchanged.
- [ ] With any other day selected, VIEW WORKOUTS opens a read-only view: no Mark as Done, no Selfie, no Complete Workout.
- [ ] A past day shows its planned exercises with that day's DONE status, and its selfie if one was taken.
- [ ] A future day shows its planned exercises without status.
- [ ] Tapping an exercise in the read-only view opens its Exercise Video Demo without an add button.
- [ ] A rest day shows the rest-day state.

### Out of scope / open questions
- Swiping to other weeks.
- Editing a past day's done status or completing a missed workout.
- A distinct icon for missed past days (still the open 08-02 icon question).

---

## 11-01 — Log Today's Weight

> Designed in a short Q&A with the user on 2026-09-29: the rules (one entry a day, today editable, past locked, no future dates) are the user's; the placement (a Weight Log row → its own screen), kg-only, and syncing the profile's current weight were the user's picks from offered options.

### Overview
A daily body-weight log. The user records today's weight in kg — once per day, correctable only on the day itself — building a history to track progress. A Dashboard trend is a later story.

### Entry points
- Progress tab → Settings → tools group → **Weight Log** (alongside Exercise Planner and Workout Diary).

### Preconditions
- None.

### Flow
1. User opens **Weight Log**.
2. **Nothing logged today:** a "Today" card with a kg field and **LOG** button. Logging saves today's entry.
3. **Already logged today:** the card shows today's weight with **EDIT**; editing and saving updates today's entry in place.
4. Below: **History** — every past entry, newest first, each showing its date and weight. Read-only.
5. Logging or editing today's weight also sets the profile's current weight (the physical baseline).

### UI states
- Today not logged (field + LOG) · today logged (value + EDIT) · editing today (field prefilled + SAVE/CANCEL) · saving · error (validation or network, the entered value kept).
- History: list of past entries, or an empty state ("No past entries yet").

### Edge cases
- "Today" is the server's local date — the same convention as habits and workouts.
- Re-saving the same day never creates a second entry (one per date, enforced by a unique index).
- Past and future days can't be written at all: the only write endpoint is today's.
- Just after midnight, the previous day's entry becomes history and a new "today" starts empty.
- Rejected values: empty, zero, negative, or above 500 kg.

### Acceptance criteria
- [ ] Settings' tools group has a Weight Log row that opens the Weight Log screen.
- [ ] With nothing logged today, a kg field and Log button create today's entry.
- [ ] With today logged, it's shown and editable; saving updates the same entry.
- [ ] Past entries are listed newest first, read-only; past and future days can't be written.
- [ ] Logging or editing today's weight also sets the profile's current weight.
- [ ] Invalid values are rejected with a clear message.

### Out of scope / open questions
- Dashboard trend chart (later story, needs design).
- LBS entry; goal weight tracking against the log; Apple Health weight import.

---

## 11-02 — Dashboard Weight Trend Chart

> Requested by the user on 2026-09-29 ("a full width chart next to the Apple Health data, last 7 days, option for 30 days max, line chart"). Gap handling and the card's extras were the user's picks from offered options.

### Overview
A full-width **Weight** card on the Dashboard showing logged body weight (Story 11-01) as a line chart, 7 or 30 days.

### Entry points
- The Dashboard (Workout tab), directly below the Apple Health cards.

### Preconditions
- None; with no entries it shows an empty state.

### Flow
1. The card loads the selected range (7 days by default): today and the 6 (or 29) days before it.
2. Header: **WEIGHT**, the latest logged weight in the range, and the change over the range (latest − earliest, e.g. −1.2 kg). A **7D / 30D** toggle switches range.
3. Chart: one point per logged day; the line connects logged days, skipping unlogged ones; the x-axis always spans the full range; y-axis in kg, padded around the data.
4. Tapping the card opens the Weight Log screen; returning refreshes the chart.

### UI states
- Loading · data (one or more points) · empty ("Log your weight to see your trend") · failed load (treated as empty, no crash).
- A single point shows as a dot with no change figure.

### Edge cases
- The range is by calendar day on the phone, matching the server's `YYYY-MM-DD` dates.
- The change figure is neutral in colour — whether down is good depends on the user's goal.

### Acceptance criteria
- [ ] Full-width Weight card below the Apple Health cards.
- [ ] Line chart of the last 7 days by default, with a 7D / 30D toggle.
- [ ] Logged days connected, unlogged days skipped, x-axis spanning the whole range.
- [ ] Header shows the latest weight and the change over the range (hidden with fewer than two points).
- [ ] Empty state with nothing logged in the range.
- [ ] Tapping opens Weight Log; returning refreshes.

### Out of scope / open questions
- Longer ranges; goal-weight reference line; moving averages; LBS.

---

## 12-01 — Mandatory Workout Selfie

> Designed in a Q&A with the user on 2026-09-30, as part of the workout-sharing feature (Epic 12). **Changes [§03](#03--workout-completion--selfie-spec)**: the selfie is no longer optional. Every decision below is the user's pick from offered options: Complete Workout stays disabled until a selfie exists (rather than opening the camera on tap); camera only, no photo-library fallback; the selfie counts only once its upload has succeeded.

### Overview
Every completed workout has a selfie. **Complete Workout** unlocks only when every exercise is DONE **and** today's selfie has been uploaded. This guarantees the share card ([12-02](#12-02--share-workout-card)) always has a photo, and that every future Ledger entry and Session Detail shows one.

### Entry points
- **Today's Exercise List**: the header **Selfie** button (unchanged) and the **COMPLETE WORKOUT** pill (re-gated).

### Preconditions
- Today has a planned workout (unchanged from §03).

### Flow
1. The user marks exercises DONE as before. The Selfie button still works at any time, and one selfie per session is still the rule, with re-capture replacing it (§03 flow A).
2. On confirming the preview, the selfie **uploads**, and the Selfie area shows an uploading state.
3. **Upload succeeds:** the selfie is attached to today's session (presigned upload, then `POST /workout-sessions/today/selfie/confirm`, as before).
4. **Upload fails:** an error with **Retry** appears. Retry re-sends the **same** captured photo, so the user doesn't have to retake it.
5. **All exercises DONE with no uploaded selfie:** COMPLETE WORKOUT stays disabled, and a hint above it reads **"Take a selfie to complete"**. Tapping the hint opens the camera, the same as the header Selfie button.
6. **All exercises DONE with an uploaded selfie:** COMPLETE WORKOUT is enabled and opens the Completion Summary (unchanged).
7. **Camera access denied or restricted:** tapping Selfie (or the hint) shows **"Camera access is needed to complete your workout"** with an **Open Settings** button that deep-links to the app's iOS Settings page. There's no library fallback.

### UI states
- **COMPLETE WORKOUT:** disabled while any exercise is pending; disabled with the selfie hint once every exercise is DONE but no selfie has uploaded; enabled once both are true.
- **Selfie:** none · uploading · uploaded · upload failed (Retry).
- **Camera denied:** alert with Open Settings and Cancel.
- **Device has no camera:** error message (existing behaviour). The workout can't be completed, which is acceptable for a single-user app on an iPhone.

### Edge cases
- **Backend enforcement:** `POST /workout-sessions/today/complete` returns **409** when today's session has no selfie, the same way it already returns 409 when an exercise isn't done. The rule doesn't rely on the client alone.
- **Same-day re-completion** (un-mark, re-mark, complete again): the selfie already exists, so the gate passes straight away.
- **Replacing a selfie after completion** (same day): allowed as today. It's a replacement, so the session keeps having a selfie.
- **Sessions logged before this change** may have no selfie. They stay as they are, with no backfill, and the Ledger and Session Detail keep rendering without one (§03's no-selfie variant stays for them).
- **Un-marking an exercise** after uploading the selfie keeps the selfie; only the exercise part of the gate re-closes.

### Acceptance criteria
- [ ] COMPLETE WORKOUT is disabled until every exercise is DONE **and** today's selfie has uploaded successfully.
- [ ] With every exercise DONE and no selfie, a "Take a selfie to complete" hint shows above the button and opens the camera.
- [ ] While the selfie uploads, an uploading state shows; COMPLETE WORKOUT stays disabled until it succeeds.
- [ ] A failed upload shows an error with Retry, which re-sends the same photo without retaking.
- [ ] With camera access denied, the user sees "Camera access is needed to complete your workout" with Open Settings; there's no photo-library option.
- [ ] `POST /workout-sessions/today/complete` returns 409 when today's session has no selfie.
- [ ] Past sessions without a selfie still render in the Ledger and Session Detail.

### Out of scope / open questions
- Choosing a selfie from the photo library.
- Backfilling selfies for sessions logged before this change.

---

## 12-02 — Share Workout Card

> Designed in a Q&A with the user on 2026-09-30. Every decision is the user's pick from offered options: a generated image card, not the raw selfie or text; card content limited to the selfie, the exercise count and a Thryve watermark; Share on the Completion Summary only; the standard iOS share sheet; a 9:16 card. **The card's visual layout is pending a design the user will supply**, as for other screens.

### Overview
After completing a workout, the user can share a branded 9:16 image card (their selfie, "N exercises completed", and a Thryve watermark) through the iOS share sheet, including Save Image to Photos.

### Entry points
- **Workout Completion Summary** only: a **Share** action. It's not on Session Detail, the Workout Diary, past days or Today's Exercise List.

### Preconditions
- The workout has just been completed, so a selfie exists (guaranteed by [12-01](#12-01--mandatory-workout-selfie)).

### Flow
1. On the Completion Summary, the user taps **Share**.
2. The app renders the card **on the device** (no backend call or storage): a 9:16 image with the selfie filling it, the exercise count ("6 EXERCISES COMPLETED"), and a Thryve watermark. Layout follows the user's design.
3. The iOS share sheet opens with the card image, and the user picks a destination (WhatsApp, Instagram, Messages, AirDrop, Save Image…).
4. After sharing or cancelling, the user is back on the Completion Summary. **Done** still logs the session and goes to the Workout Diary (unchanged).

### UI states
- Share button: idle · preparing (brief, while the card renders or the selfie loads) · error ("Couldn't prepare the image. Try again.").
- Share sheet: system UI.

### Edge cases
- **Selfie source:** the card uses the photo already on the phone when available. When the Summary is reached without it in memory (for example, completing again after an app relaunch), it downloads the selfie from its signed URL first.
- **Re-completion the same day** reopens the Summary, so Share is available again; the card reflects the current exercise count.
- **No text in the share:** only the image is shared, with no caption or link.
- Images are rendered at full resolution for a 9:16 story (1080×1920).

### Acceptance criteria
- [ ] The Completion Summary has a Share action; no other screen does.
- [ ] Share renders a 9:16 card with the selfie, "N exercises completed", and a Thryve watermark, matching the supplied design.
- [ ] The card opens in the iOS share sheet, and Save Image puts it in Photos.
- [ ] Cancelling or finishing the share returns to the Completion Summary; Done still goes to the Workout Diary.
- [ ] The card works when the Summary is reached after an app relaunch, using the downloaded selfie.
- [ ] Nothing about the card is stored on the backend.

### Out of scope / open questions
- **Open: visual layout**, pending the user's design; the story is blocked on it.
- Direct Instagram Stories integration (Meta SDK); sharing from past workouts; captions or links; date, exercise names or other stats on the card.
