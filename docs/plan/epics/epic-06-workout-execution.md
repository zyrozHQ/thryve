# Epic: Workout Execution

**Epic Goal:** Let the user walk through today's scheduled workout — see it on the Dashboard, mark exercises done (reversibly), optionally take a selfie, and complete the session into a summary.

---

### Overview & Context

Covers `docs/spec/idea.md`'s Dashboard workout card and "Today's Exercise List," the selfie/completion flow from `docs/spec/spec.md#03--workout-completion--selfie-spec`, and the tap-zone/reversibility/same-day-editability refinements from `docs/spec/spec.md#06--workout-tab-dashboard--todays-list-refinements`.

* **Execution Order:** Epic 06 of 10
* **Jira:** [THRYV-88](https://zyrozhq.atlassian.net/browse/THRYV-88)
* **Depends On:** Epic 05 (Weekly Exercise Planning) — today's list is derived from the Planner's entry for the current weekday.

---

### Scope

- Dashboard's Current Workout CTA card, VIEW WORKOUTS as the sole entry point
- Today's Exercise List: exercise cards with two tap zones (DONE toggle vs. detail navigation), reversible DONE, same-day editability through/past completion
- Selfie capture (optional, one per session, replaceable)
- Complete Workout gate, Completion Summary screen, update-in-place Ledger semantics

---

### Stories in this Epic

- [x] [STORY-06-01 — View Dashboard Workout Card & Open Today's Exercise List](../stories/story-06-01-dashboard-workout-card-todays-list.md)
- [x] [STORY-06-02 — Mark an Exercise Done / Undone](../stories/story-06-02-mark-exercise-done.md)
- [x] [STORY-06-03 — View Exercise Detail from Today's List](../stories/story-06-03-view-exercise-detail-from-todays-list.md)
- [x] [STORY-06-04 — Capture a Workout Selfie](../stories/story-06-04-capture-workout-selfie.md)
- [x] [STORY-06-05 — Complete a Workout & View Completion Summary](../stories/story-06-05-complete-workout-summary.md)

---

### Definition of Done

- [x] A user can walk through an entire scheduled workout end-to-end on the live app — view it from the Dashboard, mark every exercise done (with the option to un-mark), optionally attach a selfie, and complete it into a summary that logs to the Ledger.
- [x] Every story above is complete per its own Acceptance Criteria.

---

### Out of Scope

* Viewing past completed sessions — Epic 07.
* Cardio-type session execution — out of scope per the original scope decision in spec step 03.
