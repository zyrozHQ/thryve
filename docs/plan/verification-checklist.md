# Manual Verification Checklist — Stories 05-01 through 08-02

One session's worth of work (Epic 05 fully, Epic 06 except the blocked 06-04), all backend-tested (123/123 e2e + 10/10 unit) and iOS compile-checked, but **never run on-device or approved live**. This is the walkthrough to do that — story by story, in the order they were built (each depends on the previous, so testing in order gives you working data to test the next one with).

**How to use this:** check a box `[x]` when that behavior works as expected on your phone. Leave it unchecked and add a `→ note: ...` line under it if something's broken or looks wrong — that's the signal for what needs a fix before the story gets checked off in `docs/plan/todo.md`.

**Before you start:** run `pnpm run ios:run` (or open Xcode and run the `Thryve-Dev` scheme) with the backend up (`nx serve backend`). You'll want at least one day's Planner populated with 2+ exercises to test most of this — Story 05-02's checklist is how you'll add them, so start there even if today's weekday plan is currently empty.

---

## Two decisions that need your actual answer, not just a pass/fail

These aren't bugs to check off — they're places I made a judgment call while you were unreachable, and they need your explicit direction.

- [x] **Dashboard workout card content (Story 06-01).** The original mockup showed a category tag ("STRENGTH") and a per-day workout name ("HEAVY PUSH DAY"). Neither has any real data behind it anywhere in the app — the Planner has no name/category concept, just a list of exercises. I dropped both and show a generic "TODAY'S WORKOUT" label instead, with a real day-aware subtitle on the list screen ("It's Friday — 3 exercises on deck"). **Decide:** is generic-label-only fine, or do you want a real name/category concept designed (e.g., user-entered per-day name, or auto-derived from the day's exercises' body parts)? See `docs/workflow/06-01-dashboard-workout-card-todays-list.md` for the full reasoning.
- [x] **Completion Summary's "Done" destination (Story 06-05).** Spec says it should navigate to the Workout Ledger. When 06-05 was built the Ledger didn't exist, so "Done" pops back to Today's Exercise List. **Update (2026-09-29):** the Ledger now exists (Epic 07) but Done was never re-pointed at it. **Decide:** wire Done → Workout Ledger as the spec says (note: the Ledger lists sessions *up to yesterday*, so today's just-completed workout won't be in it), or keep popping back to Today's List? See `docs/workflow/06-05-complete-workout-summary.md`.
  → **Decided 2026-09-29 (user):** keep Done returning to Today's Exercise List — no change. Check tomorrow that today's completed workout appears in the Workout Diary (Ledger), which lists sessions up to yesterday.
- [x] **Ledger workout names (Story 07-01).** Same missing-name gap as 06-01: rows show a name derived from the session's weekday ("Monday Workout") rather than a stored name, and the tag is always "STRENGTH". **Decide:** is the derived name fine? See `docs/workflow/07-01-browse-workout-ledger.md`.
  → **Decided 2026-09-29 (user):** derived names ("Monday Workout") and the STRENGTH tag are fine — no change.
- [x] **"Scheduled but not done" day icon (Story 08-02).** The mockup only designs two calendar-strip icons (logged = dot, rest day = moon). A scheduled day that isn't logged yet (today, later this week, or missed) shows a third, outlined dot. **Decide:** is the outlined dot fine? See `docs/workflow/08-02-weekly-calendar-strip.md`.
  → **Decided 2026-09-29 (user):** the outlined dot is fine — no change.

---

## Story 05-01 — View & Select a Day on the Exercise Planner

Progress tab → **Exercise Planner** row.

