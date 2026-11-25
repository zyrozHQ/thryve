# User Story: One-time Habits

**Story ID:** STORY-17-03
**Epic:** [EPIC-17 — One-time Plans](../epics/epic-17-one-time-plans.md)
**Added:** 2026-11-18  
**Jira:** [THRYV-235](https://zyrozhq.atlassian.net/browse/THRYV-235)

**As the** owner of Thryve, **I want** to add a habit for one specific date (e.g. "InBody scan", "Waist check"), **so that** one-off tasks show up on the right day next to my daily habits without becoming a routine.

---

### **Overview & Context**

Adds a third habit schedule, **One time**, next to Daily and Specific Days. Spec: [`docs/spec/spec.md#17-03`](../../spec/spec.md#17-03--one-time-habits).

* **Depends On:** Epics 03–04 (habits, daily tracking, sweep, streaks), Epic 10 (local reminders)

---

### **Acceptance Criteria**

- [x] **Criterion 1:** Create/Edit Habit offers Schedule **One time** with a date picker (today or later). The API accepts `repeat: "once"` with `date: "YYYY-MM-DD"` (required for once, rejected in the past).
- [x] **Criterion 2:** A one-time habit is due **only** on its date: it appears in that day's due list (Dashboard) next to the recurring ones, and can be checked off that day like any habit.
- [x] **Criterion 3:** One-time habits have **no streak**; the end-of-day sweep marks one missed only for its own date, and it never counts toward other habits' streaks.
- [x] **Criterion 4:** The Habits list shows upcoming one-time habits in their own "One time" group with their date, soonest first. *(Changed 2026-11-18:)* a one-time habit **leaves the list once it's ticked off or its date has passed** (done or missed). Its record is kept, it stays on that day's Dashboard (ticked), and unticking it the same day brings it back to the list.
- [x] **Criterion 5:** Reminders work for one-time habits (a single local notification on that date at `timeOfDay − remindBefore`).

Story is only "Done" when every criterion above is true **on the live app** — not just tests passing in isolation.

---

### **Technical Notes & Dependencies**

* **Schema:** `HabitRepeat.Once` + `date: string | null` on `habits`.
* **Backend:** due-list, sweep and streak services handle `once`; `streak` is always `0` for one-time habits (not `null`, so older app builds still decode).
* **iOS:** schedule picker, list grouping, reminder scheduling with a one-shot `UNCalendarNotificationTrigger` (full date components, `repeats: false`).

---

### **Tasks**

- [x] **Backend Task:** schema, DTO validation, due/sweep/streak handling. — [THRYV-248](https://zyrozhq.atlassian.net/browse/THRYV-248)
- [x] **iOS Task:** schedule picker "One time" + date, list grouping, one-shot reminder. — [THRYV-249](https://zyrozhq.atlassian.net/browse/THRYV-249)
- [x] **Testing Task:** backend e2e (create, due on date only, sweep, no streak); iOS view-model tests. — [THRYV-250](https://zyrozhq.atlassian.net/browse/THRYV-250)

---

### **Out of Scope**

- Date ranges ("23–29 Nov").
- Making it recurring — 17-04.
