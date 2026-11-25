# Epic: Plan from the Admin — Habits, Goal & Cardio

**Epic Goal:** Let Claude and the admin app set up everything the iPhone tracks — habits with their targets, the weight goal with weekly checkpoints, and timed cardio — so the phone stays a simple done / not-done tracker.

---

### Overview & Context

Added 2026-11-25, alongside [Epic 18](./epic-18-diet-plan-food-logging.md), from the owner's 11-week fat-loss plan. The plan needs things Thryve can't hold yet: habits with targets ("Water — 3.5 L", "Vit D — with lunch"), a goal with a deadline (110 kg on 25 Nov → 98–100 kg by 12 Feb, checked every Wednesday), and cardio sessions (30 min Zone 2 at 5–5.5 km/h, 5–8% incline; 6 × 1 min intervals). Habits can only be created on the iPhone, and plan entries are sets × reps × weight only.

The owner's decisions (2026-11-25):
- **Claude and the admin app plan; the iPhone tracks.** New setup screens go into the admin app and the coach skill, not the iPhone. The iPhone's existing editing (planner, date editor, habit form) stays, for changes away from the laptop (office days, family trips).
- **Done or not done.** Habits stay check-offs; the target is written on the habit as a note. Weight (and later waist) are the only numbers entered.
- Claude writes through the same API the admin uses, after confirmation and an instance choice (Production / Local), like `/recommend-exercise` today.

Spec: [`docs/spec/spec.md#19-01`](../../spec/spec.md#19-01--habit-notes--groups) through [`#19-06`](../../spec/spec.md#19-06--steps-tick-from-apple-health).

* **Execution Order:** Epic 19 — see `docs/plan/todo.md`
* **Jira:** none yet
* **Depends On:** Epics 03–04 (habits), Epic 05/17 (planner, dated plans), Epic 11 (weight log), Epic 13 (admin app), Epic 08 (Apple Health)

---

### Scope

- Habit notes and groups, shown grouped on the iPhone (19-01)
- Habits in the admin app (19-02)
- Weight goal with a deadline, weekly checkpoints, on-track status, Wednesday weigh-in reminder (19-03)
- Timed cardio entries in the weekly and dated plans (19-04)
- The coach skill writes habits, the goal and cardio (19-05)
- A steps habit ticks itself from Apple Health — optional (19-06)

---

### Stories in this Epic

- [ ] [STORY-19-01 — Habit Notes & Groups](../stories/story-19-01-habit-notes-groups.md)
- [ ] [STORY-19-02 — Habits in the Admin App](../stories/story-19-02-habits-admin.md)
- [ ] [STORY-19-03 — Goal & Weekly Checkpoints](../stories/story-19-03-goal-weekly-checkpoints.md)
- [ ] [STORY-19-04 — Cardio Entries in the Plan](../stories/story-19-04-cardio-entries.md)
- [ ] [STORY-19-05 — Coach Skill Writes Habits, Goal & Cardio](../stories/story-19-05-coach-skill-habits-goal-cardio.md)
- [ ] [STORY-19-06 — Steps Tick from Apple Health](../stories/story-19-06-steps-from-apple-health.md) *(optional)*

---

### Definition of Done

- [ ] Every story above (19-06 if taken on) is complete and its functionality is working on the live app.
- [ ] The 11-week plan's habits, goal, weekly checkpoints and cardio sessions are set up from the laptop and tracked on the iPhone.

---

### Out of Scope

* Logging amounts for habits (litres, grams, hours) — habits stay done / not done.
* Habit targets that change by date on their own — Claude edits them on phase dates instead.
* Heart-rate zone tracking during workouts.
* Storing lab results.
