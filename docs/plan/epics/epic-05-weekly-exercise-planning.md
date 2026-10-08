# Epic: Weekly Exercise Planning

**Epic Goal:** Let the user pick a weekday and build its exercise list — the Exercise Planner — which is what drives Today's Exercise List once that weekday arrives.

---

### Overview & Context

Covers `docs/spec/idea.md`'s "Refined Monolith Planner" and the full add-exercise flow designed in `docs/spec/spec.md#04--exercise-planner-add-exercise-flow`.

* **Execution Order:** Epic 05 of 10
* **Jira:** [THRYV-70](https://zyrozhq.atlassian.net/browse/THRYV-70)
* **Depends On:** Epic 02 (Exercise Library Foundation) — adding an exercise means browsing the Library.

---

### Scope

- Day-of-week selector (M/T/W/T/F/S/S), exercise cards per selected day
- Add-exercise flow: `+` pushes the Library as a stacked screen, context-sensitive "ADD TO [DAY]'S PLAN" CTA, duplicate blocking, append-at-end with placeholder values
- Inline edit of Sets/Reps/Weight on the Planner card
- Delete an exercise from a day's plan

---

### Stories in this Epic

- [x] [STORY-05-01 — View & Select a Day on the Exercise Planner](../stories/story-05-01-view-select-planner-day.md)
- [x] [STORY-05-02 — Add an Exercise to a Day's Plan](../stories/story-05-02-add-exercise-to-plan.md)
- [x] [STORY-05-03 — Edit Sets/Reps/Weight Inline on the Planner](../stories/story-05-03-edit-planner-exercise-inline.md)
- [x] [STORY-05-04 — Delete an Exercise from a Day's Plan](../stories/story-05-04-delete-planner-exercise.md)

---

### Definition of Done

- [x] A user can build a full week of exercise plans end-to-end on the live app — select a day, add exercises via the Library, edit their Sets/Reps/Weight, and delete any of them.
- [x] Every story above is complete per its own Acceptance Criteria.

---

### Out of Scope

* Executing a planned workout (Today's Exercise List, marking exercises done) — Epic 06.
* Reordering/drag-to-position — explicitly out of scope per spec step 04.
