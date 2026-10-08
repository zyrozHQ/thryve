# Epic: Dashboard Health & Progress Widgets

**Epic Goal:** Round out the Dashboard with the Apple Health stat cards, the Progress bento's three rings, and the weekly calendar strip — the widgets not owned by the Habit or Workout epics.

---

### Overview & Context

Covers the remaining `docs/spec/idea.md` Dashboard bullets, with the ring-to-metric mapping and iOS-only scope decision from `docs/spec/spec.md#06--workout-tab-dashboard--todays-list-refinements`.

* **Execution Order:** Epic 08 of 10
* **Jira:** [THRYV-118](https://zyrozhq.atlassian.net/browse/THRYV-118)
* **Depends On:** Epic 00 (Foundation & Tooling) for the Dashboard shell. Best sequenced after Epics 04/06 so the screen it's polishing already has its other widgets in place, though not a hard technical dependency.

---

### Scope

- Apple Health Data stat cards (Steps Today, Calories Burned) with 7-day sparklines
- Progress bento: triple-ring indicator (cyan=Steps, volt-green=Calories Burned, pink=Active Minutes, all HealthKit) + KCAL/Minutes tiles
- Weekly calendar strip (day chips, status dots for workout-logged/rest days)

---

### Stories in this Epic

- [x] [STORY-08-01 — Apple Health Stat Cards & Progress Bento Rings](../stories/story-08-01-health-stat-cards-progress-rings.md)
- [x] [STORY-08-02 — Weekly Calendar Strip](../stories/story-08-02-weekly-calendar-strip.md)
- [x] [STORY-08-03 — Tap a Calendar Day to View Its Workout](../stories/story-08-03-calendar-day-workout-view.md) *(added 2026-09-29)*

---

### Definition of Done

- [x] The Dashboard shows live HealthKit-sourced stats and rings, and an accurate weekly calendar strip, on the live app.
- [x] Every story above is complete per its own Acceptance Criteria.

---

### Out of Scope

* Android/Health Connect equivalent — iOS-only for now, per the scope decision in spec step 06.
* Whether HealthKit data is persisted server-side vs. read live — flagged open in spec steps 05/06, resolved at this epic's implementation time.
