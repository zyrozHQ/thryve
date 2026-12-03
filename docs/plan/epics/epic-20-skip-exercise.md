# Epic: Skip an Exercise

**Epic Goal:** Every planned exercise ends the day as done or skipped, and every skip carries a reason.

---

### Overview & Context

Added 2026-12-03 at the owner's request, for the PWA. Today an exercise is either DONE or silently not done, so there's no record of why a session was cut short. Spec: [`docs/spec/spec.md#20-01`](../../spec/spec.md#20-01--skip-an-exercise-with-a-reason).

* **Execution Order:** Epic 20 — see `docs/plan/todo.md`
* **Jira:** none yet
* **Depends On:** Epic 06 (mark done, complete workout), Epic 07 (Workout Diary), Story 08-03 (past-day view)

---

### Scope

- Skip with a required reason on today's workout in the PWA; backend storage and completion rule; reasons on past days, in the Workout Diary and for the coach skill

---

### Stories in this Epic

- [x] [STORY-20-01 — Skip an Exercise with a Reason](../stories/story-20-01-skip-exercise-with-reason.md)

---

### Definition of Done

- [x] Every story above is complete and its functionality is working on the live app (per each story's own Acceptance Criteria).

---

### Out of Scope

* Skip on the iPhone app (a later build); skipping a whole day; skip reasons in the admin app.
