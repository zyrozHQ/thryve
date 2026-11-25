# Epic: One-time Plans

**Epic Goal:** Plan a workout or a habit for a **specific date**, on top of the weekly schedule, so real weeks (ad-hoc office days, family trips, a training rotation) can be planned ahead without touching the recurring plan. Anything that turns out to be routine can be made recurring.

---

### Overview & Context

Added 2026-11-18. Today the Planner holds one exercise list per **weekday** that repeats every week, and habits repeat daily or on specific weekdays. The owner's real schedule doesn't fit that: office days change week to week, there is a 3-day family trip every two weeks, and training follows a rotation (Upper A → Lower A → Upper B → Lower B) rather than fixed weekdays. See `docs/workflow/17-01-one-time-workout-plans.md` for the discussion that led here.

The user's decisions (2026-11-18):
- Keep the recurring layer exactly as it is; add a **one-time** layer keyed by **calendar date**.
- **Exercises:** a date's one-time plan **replaces** that weekday's plan for that date only. An empty one-time plan is an explicit rest day.
- **Habits:** a one-time habit is due on **one date**, shown **in addition to** the recurring habits, with **no streak** (done or missed for that date).
- **Make it recurring:** a one-time workout can be copied into a weekday's plan; a one-time habit can be turned into a daily / specific-days habit.
- Planning ahead is done mostly by `/recommend-exercise` (writes dated plans through the API) and the admin app; the iPhone can create and edit them too.
- Planning is expected 1–2 weeks ahead; moving a date's plan to another date must be easy because office days change.

**Relationship to Epic 15 (Flexible Today's Workout):** 15-01's "today's own copy of the list" **is** a one-time plan for today. Epic 15's add/delete/edit/swap stories are rebuilt on top of 17-01's dated plans instead of a separate `customExercises` field on the workout session — see 17-02.

Spec: [`docs/spec/spec.md#17-01`](../../spec/spec.md#17-01--one-time-workout-for-a-date) through [`#17-05`](../../spec/spec.md#17-05--plan-dates-from-the-admin-app-and-the-coach-skill).

* **Execution Order:** Epic 17 — see `docs/plan/todo.md`
* **Jira:** [THRYV-232](https://zyrozhq.atlassian.net/browse/THRYV-232)
* **Depends On:** Epic 05 (Planner), Epic 06 (Today's workout / workout sessions), Epic 03–04 (habits), Epic 13-05 (admin planner)

---

### Scope

- Dated exercise plans: API, and today's / any day's workout resolving to the one-time plan when there is one (17-01)
- Plan and edit a date's workout on the iPhone, including today-only changes; move a plan to another date; reset to the weekly plan (17-02)
- One-time habits (17-03)
- Make it recurring: workout → weekday plan, habit → recurring habit (17-04)
- Plan dates from the admin app, and `/recommend-exercise` writing dated plans (17-05)

---

### Stories in this Epic

- [x] [STORY-17-01 — One-time Workout for a Date (backend)](../stories/story-17-01-one-time-workout-for-a-date.md)
- [x] [STORY-17-02 — Plan a Date's Workout on the iPhone](../stories/story-17-02-plan-date-workout-ios.md)
- [x] [STORY-17-03 — One-time Habits](../stories/story-17-03-one-time-habits.md)
- [x] [STORY-17-04 — Make It Recurring](../stories/story-17-04-make-it-recurring.md)
- [x] [STORY-17-05 — Plan Dates from the Admin App and the Coach Skill](../stories/story-17-05-plan-dates-admin-skill.md)

All five live-verified 2026-11-18 against the local backend; not yet deployed to production.

---

### Out of Scope

- Date ranges for one-time habits (single date only for now)
- Repeating patterns other than weekly (e.g. every other week)
- Push/remote sync of plans to other devices (single user, single app)
