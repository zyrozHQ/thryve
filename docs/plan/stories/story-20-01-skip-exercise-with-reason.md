# User Story: Skip an Exercise with a Reason

**As a** user
**I want to** skip an exercise and say why
**So that** I (and the coach) can see why a day's exercise wasn't done

---

### **Overview & Context**
Per [`docs/spec/spec.md#20-01`](../../spec/spec.md#20-01--skip-an-exercise-with-a-reason). Designed with the owner on 2026-12-03. Their choices:
- The reason is **required**.
- **Complete Workout** unlocks once every exercise is done **or** skipped (even all skipped).
- Reasons show on **past days**, in the **Workout Diary** and to the **coach skill**.
- **PWA + backend only**; the iPhone app keeps working unchanged.

* **Jira:** none yet
* **Epic / Parent:** [Epic 20 — Skip an Exercise](../epics/epic-20-skip-exercise.md)
* **Depends On:** [06-02](./story-06-02-mark-exercise-done.md), [06-05](./story-06-05-complete-workout-summary.md), [07-02](./story-07-02-view-workout-session-detail.md), [08-03](./story-08-03-calendar-day-workout-view.md)

---

### **Acceptance Criteria**

- [x] **Criterion 1:** Each exercise on today's workout (PWA) shows **MARK AS DONE** and **SKIP**. SKIP opens a sheet with a required Reason text area (1–200 characters after trimming); Skip exercise is disabled until it has text.
- [x] **Criterion 2:** A skipped exercise shows a **SKIPPED** pill and its reason; tapping the pill offers **Undo skip** and **Edit reason**. Done and skipped are exclusive: marking done clears a skip and skipping clears done.
- [x] **Criterion 3:** **COMPLETE WORKOUT** unlocks once every exercise is done or skipped; the backend enforces the same rule (409 otherwise). The completion summary shows done and skipped counts.
- [x] **Criterion 4:** A past day (read-only) shows DONE, SKIPPED with its reason, or NOT DONE for each exercise.
- [x] **Criterion 5:** The Workout Diary's session detail lists the skipped exercises with their reasons.
- [x] **Criterion 6:** The coach skill can list a date range's done and skipped exercises with reasons (`planner_sync.py show-log`).
- [x] **Criterion 7:** The iPhone app keeps working: `isDone` and the existing PATCH are unchanged.

Story is only "Done" when every criterion above is true **on the live app** — not just tests passing in isolation.

---

### **Technical Notes & Dependencies**

* **API Endpoints:** `PUT /workout-sessions/today/exercises/:exerciseId/skip` `{ reason }` → the exercise with `status: 'skipped'`, `skipReason`; `DELETE …/skip` → back to open, returning the exercise. Day/today responses add `status` (`open` | `done` | `skipped`) and `skipReason` per exercise. `POST /today/complete` accepts done-or-skipped and returns `skippedCount`. `GET /workout-sessions/:id` adds `skippedCount` and `skipped: [{ exerciseId, name, reason }]`.
* **Data:** `workout_sessions.skipped: [{ exerciseId, name, reason, skippedAt }]` (name kept so the diary still reads after a plan edit).
* **Security / Compliance:** N/A.

---

### **Tasks**

- [x] **Backend Task:** schema field, skip/unskip endpoints, exclusive done/skip, completion rule, day and detail responses.
- [x] **Web Task (PWA):** SKIP button and reason sheet, SKIPPED pill with undo/edit, completion rule and summary, past-day and diary display.
- [x] **Coach skill Task:** `planner_sync.py show-log <first> <last>` and a line in SKILL.md to read recent skips.
- [x] **Testing Task:** e2e cases in `workout-sessions.e2e-spec.ts`; PWA flow tests.
- [x] **Migration/Seed Task:** N/A (field defaults to empty).

---

### **Out of Scope**

* Skip on the iPhone app; skipping a whole day; admin display.
