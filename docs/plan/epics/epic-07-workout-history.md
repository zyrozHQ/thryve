# Epic: Workout History

**Epic Goal:** Let the user browse past completed workouts and drill into a read-only recap of any one of them.

---

### Overview & Context

Covers `docs/spec/idea.md`'s "Workout Ledger / History" and "Workout Session Detail" screens.

* **Execution Order:** Epic 07 of 10
* **Jira:** [THRYV-109](https://zyrozhq.atlassian.net/browse/THRYV-109)
* **Depends On:** Epic 06 (Workout Execution) — sessions must be completable before there's history to browse.

---

### Scope

- Workout Ledger: search, date-range filter, paginated "Load Previous Logs", single Exercise Count stat per row
- Workout Session Detail: read-only recap (selfie + Exercise Count), reached by tapping a Ledger row

---

### Stories in this Epic

- [ ] [STORY-07-01 — Browse Workout Ledger / History](../stories/story-07-01-browse-workout-ledger.md)
- [ ] [STORY-07-02 — View a Past Workout Session Detail](../stories/story-07-02-view-workout-session-detail.md)

---

### Definition of Done

- [ ] Every completed session appears in the Ledger and its Session Detail is viewable, on the live app.
- [ ] Every story above is complete per its own Acceptance Criteria.

---

### Out of Scope

* Editing or deleting a logged session — read-only by design.
