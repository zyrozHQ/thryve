# Thryve Habbit — Project Concept

**Source:** [Stitch project 12567544063152385804](https://stitch.withgoogle.com/projects/12567544063152385804)

> Screens are being pulled from Stitch one at a time and reconciled into this doc as they're reviewed. Sections below reflect what's been confirmed from source so far; anything not yet reviewed against an actual screen is marked accordingly.

## What this is

Thryve Habbit is a mobile app that fuses **gym/strength-training workout tracking** with **daily habit tracking** into one product, under the belief that fitness performance and daily habits (sleep, hydration, mindfulness, reading, etc.) reinforce each other. The app is built for people who want a single tool to plan and log workouts *and* stay accountable to their broader daily routines — not two separate apps.

The brand personality (per the "Thryve Habbit" design system) is **tactical, precise, and high-tech** — a "mission ops" framing where workouts and habits are treated like protocols to execute — equally usable mid-set at the gym and during a calm morning habit review.

## App launch flow & navigation

- **First launch only:** Splash → Onboarding (Physical Baseline & Weight Goals → Health Sync) → Dashboard.
- **Every subsequent launch:** Splash → straight to Dashboard. Onboarding is a one-time setup, not shown again.
- **Primary navigation:** a 5-tab bottom bar (iOS tab-view style) — four confirmed from the Dashboard screen source, plus **Diet** (added 2026-11-25, Epic 18):
  1. **Workout** (`fitness_center`) — the Dashboard/gym home; active by default.
  2. **Habits** (`check_circle`) — daily habit tracking.
  3. **Diet** (fork-and-knife) — the day's diet plan and today's food log *(added 2026-11-25, Epic 18; see pillar 7 below)*.
  4. **Library** (`menu_book`) — the exercise library.
  5. **Progress** (`insights`) — performance & settings.

### Sitemap

The static screen hierarchy — what exists and how it's grouped, independent of how you move between screens (see the navigation map below for that):

```mermaid
flowchart TD
    App(("Thryve Habbit"))

    App --> Splash["Splash Screen"]
    App --> Onboarding["Onboarding<br>first launch only"]
    App --> Main["Main App<br>5-tab bottom navigation"]

    Onboarding --> OB1["1. Physical Baseline<br>and Weight Goals"]
    OB1 --> OB2["2. Health Sync"]

    Main --> Workout["Workout tab"]
    Main --> Habits["Habits tab"]
    Main --> Diet["Diet tab"]
    Main --> Library["Library tab"]
    Main --> Progress["Progress tab"]

    Workout --> Dashboard["Dashboard (home)"]
    Dashboard --> TodayList["Today's Exercise List"]
    TodayList --> ExDetail["Exercise Video Demo<br>shared screen"]
    TodayList --> CompletionSummary["Workout Completion Summary"]

    Habits --> HabitsList["Icon-Anchored List<br>manage habits"]
    HabitsList --> EditHabit["Edit / Create Habit"]

    Diet --> DietDay["Diet day view<br>any date, today loggable"]
    DietDay --> LogFood["Log what I ate<br>review and save"]

    Library --> LibraryList["Exercise Library<br>browse and search"]
    LibraryList --> ExDetail

    Progress --> ProgressHome["Settings"]
    ProgressHome --> Planner["Exercise Planner"]
    ProgressHome --> Ledger["Workout Ledger / History"]
    CompletionSummary --> Ledger
    Ledger --> SessionDetail["Workout Session Detail"]
    Planner -->|"+ button"| LibraryList
```

Note the **Exercise Video Demo** node appears under two parents (Today's Exercise List and the Library) — it's genuinely one shared screen with two entry points, not a duplicate.

### Full navigation map

```mermaid
flowchart TD
    Splash(["Splash Screen"]) -->|"First launch only"| OB1
    Splash -->|"Every other launch"| Dash

    subgraph OB["Onboarding — first launch only"]
        direction LR
        OB1["1. Physical Baseline<br>and Weight Goals"] --> OB2["2. Health Sync"]
    end
    OB2 --> Dash

    subgraph TABS["5-Tab Bottom Navigation"]
        direction LR
        Dash[["Workout tab<br>(Dashboard)"]]
        HabitsHome[["Habits tab<br>(Icon-Anchored List)"]]
        DietHome[["Diet tab<br>(day view, date control)"]]
        LibraryHome[["Library tab<br>(Exercise Library)"]]
        ProgressHome[["Progress tab<br>(Settings)"]]
    end

    Dash -->|"View Workouts"| TodayList["Today's Exercise List<br>(mark each exercise Done,<br>Selfie required to complete)"]
    TodayList -->|"tap an exercise"| ExDetail(("Exercise Video Demo<br>— shared screen"))
    TodayList -->|"all exercises Done →<br>Complete Workout"| Summary["Workout Completion Summary<br>(Exercise Count + selfie,<br>Share card)"]
    Summary -->|"Done"| Diary

    HabitsHome -->|"tap a habit, or tap +"| EditHabit["Edit / Create Habit"]

    LibraryHome -->|"tap an exercise"| ExDetail

    DietHome -->|"today: Log what I ate"| LogFood["Review items<br>(on-device parsing,<br>backend macros)"]

    ProgressHome --> Planner["Exercise Planner<br>(pick a weekday,<br>build its exercise list)"]
    ProgressHome --> Diary["Workout Ledger<br>/ History"]
    Diary -->|"tap a row"| SessionDetail["Workout Session Detail<br>(read-only: stats + selfie)"]
    Planner -->|"that weekday arrives"| TodayList
    Planner -->|"+ button<br>(stacked, not a tab switch)"| LibraryHome
    LibraryHome -->|"add, keep browsing,<br>then back"| Planner
```

Four things this map can't show inline, worth calling out:
- **Exercise Video Demo is one shared screen with a three-way conditional CTA** — opened from the Library tab directly, it reads "Add to Current Workout" (adds to today's Today's Exercise List); opened from the Exercise Planner's + button, it reads "Add to [Day]'s Plan" instead (and shows disabled/relabeled if that exercise is already in the day's plan); opened from Today's Exercise List, the CTA is suppressed (the exercise is already in today's workout).
- **The Planner's + button pushes the Library as a stacked screen, not a bottom-tab switch** — adding an exercise there returns to the Library list (not straight back to the Planner) so the user can add several in one visit, with a back button to return to the Planner when done.
- **A habit's "done for today" toggle lives only on the Dashboard's habit preview**, not on the Habits tab itself — that tab is purely a manage/configure list (create, edit, delete).
- **Complete Workout is a one-way gate**: the CTA on Today's Exercise List stays disabled/hidden until every exercise is marked Done, and tapping it always lands on the Completion Summary screen first — there's no way to log a session directly into the Ledger without passing through it.

## Core product pillars

### 1. Gym / Workout Tracking
- **Dashboard** *(confirmed from Stitch source, node `560754226fc842a08a5d07002a7b8639`, "Gym: Dashboard with View Workouts")* — the Workout tab's home view, top to bottom:
  - Header: centered wordmark + notification bell (no back button — this is a tab root).
  - **Apple Health Data** — two synced stat cards (Steps Today, Calories Burned) each with a 7-day sparkline bar chart.
  - Dynamic greeting headline (e.g. "READY FOR PUSH DAY?") tied to today's scheduled workout, with a "Crush your goals today" subtext.
  - **Weight trend** *(added 2026-09-29, full spec in [`docs/spec/spec.md`](spec.md#11-02--dashboard-weight-trend-chart))*: a full-width Weight card directly below the Apple Health cards — line chart of logged weight (Story 11-01), 7D / 30D toggle, latest weight and change in the header; taps into Weight Log.
  - **Weekly calendar strip** — horizontal-scroll day chips (Mon–Sun); today is scaled up + glowing; each day carries a small status dot (workout logged, rest day shows a moon icon instead) — a heat-strip of the week at a glance.
  - **Tappable days** *(added 2026-09-29, full spec in [`docs/spec/spec.md`](spec.md#08-03--calendar-day-workout-view))*: tapping a day selects it and only the Current Workout card switches to that day (Apple Health cards and Daily Habits stay on today); the card's VIEW WORKOUTS opens today's interactive list, or a read-only version for any other day (that weekday's planned exercises; past days also show DONE status and the day's selfie; exercise detail on tap; no Mark as Done / Selfie / Complete Workout).
  - **Progress bento** — a triple-ring activity/progress indicator (75% daily goal, three concentric rings in cyan/volt-green/pink) plus two adjoining stat tiles (KCAL Burned, Minutes). **Ring mapping confirmed** *(this pass; full spec in [`docs/spec/spec.md`](spec.md#06--workout-tab-dashboard--todays-list-refinements))*: cyan = Steps (vs. daily step goal), volt-green = Calories Burned (vs. KCAL goal), pink = Active Minutes (vs. minutes goal) — all HealthKit metrics, the same data source as the Apple Health Data stat cards above. **Scope decision:** product is iOS-only for now; no Android health-sync equivalent (e.g. Health Connect) is designed.
  - **Current Workout CTA card** — a photo-banner card tagged by category (e.g. "STRENGTH"), workout name ("HEAVY PUSH DAY"), exercise count, and a **VIEW WORKOUTS** button → confirmed as the **sole entry point** into Today's Exercise List below (tapping elsewhere on the card does nothing).
  - **Daily Habits preview** *(resolved gap — earlier pass; full spec in [`docs/spec/spec.md`](spec.md#07--habit-scheduling--daily-tracking-model))*: despite the Stitch source visually showing only 1–2 rows, this is actually the **complete list of today's due habits** — dynamically computed from each habit's schedule, 0 to N rows, not capped. Each row has its streak count, name/subtitle, and a circular toggle (empty ring = not done, filled check = done) that's reversible same-day, same pattern as the Workout tab's DONE toggle. **Empty state** *(resolved this pass; full spec in [`docs/spec/spec.md`](spec.md#08--habits-tab-gap-closing))*: with zero habits due today, shows an empty-state message as a **tappable link that navigates to the Habits tab** — since the actual creation action (the **+** button) lives there, not on the Dashboard.
- **Today's Exercise List** *(node `98f2c51a79f5429ebabd9f578fe9b287`, "Gym: Today's Exercise List" — corrected below from a newer source the user supplied directly; the first MCP fetch of this node was stale/outdated and its details above should be disregarded)* — reached by tapping **View Workouts** on the Dashboard. Header: back button, centered "TODAY'S WORKOUTS" title, and — confirming the feature flagged as missing earlier — a **Selfie** action top-right (camera icon + label), for proof-of-workout at the session level. Body:
  - Hero: workout name as a big headline ("HEAVY PUSH DAY") plus a dynamic, day-aware subtitle (e.g. "It's Wednesday and it's your chest day!!!" — casual/hype copywriting tone, not just a stat line).
  - A flat vertical list of exercise cards — each card has a square photo thumbnail, exercise name, a **Sets / Reps / Target (weight+unit)** stat row, and its own independent completion control: an outlined **DONE** pill (check icon, cyan) once completed, or a solid cyan **MARK AS DONE** button while pending. **Tap zones confirmed** *(this pass; full spec in [`docs/spec/spec.md`](spec.md#06--workout-tab-dashboard--todays-list-refinements))*: the DONE/MARK AS DONE pill toggles completion only and is fully **reversible** (tap again to un-mark, any number of times same day); tapping anywhere else on the card opens **Exercise Video Demo** for that exercise. The list, including its toggles, stays editable all day — even after the workout is completed — and only becomes read-only once the day rolls over (see Complete Workout below). **Skip** *(added 2026-12-03, PWA + backend — [`docs/spec/spec.md`](spec.md#20-01--skip-an-exercise-with-a-reason))*: each exercise can instead be **skipped with a required reason**; done and skipped are exclusive, and Complete Workout unlocks once every exercise is done or skipped.
  - **Selfie capture** *(designed in this pass; full behavior, edge cases, and acceptance criteria in [`docs/spec/spec.md`](spec.md#03--workout-completion--selfie-spec))*: the header Selfie button is available any time during the session, not gated on exercise completion. Tapping it opens the camera, then a preview step (retake or confirm) before the shot is attached — it's never auto-saved straight off the shutter. Entirely **optional**: a session can be completed with or without one. Only one selfie is kept per session — tapping the button again re-opens the camera and replaces the previous shot. If no selfie is ever taken, nothing downstream (the completion summary, the ledger) prompts for one or mentions its absence.
    - **Changed 2026-09-30: the selfie is now mandatory** *(full spec in [`docs/spec/spec.md`](spec.md#12-01--mandatory-workout-selfie))*. Complete Workout stays disabled until every exercise is DONE **and** the selfie has uploaded, with a "Take a selfie to complete" hint. It's camera only: a denied permission shows an Open Settings prompt, and a failed upload shows Retry. Sessions logged before the change may have no selfie and still render without one.
  - **Change today's workout** *(added 2026-10-08, release v1.1 — full specs in [`docs/spec/spec.md`](spec.md#15-01--add--delete-exercises-in-todays-workout) §15-01–15-03)*: "+ Add exercise" (Library picker), a delete button per card, inline sets/reps/weight edit, and Swap — **today only**; the first change saves today's own copy of the list ("Customized for today"), so the weekly plan is untouched and later Planner edits apply from next week.
  - **Complete Workout** *(re-gating and same-day behavior confirmed this pass; full spec in [`docs/spec/spec.md`](spec.md#06--workout-tab-dashboard--todays-list-refinements))*: the floating-button container reserved at the bottom holds a solid-cyan **COMPLETE WORKOUT** pill, disabled/hidden until every exercise on the list is marked DONE; un-marking any exercise afterward immediately re-disables it. Tapping it opens the **Workout Completion Summary** screen below. Re-completing after edits (un-mark → re-mark → Complete Workout again) **updates that same day's Ledger/Session Detail entry in place** — a calendar day is always exactly one session, never a duplicate row.
- **Workout Completion Summary** *(new screen, designed in this pass — not sourced from Stitch, so no node id/visual yet, just confirmed behavior)* — reached only from Today's Exercise List's **Complete Workout** CTA, once every exercise is marked DONE. A single-purpose recap, not a tab root or a screen reachable any other way:
  - Shows the session's **Exercise Count** (see the scope-decision note under Workout Ledger below for why that's currently the only stat) and, if one was taken, the selfie shown large and prominent. If no selfie was taken, the screen makes no mention of it — no last-chance prompt to add one here.
  - A single **Done** action logs the session and navigates to the **Workout Ledger / History** (not back to the Dashboard) — so the user lands right where their new entry appears.
  - **Share** *(added 2026-09-30; full spec in [`docs/spec/spec.md`](spec.md#12-02--share-workout-card))*: builds a 9:16 image card on the device (the selfie, "N exercises completed", and a Thryve watermark) and opens the iOS share sheet, which includes Save Image. It's only on this screen. **Visual layout pending the user's design.**
- **Immersive Exercise Library** *(confirmed from Stitch source, node `6b362977b19b47afb9ee0021da0dbbd0`, "Gym: Immersive Exercise Library")* — the Library tab's home view. Per product: a pure **reference catalog** the user can browse/search anytime (not tied to today's plan, no completion state) — read-only, backed by a real dataset seeded into our own MongoDB (5,125 exercises), not user-authored content; no in-app create/edit/delete for exercises, only a reseed when the source dataset changes. Full data-model reconciliation and every decision below in [`docs/spec/spec.md`](spec.md#09--library-tab-data-reconciliation).
  - **Filter chips** *(reconciled against the real dataset this pass — supersedes the original 6-chip Stitch mock)*: a search bar ("Search Exercises") plus horizontally-scrolling filter chips matching the dataset's actual `body_parts` categories exactly, **no grouping** — **All** (first, default-selected) then Chest, Back, Shoulders, Upper Arms, Forearms, Biceps, Triceps, Thighs, Quadriceps, Hamstrings, Calves, Hips, Waist, Cardio, Neck (15 categories, only those with actual exercises — 5 defined-but-empty categories in the source lookup table are excluded). *(Story 16-03, 2026-10-20: the Lyfta catalog adds Plyometrics, Weightlifting, Yoga, Full body and Stretching at the end — 20 chips.)* Chips use simple **active/inactive** styling — no per-category color-coding.
  - Below that, a full-bleed edge-to-edge list — the **same row pattern as the Habits list** (confirming it's a deliberate reusable style, not one-off): each ~180px row has a large, faint (10%-opacity, grayscale, blend-screen) anatomy/muscle diagram bleeding off the right edge, the exercise name as a big headline (e.g. "BARBELL BENCH PRESS"), and muscle-group tag chips underneath. **Color-coding dropped** *(this pass)*: every tag — primary or secondary — is a plain neutral badge, no per-group colors (the original cyan/volt-green/pink 3-color scheme doesn't scale to the real 15-category taxonomy).
  - Tapping any row opens the shared **Exercise Video Demo** detail screen below — this is the Library entry point, so its "ADD TO CURRENT WORKOUT" CTA is shown here (as opposed to being suppressed when reached from Today's Exercise List). All exercises remain equally browsable/searchable/addable here regardless of `exercise_type` (weight-based vs. duration/distance-based) — no filtering by type.
- **Exercise Video Demo** *(confirmed from Stitch source, node `bc5e95b6d0034abbb607401dd4954cf1`, "Gym: Exercise Video Demo")* — a shared detail screen opened from more than one entry point (Today's Exercise List, and the Library). Layout **reconciled against the real dataset this pass** — full reconciliation in [`docs/spec/spec.md`](spec.md#09--library-tab-data-reconciliation):
  - "‹ Back to List" link + category chip(s) (neutral badge, no color) up top.
  - A 16:9 video, if the exercise has one — **~41.6% of exercises (2,131/5,125) have no video**; for those, the whole video section is simply **omitted** (no placeholder image, no "unavailable" message). The exercise remains normally browsable/searchable in the Library either way.
  - Exercise name, then a **Target Muscles** card (anatomy silhouette + muscle-group tag chips) **if** the exercise has target-muscle data — ~14% (723/5,125) don't, and that card is **omitted** for those too, same drop-if-missing pattern as video.
  - **Overview, Instructions and Key Tips are back** *(Story 16-05, 2026-10-20 — supersedes the note below)*: the Lyfta catalog supplies them for ~3,970 exercises; Exercise Detail shows the overview paragraph, a numbered INSTRUCTIONS card and a bulleted KEY TIPS card below Target Muscles, each omitted when that exercise has none.
  - ~~Description, Instructions, and Key Tips are dropped entirely~~ *(original resolution, superseded by Epic 16)* — the source dataset has **no data for any of the three** across all 5,125 exercises (not partially missing, completely absent), so these sections don't exist on this screen at all rather than rendering empty.
  - `related_exercises` exists in the dataset (a list of related exercise IDs per record) but is **left unused for now** — no "related exercises" UI built against it yet.
  - The add CTA is a controlled, **three-way context-sensitive** element (third context designed in this pass): opened from the **Library tab** directly, it reads **"ADD TO CURRENT WORKOUT"** (adds to today's Today's Exercise List); opened from the **Exercise Planner**'s + button, it instead reads **"ADD TO [DAY]'S PLAN"** (e.g. "ADD TO FRIDAY'S PLAN"), reflecting that the target may not be today at all; opened from **Today's Exercise List** itself, the exercise is already part of the workout so the CTA is suppressed entirely (confirmed by product, not a design gap). From the Planner specifically, if the exercise is already in that day's plan the CTA additionally shows disabled/relabeled (e.g. "ALREADY IN FRIDAY'S PLAN") instead of the normal add label — see [`docs/spec/spec.md`](spec.md#04--exercise-planner-add-exercise-flow) for the full add/return behavior.
- **Workout Ledger / History** *(confirmed from Stitch source, node `4cab05079e144013b3a3297a3cc1fd0b`, "Gym: Workout Ledger History")* — this is what the Progress tab's "Workout Diary" row opens: a log of completed workouts up to yesterday (today's in-progress workout lives on the Dashboard/Today's List instead).
  - Header + big "WORKOUT LEDGER" title, a search bar ("Search workouts..."), and a date-range filter dropdown ("Last 30 Days").
  - Each past workout is a row: a `fitness_center` type icon, the workout name, a **STRENGTH** category tag (cyan), the date/time, an overflow (⋮) menu, and a single **Exercise Count** stat *(revised in this pass — see the scope-decision note below; the row previously also carried Duration and Total Weight Moved, and a separate cardio-type variant)*.
  - The most recent entry is visually emphasized (lighter card background + a cyan left accent bar) versus older entries.
  - A **"LOAD PREVIOUS LOGS"** button at the bottom — paginated loading rather than infinite scroll.
  - Tapping a row (as opposed to its ⋮ menu, which stays reserved for other row-level actions) opens the new **Workout Session Detail** screen below *(see [`docs/spec/spec.md`](spec.md#03--workout-completion--selfie-spec) for its full spec)*.

  > **Scope decision (this pass):** the Ledger's originally-documented 3-stat schema (Duration / Total Weight Moved / Exercise Count for strength; Duration / Avg Heart Rate / Calories Burned for cardio) assumed data this app doesn't actually capture. "MARK AS DONE" is confirmed as a simple toggle against the *planned* Sets/Reps/Target — it doesn't log actual reps/weight performed or elapsed time — and no cardio-type Today's-List flow exists anywhere in this doc. So: **Duration and Total Weight Moved are dropped** from the completion summary, the Ledger row, and the session detail screen; **cardio-type sessions are out of scope** until a real cardio execution flow and a data source for heart rate/calories are designed. **Exercise Count survives** as the one stat shown, since it's just the length of that day's completed plan — no extra tracking needed. Revisit all of this once actual-performance logging (real reps/weight, elapsed time) gets its own spec pass.

- **Workout Session Detail** *(new screen, designed in this pass — reached by tapping a Workout Ledger row)* — a read-only recap of one logged session: the selfie, if one was taken that session, plus the same stat shown on its Ledger row (currently just Exercise Count). Nothing on this screen is editable — no deleting or replacing the selfie, no re-opening the session — it's a fixed historical record once logged.
- **Refined Monolith Planner** *(confirmed from Stitch source, node `fce981bfff4548168f8e3c320a230ecf`, "Gym: Refined Monolith Planner (Dashboard Match)")* — this is the **weekly Exercise Planner**, reached from the Progress tab's "Exercise Planner" row. Per product: the user picks a day of the week and builds a list of exercises for it; whichever day comes up on the calendar becomes that day's Today's Exercise List.
  - Header: back button, "PLAN_MODE" badge (distinguishing this editing mode from an execution mode).
  - A horizontal **M/T/W/T/F/S/S** day-of-week selector (single-letter chips) — tapping one switches which day's plan is being edited (confirmed via script — selecting a day highlights it and shows that day's exercises).
  - Below, a vertical stack of exercise cards for the selected day, each with a photo banner, an "Ex 01"/"Ex 02" index badge, a stylized "tactical" exercise name (e.g. "SQUAT / MAX_EFFORT", "POSTERIOR CHAIN_X" — underscored, code-like naming distinct from the plain names used elsewhere in the app), a 3-stat grid, and a **DELETE** button. Standard stat schema is **Sets / Reps / Weight** (per product); the pulled source's second card shows Target Load/Rest/Tempo instead — that's mock inconsistency, not an intentional per-exercise-type variant. **Editing (designed in this pass):** tapping the stat grid makes Sets/Reps/Weight editable in place — no separate edit screen.
  - **Add-exercise flow** *(designed in this pass — was previously an unconfirmed "presumably pulls from the Library"; full behavior, edge cases, and acceptance criteria in [`docs/spec/spec.md`](spec.md#04--exercise-planner-add-exercise-flow))*: the floating **+** button (bottom-right) pushes the **Exercise Library** on top of the Planner as a stacked screen, not a tab switch. Selecting an exercise there and confirming its context-sensitive add CTA (see below) inserts it at the **end** of the selected day's list with placeholder values (**3 sets / 10 reps / — weight**, edited afterward via the inline edit above) and returns to the **Library list** so the user can keep adding more in the same visit; a back button returns to the Planner when done. **Duplicates are blocked** at the CTA before the tap, not after.
  - **Clone from another day** *(added 2026-10-08, release v1.1 — full spec in [`docs/spec/spec.md`](spec.md#14-01--clone-a-days-plan))*: a "Clone from…" action on the selected day copies another day's exercises (with sets/reps/weight) to the end of it, skipping exercises it already has; the admin's weekly planner offers the same.
  - **One-time plans** *(added 2026-11-18, Epic 17 — full specs in [`docs/spec/spec.md`](spec.md#17-01--one-time-workout-for-a-date) §17-01–17-05)*: on top of the weekly plan, any **date** can have its own exercise list that **replaces** that weekday's plan for that date only (an empty one is a rest day). Planned from the Dashboard week strip ("Plan this day"), the admin app's Calendar, or `/recommend-exercise`; shown with a "One-time plan" label; Reset to weekly plan, Move to…, and Make it recurring (copy into a weekday). Epic 15's today-only changes edit today's one-time plan.
  - **Cardio entries** *(added 2026-11-25, Epic 19 — [`docs/spec/spec.md`](spec.md#19-04--cardio-entries-in-the-plan))*: a plan entry can be **timed** (minutes, speed, incline, zone note, intervals) instead of sets × reps × weight; written from the admin app or by Claude, shown and marked done on the iPhone.
  - This screen keeps the **Progress** tab highlighted in the bottom nav even though its content is workout-related — consistent with being a nested settings/tools screen, not a tab root of its own.

### 2. Habit Tracking
- **Icon-Anchored List** *(confirmed from Stitch source, node `2adeab6a269e48da83b322e146484282`, "Habits: Icon-Anchored List")* — the Habits tab's home view. Now fully confirmed: the original pre-Stitch guess (a category icon anchoring each row) was right — the Dashboard's toggle-circle pattern turned out to be just that widget's own compact preview style, not how the full list works.
  - A full-bleed (edge-to-edge, no card insets — a stylistic departure from the rounded-card system elsewhere) vertical list; each ~180px-tall row has a large, faint (10%-opacity, 120px) category icon bleeding off the right edge — water drop (Hydration), a running figure (Morning Run), an open book (Reading), a meditating figure (Meditation), a pill (Vitamin Intake) — plus a `STREAK: N DAYS` eyebrow, the habit name as a big headline, and a schedule line (`DAILY @ HH:MM`, or the selected days for a Specific Days habit). **One row per habit config, always** *(confirmed in an earlier pass; full spec in [`docs/spec/spec.md`](spec.md#07--habit-scheduling--daily-tracking-model))* — a Specific Days habit spanning multiple days (e.g. Mon/Wed/Fri) still shows as a single row, never one row per day, even though each of its selected days tracks its own independent streak under the hood; the row's `STREAK: N DAYS` shows the **minimum** of those active per-day streaks.
  - **Colored underline bar — dropped** *(resolved gap — this pass; full spec in [`docs/spec/spec.md`](spec.md#08--habits-tab-gap-closing))*: the thin colored bar under each row (varying widths, no correlation to streak length) is confirmed decorative and removed from the row design entirely.
  - **Empty state** *(resolved gap — this pass)*: with zero habits configured — the actual first-run state, per step 05's "habits start empty" decision — the list shows an empty-state message pointing at the **+** button, rather than just a blank list.
  - Per product: this screen is a **configure/manage** list of currently active habits, not a check-in surface — there's no "mark done" control here by design. Marking a habit done for today happens on the **Dashboard** instead, via its own habit-preview toggle.
  - Tapping any habit row opens **Edit Existing** (below) pre-filled for that habit; the floating **+** button opens the same screen in **create mode** (blank).
  - (Minor: the source also carries unused leftover CSS/JS for a "monolith" scroll-parallax effect that doesn't apply to any element on this screen — boilerplate reuse artifact, not a real feature.)
- **Edit Existing** *(confirmed from Stitch source, node `bbb4b44477f24f9abd2f299d875e0aeb`, "Habits: Edit Existing")* — one form screen shared by two entry points: tapping a habit on the Icon-Anchored List opens it pre-filled (**edit** mode); the list's **+** button opens the same screen blank (**create** mode). Fields, top to bottom:
  - **Habit Name** — text input.
  - **Icon** — a **6-option picker** *(gap resolved this pass)*: water drop, flame, dumbbell, meditating figure, book, and now **pill** — added so the picker matches every icon actually used on the list (previously a 5-option picker missing "pill," used by "Vitamin Intake"). Still an explicit pick, not auto-derived from a category.
  - **Schedule** *(redesigned in an earlier pass — full spec in [`docs/spec/spec.md`](spec.md#07--habit-scheduling--daily-tracking-model))*: a **Repeat** selector, **Daily** or **Specific Days** (Monthly dropped from scope for now). Daily needs no further input. Specific Days shows a day-of-week **multi-select** chip row (M/T/W/T/F/S/S, same single-letter style as the Exercise Planner), letting the user pick any combination of one or more days — this is what actually makes "once a week" (one day) or "Mon/Wed/Fri" (several days) possible; the original Weekly/Monthly frequency labels alone couldn't express a specific-day pattern. A **Time of Day** picker applies regardless of Repeat type.
  - **Reminders** — an Enable Notifications toggle, and a "Remind Me Before" dropdown (5/10/15/30 min, 1 hour) that disables when notifications are off.
  - Footer actions: solid cyan **SAVE CHANGES**, and an outlined red **DELETE HABIT** *(confirmed this pass; full spec in [`docs/spec/spec.md`](spec.md#08--habits-tab-gap-closing))* — hidden entirely in create mode, shown only when editing an existing habit; tapping it prompts for confirmation before actually deleting (irreversible — the habit's full history/streak goes with it), same controlled-CTA pattern as the Exercise Detail screen's "Add to Current Workout."

- **One-time habits** *(added 2026-11-18, Epic 17 — full spec in [`docs/spec/spec.md`](spec.md#17-03--one-time-habits))*: a third schedule, **One time** + a date. Due only that date, alongside the recurring habits; no streak; its own "One time" group in the Habits list; can be made recurring (17-04).
- **Notes and groups** *(added 2026-11-25, Epic 19 — [`docs/spec/spec.md`](spec.md#19-01--habit-notes--groups))*: each habit can carry a short note ("3.5 L", "with lunch") and a group (Daily, Supplements, Health, Other); due list and Habits list are grouped. Habits are also managed from the admin app and by Claude (19-02, 19-05); a steps habit can tick itself from Apple Health (19-06, optional). Habits stay done / not done.

### 3. Onboarding
*(Confirmed order per source: Physical Baseline is **Step 01/02**, so it comes first — reversed from the original guess in this doc.)*
- **Physical Baseline & Weight Goals** *(Step 01/02, confirmed from Stitch source, node `cab3a80bec0046a59118a60e84f69da2`)* — "SET YOUR PHYSICAL BASELINE": captures starting stats and a goal, framed as configuring a "Metric Protocol":
  - **Current Weight** card — large numeric readout (e.g. `78.5 KG`) with a tick-ruler visual, a `±0.5` stepper, and a range slider (45–160 kg).
  - **Target Goal Weight** card — same stepper/slider pattern, plus a live-computed delta badge: the app labels the goal automatically as **CUT PROTOCOL** (target < current), **BULK PROTOCOL** (target > current), or **MAINTENANCE** (target = current) — a nice mechanic worth carrying into the formal spec.
  - **Height** and **Est. Body Fat** — a compact two-column card with `±1` steppers.
  - A **KG/CM ↔ LBS/IN** unit toggle up top converts every value on the screen live.
  - Footer actions: **Skip** (→ jumps straight to the dashboard) and **Continue** (→ next onboarding step, internally referenced as `onboarding-focus` — likely the habit-setup step below, to be confirmed when that screen is reviewed).
  - Chrome: fixed header with back button, a `STAGE 01 // METRIC PROTOCOL` eyebrow, and an overall onboarding progress bar (shown ~50% filled on this step).
- **Health Sync** *(Step 02/02 — redesigned in this pass; the Stitch source's "Habit Protocol & Health Sync," node `bdf186078826429eb7b2e6573c2027b2`, is now reference-only rather than confirmed content — full spec in [`docs/spec/spec.md`](spec.md#05--onboarding-health-sync-screen))*: the final onboarding step — completing it hands the user off to the app proper (dashboard).
  - **Apple Health Integration** card — an "Auto-Sync Enabled" toggle for Apple Health (switching it on plays a brief syncing animation before settling on, echoing the removed CTA's `Syncing...` feel), plus a live 3-metric mirror grid (Resting HR in BPM, today's Step Pace, Burn Goal in KCAL) and explainer copy that this feeds "your Thryve Habbit dashboard". Denied/unavailable Apple Health permission doesn't block **Continue** — sync just stays off, recoverable later via the Progress tab's existing Data & Sync toggle.
  - **No habit-picker on this screen** *(resolved gap — this pass)*: the Stitch source's interaction script referenced a habit-picker (selectable cards, a running "N Selected" counter, an "Activate Protocol" CTA) but its actual card markup was never present in the pulled source. Per product: **habits start empty** — there's nothing to pre-select at onboarding time. The user creates their first habit later via the Habits tab's own **+** → Edit Existing (create mode) flow.
  - Chrome: back button, `STAGE 02 // SYNC PROTOCOL` eyebrow + **"Health Sync"** title (renamed from "Habit Architecture" — that copy no longer describes this screen's content, matching Step 01's `STAGE 01 // METRIC PROTOCOL` pattern), progress bar at 100%, and the same fixed **Skip / Continue** footer as step 1.

*(Note: the Stitch source itself still renders this eyebrow/copy as "Kinetic Pulse," the project's old name — normalized to "Thryve Habbit" here. See the brand-name inconsistency callout further down for the full picture across screens.)*

### 4. Progress & Settings
- **Settings** *(source: Stitch node `ea1a6778f55b4557ae0e0d8411c0b2fc`, "Progress: Performance & Settings" — renamed from "Performance & Settings" this pass; full spec in [`docs/spec/spec.md`](spec.md#10--progress-tab-settings-simplification))* — the Progress tab's home view. **Resolved gap** *(this pass)*: the pulled source's "Performance" section was empty/unpopulated (present only as a code comment) — rather than design charts/stats to fill it, **the Performance section is dropped entirely, keeping this screen simple/settings-only**; the title changes to just "Settings" to match, since it no longer promises metrics content it doesn't have. The bottom-nav tab itself stays labeled **Progress**, unaffected — this is just this screen's own header. Confirmed content:
  - **Profile card** — avatar photo, user's name (e.g. "Alex Thorne") with an inline edit affordance.
  - An unlabeled tools group: **Exercise Planner** (→ the Refined Monolith Planner above) and **Workout Diary** (→ presumably the Workout Ledger / History pillar item), both simple chevron nav rows.
    - **Weight Log** *(added 2026-09-29, full spec in [`docs/spec/spec.md`](spec.md#11-01--log-todays-weight))*: a third tools-group row opening a Weight Log screen — log today's weight in kg (one entry per day, editable only today, synced to the profile's current weight), with past entries listed read-only below. A Dashboard trend comes later.
    - **Goal & weekly checkpoints** *(added 2026-11-25, Epic 19 — [`docs/spec/spec.md`](spec.md#19-03--goal--weekly-checkpoints))*: a dated weight goal with weekly target weights, set from the admin app or by Claude; the Dashboard weight card shows the target line and "On track" / "N kg behind"; a weigh-in-day reminder; waist (cm) logged on the Weight Log screen.
  - **Data & Sync** section — an Apple Health Sync toggle (on), mirroring the sync set up during onboarding.
  - **Account** section — a Notifications nav row.
  - Several list slots are present as empty/commented-out placeholders (extra Tools item, extra Data & Sync item, extra Account items — one comment explicitly says "Log Out") — reserved spots for settings not designed yet.
  - Minor: the desktop-only variant of this header still shows "KINETIC PULSE" (stale branding) and uses an `analytics` icon for the Progress tab, where every other screen's nav uses `insights` for the same tab — a small icon inconsistency worth a design pass.

### 5. Splash
- **Thryve Habbit splash screen** *(confirmed from Stitch source, node `7a477d59dc694834aaf8cf332fc6ebba`)* — a "boot sequence" launch screen framed as a tactical system startup, not just a static logo card:
  - Wordmark **"THRYVE HABBIT"** (Bebas Neue, wide letter-spacing) with tagline **"TACTICAL STRENGTH & HABIT PROTOCOL"**.
  - Centerpiece logo (Spartan helmet + kettlebell insignia) framed by dashed aperture rings and corner precision guides, like a targeting reticle; the mark pulses with a soft cyan/crimson glow.
  - A boot loader footer: an animated progress bar and cycling status lines — `CALIBRATING BIOMETRICS...` → `ESTABLISHING SECURE PROTOCOLS...` → `LOADING NEURAL ENGINE...` → `SYSTEM READY // INITIATING...` (with matching % — 42/68/89/100) — plus a system-status row (`MEM: SECURE // 64-BIT`, `CORE SYNCHRONIZED`, `NODE: [01_US_WEST]`).
  - Ambient effects: fine tactical grid overlay, radial glow + vignette, and a slow scan-line sweep top-to-bottom — reinforcing the "HUD" feel.

### 6. Exercise Admin (web, local only)
*(added 2026-10-08 for release v1.1 — Epic 13; full specs in [`docs/spec/spec.md`](spec.md#13-01--admin-api-access--re-seed-protection) §13-01–13-07)*
- Not part of the iPhone app: a small **React web app** (`apps/admin`) the owner runs on a laptop with `nx serve admin`, talking to the production API through the Vite dev proxy, signed in with a separate **admin key**.
- **Exercise browser:** the whole 5,125-exercise catalog with search, body-part filter, and **Missing image / Missing video / Missing both** filters with counts (320 / 2,131 / 271 at the time of writing).
- **Edit** any field with image/video preview; media must be a direct https image or MP4 URL (what the iOS player can show). **Add** custom exercises; **hide/unhide** exercises (soft delete — existing plans keep rendering them).
- **Plan the week** from the laptop, on the same Planner data as the app.
- **Diet, habits, goal and cardio** *(added 2026-11-25, Epics 18–19)*: the admin app (and Claude, through the coach skill) is where the diet plan, food table, food rules, habits, the weight goal and cardio sessions are set up; the iPhone tracks them.
- **Filling missing media without web search:** a `media-report` script exports what's missing to CSV, the owner fills in URLs, `media-import` validates them into a **suggestions queue**, and the owner approves or rejects each in the admin. Hand edits and approvals survive a dataset re-seed.

### 7. Diet *(added 2026-11-25, Epic 18 — full specs in [`docs/spec/spec.md`](spec.md#18-01--food-table--meal-macros) §18-01–18-06)*
- **Diet tab** (fifth tab, between Habits and Library): the diet plan for any date, today by default. A date control (previous / next, **Today**) moves between dates; **only today can be logged**, every other date is read-only (past: what was logged; future: the plan, for errands).
- **A day** shows its meals in time order, each with one or more options (e.g. vegetarian / non-vegetarian: what to eat, planned kcal and protein), the day's planned totals, a **Get ready** card with the next day's prep notes ("Soak black chana tonight"), and the **Food rules**. Meal reminders 10 minutes before each meal.
- **The plan** has three layers like workouts: a default day, weekday plans, date plans (date > weekday > default, each replacing the whole day). It is written by the admin app and Claude, not on the phone.
- **Logging today:** **Ate as planned** (pick the option) or **Log what I ate** — type or dictate "2 egg whites, 2 whole eggs, 2 dosa and sambar"; Apple's **on-device model** turns it into a list of foods (no paid AI service, no numbers from the model); the **backend food table** (seeded from the Indian Nutrient Databank and USDA FoodData Central) turns it into kcal, protein, carbs and fat; review, then save. Unknown foods are saved without numbers and fixed later in the admin. Extras for food outside the plan. The header shows planned vs actual.

## Core user loops

The two pillars (workouts, habits) run on separate rhythms — one weekly-planned, one daily-checked — but both funnel through the Dashboard as the daily hub.

### Workout loop: plan once a week, execute daily, review later

```mermaid
flowchart LR
    A["Exercise Planner<br>(Progress tab)<br><br>Pick a weekday,<br>add exercises<br>— Sets / Reps / Weight"] -->|"that weekday arrives"| B["Dashboard<br><br>shows today's<br>workout card"]
    B -->|"View Workouts"| C["Today's Exercise List<br><br>mark each exercise Done,<br>take the Selfie (required)"]
    C -->|"all Done →<br>Complete Workout"| D["Completion Summary<br><br>Exercise Count, selfie,<br>Share card"]
    D -->|"Done"| E["Workout Ledger / History<br>(Progress tab)<br><br>tap a row for<br>Session Detail"]
```

**One-time plans (Epic 17):** for any date that has its own one-time plan, step A's weekday plan is skipped for that date — the dated plan is what the Dashboard and Today's list show.

The exercise's own detail (video, instructions, target muscles) is a separate lookup users can reach either while executing today's plan or while just browsing the Library — it doesn't gate the loop above.

### Habit loop: configure once, check in daily

```mermaid
flowchart LR
    A["Habits tab<br><br>Create/Edit Habit —<br>name, icon, schedule,<br>reminders"] --> B["Icon-Anchored List<br><br>manage view only,<br>no check-in here"]
    B -->|"tap a row"| A
    B -.->|"reflected on"| C["Dashboard<br>habit preview<br><br>tap the toggle =<br>Done for today"]
    C -->|"streak increments"| B
```

Habit configuration and daily check-in are deliberately split across two tabs — Habits is where you *set up* the routine, Dashboard is where you *do* it.

## Design language: "Thryve Habbit"

*(Now confirmed independently across 4 screens — Splash, both onboarding steps, and the Dashboard. A clear pattern has emerged: the **core app UI** uses one consistent system, while the **splash** applies a one-off "boot sequence" flourish on top of it. Details below; still to refine as more screens are reviewed.)*

### Core app system (confirmed across onboarding + Dashboard)
- **Style:** Dark, card-based, HUD-influenced but restrained — closer to the original "neo-brutalist meets athletic" framing than the splash's full tactical treatment. Reads as a precision instrument panel rather than a movie HUD.
- **Color roles** (real Tailwind theme tokens from source):
  - Background `#111316`, rising through `surface-container` tiers `#1a1c1f` → `#1e2023` → `#282a2d` → `#333538` for card layering (the Dashboard also uses a couple of one-off literal hex values, `#1E2126`/`#2C3036`, sitting in that same tier range rather than the named tokens — likely just implementation drift, not a deliberate third scale).
  - Cyan `#00f0ff` (`primary-container`) — primary accent: active states, CTAs, sliders, progress, gleaming borders/glows.
  - **Volt Green `#c3f400`** (`secondary-container`) — confirmed on both onboarding (goal/target accents) and Dashboard (secondary progress ring, KCAL icon).
  - Pink `#ffb2bf` (`tertiary-fixed-dim`) — a third accent, now confirmed beyond just health icons: also used for the third progress ring, the "Minutes" stat, and completed-habit state (filled checkmark).
  - Outline `#849495`, muted variant text `#b9cacb`.
- **Typography (matches the very first draft of this doc almost exactly):**
  - **Bebas Neue** — headlines and big stat numbers (`display-lg` 48px, `headline-lg/md`, `stat-value`).
  - **Hanken Grotesk** — body copy (`body-md`/`body-lg`).
  - **JetBrains Mono** (bold) — all-caps "label" text: eyebrows, step counters, units, tags (`label-caps`, 12px).
- **Components (confirmed):** rounded-xl elevated cards (`surface-container`) with soft shadow; big centered numeric readouts with a small tick-ruler accent; `±step` button pairs flanking range sliders; pill-shaped segmented toggles (unit switcher); pill switches with a glowing thumb (Apple Health toggle); 2–3 column stat-grid widgets, some with embedded 7-day sparkline bar charts (Dashboard); a horizontal-scroll day-chip calendar strip with a glowing "today" state; multi-ring concentric progress/activity rings (cyan/volt-green/pink); photo-banner CTA cards with a category pill + gradient scrim; circular toggle buttons for habit completion (empty ring ↔ filled check); a matching pill-shaped variant for exercise completion (solid cyan "Mark as Done" ↔ outlined cyan "Done" with a check icon); a small icon+label mini-button for a header-level action (e.g. the Selfie capture button on Today's Exercise List); a fixed translucent/blurred header (tab roots: centered wordmark + bell icon; flow screens: back button + centered eyebrow+title + avatar) and fixed footer (Skip + primary Continue pill with icon) on onboarding-style flow screens; thin progress bar under the header for multi-step flows; and a 4-item bottom tab bar with the active tab pill-highlighted; and, as a deliberate exception to the card system, full-bleed edge-to-edge list rows with an oversized faint bleeding graphic on the trailing edge — a Material icon on the Habits list, a grayscale/blend-screen anatomy photo on the Library — confirming this is a reusable "reference list" style, not one-off; plus a floating circular **+** action button (bottom-right, Habits) and a search bar + horizontal-scroll filter-chip row (Library, one chip active in solid cyan, the rest neutral pills). The Edit Habit form adds standard settings-screen fields not seen before: a square icon-picker grid (radio-select, highlighted border + tint on the active choice), rectangular segmented buttons for frequency (Daily/Weekly/Monthly), a native time picker, a rounded on/off switch (Reminders), and a dropdown select — plus a destructive-action pattern (outlined red button, e.g. "Delete Habit") alongside the primary solid-cyan save button.
- **Motion (from scripts):** live-recomputed values (e.g. delta badge relabels itself as CUT/BULK/MAINTENANCE as sliders move), toggle/CTA press states (scale-down on tap), button-swaps-to-success state after an async action (spinner → "Activated!" + color swap to volt green).

### Splash-only flourish (does not appear to extend to core screens)
- The tactical-grid overlay, scan-line sweep, crimson `#ff2a55` accent, and the Orbitron / Share Tech Mono / Inter font trio are **splash-specific** — a heightened "boot sequence" moment, not the app-wide type/color system. Treat the core system above as canonical for in-app screens; keep the splash's extra drama scoped to launch only unless a later screen proves otherwise.
- New from Today's Exercise List / Exercise Video Demo: a 16:9 video placeholder with a centered blurred-glass play button, and a numbered instructions list / do-and-don't "Key Tips" card pattern (✓ in cyan, ✗ in the `error` red) — both fit cleanly into the existing card system, no new colors or fonts introduced.

### Brand-name inconsistency across the Stitch source
Every screen pulled so far renders a **different literal wordmark** in its header: "Kinetic Pulse" (both onboarding screens, Edit Habit, the Exercise Planner, and the Progress screen's desktop header), "ThryvE" (Dashboard, Habits list, Library — this one also titles its `<title>` tag "THRYVE"), and "FLOW STATE" (Today's Exercise List, Exercise Video Demo) — on top of "THRYVE HABBIT" on the splash, and a plain "PROGRESS" on the Progress screen's mobile header (no brand name at all there). None of this is meaningful design signal; it reads as the Stitch project never having a locked brand kit, with each screen generated somewhat independently. This doc normalizes all of it to **Thryve Habbit**; the actual Stitch designs still need a consistent wordmark pass.

### Bottom tab bar also drifts across screens
The 4-tab bar's icon set and active-tab treatment aren't fully consistent either: the **Progress** tab icon alone has appeared as `insights` (Dashboard, Today's Exercise List, Library, Habits), `analytics` (Progress screen's own nav), and `leaderboard` (Workout Ledger) — three different icons for one tab. The **Library** tab icon has appeared as both `menu_book` and, once, plain `book` (Workout Ledger). Active-tab styling is also inconsistent: usually a volt-green pill highlight, but a cyan pill on the Workout Ledger. Functionally the 4 tabs and their order (Workout / Habits / Library / Progress) are consistent everywhere — just the exact icon/color per screen isn't. Worth a single consistency pass in the real designs; this doc treats `insights` + volt-green as the canonical Progress-tab treatment since it's the majority pattern.

> **Progress update:** the original draft's guess of "progress rings" and "streak bars" is now confirmed true (Dashboard's triple-ring bento + per-habit streak counts), and its "icon-anchored" habit list guess is now fully confirmed too (Habits tab's oversized category icons). Coral/purple habit-category **coloring** specifically is still not confirmed — icons on the Habits list are all rendered in the same cyan (`primary-container`), not color-coded per category; only the icon shape varies. Category color-coding turned out **not** to hold up as a real pattern after all: the Exercise Library's per-group muscle-tag coloring was dropped once reconciled against the real 15-category dataset (see the Library tab's data-reconciliation pass, [`docs/spec/spec.md`](spec.md#09--library-tab-data-reconciliation)) — 3 colors don't scale to 15 categories, so every tag is now a neutral badge. The Workout Ledger's workout-type tag (Strength cyan / Endurance volt-green) is the one surviving instance, and even that's only partially live — per the Workout Completion & Selfie scope decision, cardio/Endurance sessions are currently out of scope, so only the Strength cyan tag actually renders for now. It hasn't shown up on habits either. Marking a habit "done for today" is now confirmed to live on the **Dashboard** (its habit-preview toggle), not on the Habits list — that list is a manage/configure surface only. The onboarding screen's missing "habit protocol selection" cards are now resolved (not a styling question after all) — see the Health Sync onboarding step above: that section is dropped entirely, since habits start empty and there's nothing to pre-select.

## Tech stack

Decided by discussion, one area at a time, separately from the Stitch-derived screen designs above.

| Area | Decision |
|---|---|
| Mobile client | Native — Swift/SwiftUI (iOS) + Kotlin/Compose (Android). Two codebases, chosen for full/reliable HealthKit and Health Connect access. **Current build focus is iOS-only** (scope decision, [`docs/spec/spec.md`](spec.md#06--workout-tab-dashboard--todays-list-refinements)) — Android's Health Connect integration specifically is deferred, not designed yet; the Android codebase itself remains the eventual plan, just not active scope right now. |
| Backend | NestJS + TypeScript + MongoDB — reuses this repo's existing backend conventions (`docs/standards/backend.md`) even though the client itself is native, not the PWA the other project targets. |
| API style | REST + RFC 9457 Problem Details, per the existing `docs/standards/api.md` — `{ data, meta }` success wrapper, Problem Details error shape. |
| Auth | None. Single-user app — no login/signup flow; the backend identifies the one user without an auth module. |
| Offline strategy | Online-only, with light caching for brief network blips — not local-first. A dropped connection mid-set (e.g. marking an exercise Done) is expected to just fail and retry, not queue offline. |
| Image storage | Cloudflare R2 — workout-completion selfies, profile photo. |
| Video | Exercise Video Demo streams directly from an existing hosted MP4 URL — no additional video platform (no Cloudflare Stream/Mux/YouTube). |
| Database hosting | MongoDB Atlas (managed). |
| Backend hosting | Self-hosted VPS (not Render/Railway/AWS). |
| Notifications | **Local notifications, scheduled on-device** (`UNUserNotificationCenter` repeating calendar triggers) — backs the Habits' Reminders feature. Switched from Firebase Cloud Messaging (2026-09-28): for a single-user, no-accounts app, local scheduling needs no Firebase project, APNs key, device-token storage or server scheduler, works offline, and uses the phone's own timezone. Trade-off accepted: simple repeating reminders still fire on a day the habit is already checked off. Android (deferred) would need its own local equivalent. |
| Repo structure | One monorepo — the **top-level native-client folders** variant of `docs/standards/monorepo.md`'s convention: `ios/`, `android/`, `backend/` as top-level siblings, not nested under `apps/`, not split into separate per-platform repos. Nx/pnpm tooling applies to `backend/` only; the native folders use their own tooling (Xcode/Gradle). |
| CI/CD & distribution | Manual signing and builds (no Fastlane/GitHub Actions pipeline for now) — distributed via Firebase App Distribution rather than TestFlight/Play Console public tracks, consistent with this being a single-user app. |
| Admin web app | *(added 2026-10-08, Epic 13)* React + Vite (`apps/admin`, per `docs/standards/frontend.md`), **run locally only** against the production API via the Vite dev proxy — no hosting, no CORS; separate `ADMIN_API_KEY`. |
| Crash reporting / analytics | Skipped for now. Can revisit (e.g. Firebase Crashlytics, since Firebase is already in use for App Distribution) if it becomes actually needed. |

## Summary

In one sentence: **Thryve Habbit is a dark, precision-instrument-styled mobile fitness app — cyan-and-volt-green accents, Bebas Neue/Hanken Grotesk/JetBrains Mono type, card-based "protocol" framing — that unifies structured gym workout planning/logging with daily habit tracking, opening with a heightened cyber-tactical boot sequence before settling into its calmer core UI.**
