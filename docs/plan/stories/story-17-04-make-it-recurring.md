# User Story: Make It Recurring

**Story ID:** STORY-17-04
**Epic:** [EPIC-17 — One-time Plans](../epics/epic-17-one-time-plans.md)
**Added:** 2026-11-18  
**Jira:** [THRYV-236](https://zyrozhq.atlassian.net/browse/THRYV-236)

**As the** owner of Thryve, **I want** to turn a one-time workout or habit into a recurring one, **so that** something that has become a routine moves into my weekly plan without re-entering it.

---

### **Overview & Context**

Spec: [`docs/spec/spec.md#17-04`](../../spec/spec.md#17-04--make-it-recurring).

* **Depends On:** 17-01, 17-02, 17-03; reuses 14-01's clone logic for the workout side

---

### **Acceptance Criteria**

- [x] **Criterion 1:** A date's one-time workout offers "Make it recurring…": pick a weekday, then **Replace** that weekday's plan or **Add** to it (duplicates skipped); a message says how many exercises were copied/skipped.
- [x] **Criterion 2:** The one-time plan itself is kept (it still applies to its own date).
- [x] **Criterion 3:** A one-time habit offers "Make it recurring": Edit Habit opens with the schedule switched to Daily (changeable to Specific Days); saving removes its date and starts a normal streak from that day. Its completion on its original date is kept.

Story is only "Done" when every criterion above is true **on the live app** — not just tests passing in isolation.

---

### **Technical Notes & Dependencies**

* **API Endpoints:** `POST /api/planner/dates/:date/make-recurring` (`{ day, mode: 'replace' | 'add' }`) → `{ day, copied, skipped }`; habits use the existing `PATCH /habits/:id` with `repeat` changed.

---

### **Tasks**

- [x] **Backend Task:** make-recurring endpoint (skip-duplicates and hidden-exercise logic, reusable by 14-01); habit `once` → recurring transition clears `date`. — [THRYV-251](https://zyrozhq.atlassian.net/browse/THRYV-251)
- [x] **iOS Task:** actions and sheets on the date editor and Edit Habit. — [THRYV-252](https://zyrozhq.atlassian.net/browse/THRYV-252)
- [x] **Testing Task:** backend e2e for replace/add/skips and the habit transition. — [THRYV-253](https://zyrozhq.atlassian.net/browse/THRYV-253)

---

### **Out of Scope**

- Turning a recurring item back into one-time.