- [x] Tapping "Exercise Planner" from the Progress tab opens the Planner, and the **Progress** tab stays highlighted in the bottom bar (it's a pushed screen, not a tab switch).
- [x] The M/T/W/T/F/S/S day selector is visible; today's day is highlighted by default.
- [x] Tapping a different day chip highlights that chip and swaps the exercise list below it.
- [x] A day with exercises (you'll have some after testing 05-02 below) shows cards with a photo (or placeholder), an "EX 01"/"EX 02" badge, the exercise name, and a Sets/Reps/Weight stat row.
- [x] A day with **no** exercises shows an empty-state message ("No exercises planned for [Day]") — not a blank or broken layout.

## Story 05-02 — Add an Exercise to a Day's Plan

From the Planner, tap the floating **+** button.

- [x] Tapping **+** pushes the Exercise Library on top of the Planner (not a tab switch — Progress still shows active in the bottom bar).
- [x] The Library screen reached this way shows a **back chevron** next to the "ThryvE" wordmark (the tab-root Library doesn't have this — it's how you know you're in this flow).
- [x] Tapping an exercise opens Exercise Video Demo, and its button reads **"ADD TO [DAY]'S PLAN"** — matching whichever day is selected back on the Planner (e.g. "ADD TO FRIDAY'S PLAN").
- [x] Tapping that button returns you to the **Library list** (not back to the Planner) — check you can immediately search/tap another exercise to add more in the same visit.
- [x] Re-opening the **same** exercise you just added now shows **"ALREADY IN [DAY]'S PLAN"**, greyed out / not tappable.
- [x] Tapping the Library's back chevron returns you to the Planner, and every exercise you added this visit now appears in that day's list, in the order you added them, each with placeholder **3 sets / 10 reps / —** (dash) for weight.
- [x] Try adding an exercise from a non-strength category (e.g. something under "Cardio") — confirm it's addable just like any other exercise (no type filtering).

## Story 05-03 — Edit Sets/Reps/Weight Inline

On the Planner, with a day that has at least one exercise.

- [x] Tapping a card's stat grid (the Sets/Reps/Weight numbers) switches it to editable text fields in place, with a "DONE" button — no separate screen opens.
- [x] Changing the values and tapping "DONE" returns to the normal card view showing the new numbers.
- [x] Switch to a different day and back (or leave the Planner and return) — the edited values are still there (confirms it's really saved, not just local).
- [x] With 2+ exercises on the same day, editing one card's values leaves every other card untouched.
- [x] Try clearing a field to blank and tapping "DONE" — it should fall back to the previous value rather than showing 0 or crashing.

## Story 05-04 — Delete an Exercise from a Day's Plan

On the Planner, with a day that has 2+ exercises.

- [x] Tapping the trash icon on a card removes it immediately — **no confirmation prompt** (this was a deliberate call, flag it here if it feels like it should ask first).
- [x] The remaining card(s) keep the correct order and their "EX 0N" badges renumber correctly (no gaps).
- [x] Go back to the Library and re-add the exercise you just deleted to the same day — it should go through cleanly (not blocked as a duplicate).

## Story 06-01 — Dashboard Workout Card & Today's Exercise List

Make sure **today's actual weekday** has 2+ exercises planned (use the Planner to add some for today specifically if needed) before testing this one.

- [x] Workout tab (Dashboard): the Current Workout CTA card shows **"TODAY'S WORKOUT"** and the real exercise count under "EXERCISES TODAY" (see the flagged decision above re: no category tag/per-day name).
- [x] Tapping anywhere on the card **except** the VIEW WORKOUTS button does nothing.
- [x] Tapping **VIEW WORKOUTS** opens Today's Exercise List, showing "TODAY'S WORKOUT" plus a subtitle like *"It's Friday — 3 exercises on deck."*
- [x] **Rest-day check:** temporarily clear today's Planner day (delete its exercises), reload the Dashboard — the card should say **"REST DAY"** and the VIEW WORKOUTS button should be **gone entirely** (not just greyed out). Re-add the exercises afterward so you can keep testing the stories below.

## Story 06-02 — Mark an Exercise Done / Undone

On Today's Exercise List.

- [x] Tapping "MARK AS DONE" on a card flips it to an outlined "DONE" pill with a checkmark.
- [x] Tapping "DONE" again flips it back to "MARK AS DONE" — repeat a few times to confirm it's fully reversible.
- [x] With 2+ exercises, toggling one leaves every other card's state untouched.
- [x] Leave the screen (go back to Dashboard) and return via VIEW WORKOUTS — the done/pending states you left are still there (confirms it's really saved server-side).

## Story 06-03 — View Exercise Detail from Today's List

On Today's Exercise List.

- [x] Tapping a card's **thumbnail or name** (not the DONE pill) opens Exercise Video Demo for that exercise.
- [x] Scroll through that screen — there should be **no "ADD TO..." button anywhere** on it.
- [x] Go back — you're on Today's List again with every card's DONE/pending state exactly as you left it.

## Story 06-05 — Complete a Workout & View Completion Summary

On Today's Exercise List, same day you've been testing.

- [x] With at least one exercise still pending, the **COMPLETE WORKOUT** button at the bottom is visible but disabled/greyed out.
- [x] Mark every exercise DONE — the button becomes enabled (solid color).
- [x] Un-mark just one exercise — the button **immediately** disables again.
- [x] Re-mark it, then tap **COMPLETE WORKOUT** — the Completion Summary screen opens showing the correct exercise count, and no selfie section at all (expected — Story 06-04 is blocked, no selfie capability exists yet).
- [x] Tapping **Done** on the Completion Summary returns you to Today's Exercise List (see the flagged decision above re: this should eventually go to a Workout Ledger screen that doesn't exist yet).
- [x] Un-mark → re-mark → tap COMPLETE WORKOUT a **second** time — it should succeed again without error (this is what "updates the same entry, never duplicates" looks like from the outside; there's no visible Ledger yet to double check the "never duplicates" part directly).

---

## Story 07-01 — Browse the Workout Ledger

Progress tab → **Workout Diary** row. **Note:** the Ledger lists completed sessions *up to yesterday* — a workout completed today (e.g. while testing 06-05 above) lives on the Dashboard and only appears here from tomorrow. You need at least one workout completed on an earlier day to test this.

- [ ] Each completed past session is a row showing a name (e.g. "Monday Workout"), a STRENGTH tag, date/time, and Exercise Count.
- [ ] The most recent entry is visually emphasized (lighter background + accent bar).
- [ ] Typing in search narrows the list (e.g. "monday"); clearing it brings everything back.
- [ ] Setting a date range narrows the list to sessions in that range.
- [ ] With enough sessions, **LOAD PREVIOUS LOGS** loads older entries on tap (no infinite scroll). With only a few sessions it may not appear at all — that's fine.
- [ ] The ⋮ on each row does nothing (reserved, not designed yet).

## Story 07-02 — View a Past Workout Session Detail

From the Ledger.

- [ ] Tapping a row (not its ⋮) opens Session Detail for that session — name, category, date/time, Exercise Count.
- [ ] No selfie section appears (expected until Story 06-04's R2 upload works).
- [ ] There's no edit or delete control anywhere on the screen.

## Story 08-01 — Apple Health Stat Cards & Progress Rings

> **✅ 2026-09-29:** stat cards and sync-off verified; the ring and KCAL/MINUTES tile items were removed from the Dashboard (user decision) — struck through below. Redesign tracked as a deferred item in `docs/plan/todo.md`.

Workout tab (Dashboard), with **Settings → Data & Sync → Apple Health Sync** turned on (Story 09-02).

- [x] Steps Today and Calories Burned cards show your real Apple Health values, each with a 7-day sparkline.
- ~~The triple ring: cyan = Steps, volt-green = Calories, pink = Active Minutes, each filling against its daily goal (10,000 steps / 500 kcal / 30 min).~~ — removed from the Dashboard, not applicable
- ~~The KCAL and MINUTES tiles next to the ring show real values.~~ — removed from the Dashboard, not applicable
- [x] Turn sync **off** in Settings, return to the Dashboard: widgets drop to zero with the "sync is off" note, no crash. Turn it back on afterwards.

## Story 08-02 — Weekly Calendar Strip

Dashboard, top.

- [x] All 7 days of the current week are shown, today emphasized.
- [x] A day with no Planner exercises (a rest day) shows a **moon**.
- [x] A day with a completed workout shows a **filled dot** — e.g. today, after completing 06-05's workout.
- [x] A scheduled day not yet completed shows an **outlined dot** (see the decision above).

---

## Not covered here

- **Story 06-04 (selfie) and 09-01 (avatar)** — both live-verified 2026-09-29 once R2 was unblocked. (09-02, 09-03 and 10-01 were verified live when built.) Worth a glance during 07-02: a past session with a selfie should show it on Session Detail.
- Once everything above is checked off (or you've told me what's broken), I'll check the corresponding boxes in `docs/plan/todo.md` and each story's own file, and this work is ready to commit whenever you say so.
