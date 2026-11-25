# User Story: Plan a Date's Workout on the iPhone

**Story ID:** STORY-17-02
**Epic:** [EPIC-17 — One-time Plans](../epics/epic-17-one-time-plans.md)
**Added:** 2026-11-18  
**Jira:** [THRYV-234](https://zyrozhq.atlassian.net/browse/THRYV-234)

**As the** owner of Thryve, **I want** to see, create and change the workout for a specific date on my iPhone, including just for today, **so that** my phone always shows what I'm actually doing that day.

---

### **Overview & Context**

iPhone side of 17-01, plus single-entry editing of a date's plan. It **replaces Epic 15's mechanism**: "+ Add exercise", delete, edit sets/reps/weight and swap on Today's list all edit **today's one-time plan** (created from the weekday's plan on the first change). Epic 15's UI decisions (buttons, labels, confirmation on swapping a DONE exercise) still apply.

Spec: [`docs/spec/spec.md#17-02`](../../spec/spec.md#17-02--plan-a-dates-workout-on-the-iphone).

* **Depends On:** 17-01

---

### **Acceptance Criteria**

- [x] **Criterion 1:** Tapping a **today or future** day on the Dashboard's week strip shows a **PLAN** button on the workout card ("Plan this day"), which opens a date editor with that date's plan (one-time or weekly) in the Planner's card layout.
- [x] **Criterion 2:** In the date editor: add (Library picker, duplicates blocked), delete, inline sets/reps/weight edit. The first change to a date without a one-time plan copies its weekday's plan into a new one-time plan, then applies the change.
- [x] **Criterion 3:** A date with a one-time plan shows a "One-time plan" label on the Dashboard's workout card, the date editor, and Today's list; "Reset to weekly plan" (with confirmation) removes it.
- [x] **Criterion 4:** "Move to…" moves a date's one-time plan to another today-or-future date (the Move sheet says an existing one-time plan on the target is replaced); the source date goes back to its weekday's plan.
- [x] **Criterion 5:** Today's list has **EDIT TODAY'S PLAN**, which opens the date editor for today (add / delete with confirmation / inline edit / **SWAP**), editing today's one-time plan; coming back reloads the list, and DONE states for exercises still in the list are kept. *(Changed 2026-11-18 during the build: one editor instead of duplicating Epic 15's per-card controls on Today's list.)*
- [x] **Criterion 6:** Past dates stay read-only (08-03 behavior).

Story is only "Done" when every criterion above is true **on the live app** — not just tests passing in isolation.

---

### **Technical Notes & Dependencies**

* **API Endpoints (new):** `POST /api/planner/dates/:date/exercises`, `PATCH` / `DELETE /api/planner/dates/:date/exercises/:entryId` (copy-on-first-write), `POST /api/planner/dates/:date/move` (`{ to }`); `POST .../swap` for 15-03's swap.
* **iOS:** reuse the Planner's card views and view model with a "date" mode; `debugLog` for request logging.

---

### **Tasks**

- [x] **Backend Task:** entry-level endpoints with copy-on-first-write; move; swap. — [THRYV-244](https://zyrozhq.atlassian.net/browse/THRYV-244)
- [x] **iOS Task:** date editor (Planner date mode), week-strip "Plan this day", One-time label, Reset, Move to… — [THRYV-245](https://zyrozhq.atlassian.net/browse/THRYV-245)
- [x] **iOS Task:** Today's list add / delete / edit / swap on today's one-time plan. — [THRYV-246](https://zyrozhq.atlassian.net/browse/THRYV-246)
- [x] **Testing Task:** backend e2e for the new endpoints; iOS view-model tests. — [THRYV-247](https://zyrozhq.atlassian.net/browse/THRYV-247)

---

### **Out of Scope**

- Planning past dates.
- Multi-date bulk edits on the phone (the skill and admin do that — 17-05).
