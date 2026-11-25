# User Story: One-time Workout for a Date (backend)

**Story ID:** STORY-17-01
**Epic:** [EPIC-17 — One-time Plans](../epics/epic-17-one-time-plans.md)
**Added:** 2026-11-18  
**Jira:** [THRYV-233](https://zyrozhq.atlassian.net/browse/THRYV-233)

**As the** owner of Thryve, **I want** to save a workout for a specific date that replaces that weekday's plan for that date only, **so that** I can plan real weeks (office days, trips, a training rotation) ahead without changing my weekly plan.

---

### **Overview & Context**

Backend foundation for Epic 17. A new `dated_plans` collection holds at most one plan per calendar date, with the same entry shape as the weekly Planner (exercise, sets, reps, weight). Every place that works out "the workout for date X" (today's workout, any calendar day, mark done, complete, the week strip) uses the one-time plan when the date has one, otherwise the weekday's plan as today.

Spec: [`docs/spec/spec.md#17-01`](../../spec/spec.md#17-01--one-time-workout-for-a-date).

* **Depends On:** Epic 05 (Planner), Epic 06 (workout sessions), 08-02/08-03 (week strip, any day's workout)

---

### **Acceptance Criteria**

- [x] **Criterion 1:** `PUT /api/planner/dates/:date` saves the whole exercise list (`exerciseId`, `sets`, `reps`, optional `weight`) as that date's one-time plan, replacing any earlier one-time plan for the date. An empty list saves an explicit rest day.
- [x] **Criterion 2:** `GET /api/planner/dates/:date` returns the plan that applies to that date — the one-time plan if there is one (`isOneTime: true`), otherwise the weekday's plan (`isOneTime: false`) — with the same entry shape as `GET /api/planner/:day`.
- [x] **Criterion 3:** `DELETE /api/planner/dates/:date` removes the one-time plan so the date goes back to its weekday's plan. Deleting a date with no one-time plan succeeds (204).
- [x] **Criterion 4:** Writes to a **past** date are rejected (400). Today and future dates are allowed.
- [x] **Criterion 5:** Validation: a malformed or impossible date → 400; an unknown or hidden exercise → 404; the same exercise twice in one list → 400; sets/reps must be positive whole numbers, weight positive; at most 30 exercises.
- [x] **Criterion 6:** Today's workout (`GET /workout-sessions/today`), any day's workout (`GET /workout-sessions/day/:date`), Mark as Done and Complete Workout all use today's / that date's one-time plan when there is one, and their responses say so (`isOneTime`).
- [x] **Criterion 7:** The week strip (`GET /workout-sessions/week-summary`) reports rest days per **date**: a date with a one-time plan is a rest day only if that plan is empty; other dates follow their weekday's plan.
- [x] **Criterion 8:** The weekly Planner endpoints (`/api/planner/:day`) behave exactly as before.

Story is only "Done" when every criterion above is true **on the live app** — not just tests passing in isolation.

---

### **Technical Notes & Dependencies**

* **API Endpoints:** `GET` / `PUT` / `DELETE /api/planner/dates/:date` (new); `GET /workout-sessions/today`, `GET /workout-sessions/day/:date`, `PATCH /workout-sessions/today/exercises/:exerciseId`, `POST /workout-sessions/today/complete`, `GET /workout-sessions/week-summary` (now date-aware).
* **Schema:** `dated_plans` — `{ date: 'YYYY-MM-DD' (unique), entries: PlannerEntry[] }`, timestamps. Created lazily, never seeded.
* **"Past"** uses the backend's own calendar day (`todayDateString()`, `APP_TIMEZONE`), the same as every other date rule.
* **Response change:** `isOneTime: boolean` is added to the today/day workout response. Older iOS builds ignore unknown keys, so this is backward compatible.
* **Security:** same `X-API-Key` guard as every other app endpoint.

---

### **Tasks**

- [x] **Backend Task:** `DatedPlan` schema + `DatedPlansRepository` (find by date, find many by dates, replace, delete). — [THRYV-240](https://zyrozhq.atlassian.net/browse/THRYV-240)
- [x] **Backend Task:** `PlannerService.findForDate(date)` — the effective plan (one-time first, else weekday) — and the `planner/dates/:date` controller with `SetDatedPlanDto` validation. — [THRYV-241](https://zyrozhq.atlassian.net/browse/THRYV-241)
- [x] **Backend Task:** `WorkoutSessionsService` — `getDay`, `setExerciseDone`, `completeToday`, `getWeekSummary` use the effective plan; `isOneTime` in the response. — [THRYV-242](https://zyrozhq.atlassian.net/browse/THRYV-242)
- [x] **Testing Task:** `apps/backend/test/planner-dates.e2e-spec.ts` — all of Criteria 1–8, including the workout-session cases (kept in one spec so the story's tests live together). — [THRYV-243](https://zyrozhq.atlassian.net/browse/THRYV-243)
- [x] **Migration/Seed Task:** none — the collection is new and empty; existing data is untouched.

---

### **Out of Scope**

- Editing single entries of a date's plan (add / edit / delete one exercise) — 17-02.
- Listing which dates have one-time plans — 17-05 (admin calendar).
- Any iOS or admin UI — 17-02 / 17-05.
