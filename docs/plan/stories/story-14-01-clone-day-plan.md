# User Story: Clone a Day's Plan

**As a** user
**I want to** fill a day's plan by cloning another day's exercises
**So that** I don't have to rebuild the same workout exercise by exercise

---

### **Overview & Context**
Per [`docs/spec/spec.md#14-01`](../../spec/spec.md#14-01--clone-a-days-plan). Designed with the user on 2026-10-08. Their choices:
- **"Clone from…"** on the day being filled, not "copy to".
- Clone **always appends** to the end and skips duplicates; nothing is replaced.
- Sets, reps and weight are copied.
- Available on the iPhone **and** in the admin's weekly planner.

Today's workout is read live from today's plan, with DONE state kept per exercise, so cloning into today changes today's workout immediately.

* **Jira:** [THRYV-206](https://zyrozhq.atlassian.net/browse/THRYV-206)
* **Epic / Parent:** [Epic 14 — Planner Enhancements](../epics/epic-14-planner-enhancements.md)
* **Depends On:** [Story 05-02 — Add an Exercise to a Day's Plan](./story-05-02-add-exercise-to-plan.md) (duplicate rule, append-at-end); [Story 13-05 — Plan the Week from Admin](./story-13-05-plan-week-from-admin.md) for the admin task only

---

### **Acceptance Criteria**

- [x] **Criterion 1:** The iPhone Exercise Planner has a "Clone from…" action for the selected day; the picker lists the other six days with their exercise counts, and days with no exercises can't be picked.
- [x] **Criterion 2:** Cloning appends the source day's exercises to the end of the target day, in the source's order, with their sets, reps and weight; nothing already in the target is removed or changed.
- [x] **Criterion 3:** Exercises already in the target day are skipped, and a result message says how many were copied and skipped (e.g. "Copied 5 exercises from Monday · 2 already in Thursday were skipped"); if all are duplicates it says "Nothing to copy — Thursday already has all of Monday's exercises."
- [x] **Criterion 4:** Cloned entries are independent: editing or deleting them doesn't affect the source day.
- [x] **Criterion 5:** Cloning into today updates today's workout immediately; already-done exercises stay done and new ones appear not done. If today already has its own customized list ([15-01](./story-15-01-add-delete-todays-exercises.md)), the clone only changes the weekly plan and today keeps its list.
- [x] **Criterion 6:** The admin's weekly planner (13-05) offers the same "Clone from…" on each day column, using the same endpoint.

Story is only "Done" when every criterion above is true **on the live app** — not just tests passing in isolation.

---

### **Technical Notes & Dependencies**

* **API Endpoints:** `POST /planner/:day/clone-from/:sourceDay` → the updated day plus `copied`, `skippedDuplicates`, `skippedHidden` counts. 400 when source equals target or a day is invalid; 200 with `copied: 0` when there's nothing new.
* **Dependencies:** `planner.controller.ts` / `planner.service.ts` / `planner.repository.ts` (lazy day-document creation as in 05-02); `Features/Planner` (`PlannerView`, `PlannerViewModel`); the admin planner from 13-05; hidden exercises from 13-04 are skipped.
* **Security / Compliance:** N/A.

---

### **Tasks**

- [x] **Backend Task:** `POST /planner/:day/clone-from/:sourceDay`, which appends copies, skips duplicates and hidden exercises, and returns the counts. — [THRYV-207](https://zyrozhq.atlassian.net/browse/THRYV-207)
- [x] **iOS Task:** Planner "Clone from…" action, source-day picker with counts, and the result message. — [THRYV-208](https://zyrozhq.atlassian.net/browse/THRYV-208)
- [x] **Web Task:** Admin weekly planner "Clone from…" on each day column (after 13-05). — [THRYV-209](https://zyrozhq.atlassian.net/browse/THRYV-209)
- [x] **Testing Task:** Clone e2e cases, iOS view-model tests, and an admin web test. — [THRYV-210](https://zyrozhq.atlassian.net/browse/THRYV-210)
- [x] **Migration/Seed Task:** N/A.

---

### **Out of Scope**

* Replacing a day's plan with another (the user chose append-only); copying to several days at once; reordering; named templates.
