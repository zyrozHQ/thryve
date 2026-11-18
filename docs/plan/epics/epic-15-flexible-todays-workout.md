# Epic: Flexible Today's Workout

**Epic Goal:** Let the user change today's workout on the spot — add, delete or swap exercises and adjust sets/reps/weight — for today only, without touching the weekly plan.

---

> **Changed 2026-11-18:** rebuilt on [Epic 17](epic-17-one-time-plans.md). "Today's own copy" is today's **one-time plan** (`dated_plans`, 17-01), not a `customExercises` field on the workout session. The UI decisions below still apply; the work is done in [17-02](../stories/story-17-02-plan-date-workout-ios.md).

### Overview & Context

Added 2026-10-08 for release v1.1. Today's Exercise List is read live from the weekday's Planner entries. Only DONE state, completion time and selfie are stored per date (`WorkoutSession`), so there's no way to change just today.

The user's decisions:
- Changes apply to **today only**.
- The first change saves **today's own copy** of the list on the day's workout session. After that, Planner edits (including [14-01](../stories/story-14-01-clone-day-plan.md)'s Clone from) apply from next week, and today shows "Customized for today".
- Add via "+ Add exercise" on Today's list.
- Each card gets a **dedicated delete button**.
- Also allow editing today's sets/reps/weight and swapping an exercise.

Spec: [`docs/spec/spec.md#15-01`](../../spec/spec.md#15-01--add--delete-exercises-in-todays-workout) through [`#15-03`](../../spec/spec.md#15-03--swap-an-exercise-in-todays-workout).

* **Execution Order:** Epic 15 (release v1.1) — see `docs/plan/todo.md`
* **Jira:** [THRYV-211](https://zyrozhq.atlassian.net/browse/THRYV-211)
* **Depends On:** Epic 06 (Today's Exercise List, workout sessions), Epic 05 (Planner)

---

### Scope

- Today's own exercise list (a copy of the plan, made on the first change) and a "Customized for today" label
- Add from the Library picker and delete with a dedicated button (15-01)
- Edit today's sets/reps/weight (15-02)
- Swap an exercise in place (15-03)

---

### Stories in this Epic

- [ ] [STORY-15-01 — Add & Delete Exercises in Today's Workout](../stories/story-15-01-add-delete-todays-exercises.md)
- [ ] [STORY-15-02 — Edit Today's Sets/Reps/Weight](../stories/story-15-02-edit-todays-sets-reps-weight.md)
- [ ] [STORY-15-03 — Swap an Exercise in Today's Workout](../stories/story-15-03-swap-todays-exercise.md)

15-01 comes first: it introduces today's own list, which 15-02 and 15-03 build on.

---

### Definition of Done

- [ ] Every story above is complete and its functionality is working on the live app (per each story's own Acceptance Criteria).
- [ ] Changing today's workout never changes the weekly plan, and the Workout Diary shows what was actually done that day.

---

### Out of Scope

* Changing past or future days; a "Reset to plan" action; pushing today's changes back into the weekly plan.
* Reordering today's exercises.
