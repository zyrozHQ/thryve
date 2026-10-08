# User Story: View Today's Due Habits on Dashboard

**As a** user
**I want to** see every habit due today on the Dashboard, or a link to create one if I have none
**So that** I know exactly what to check off today, without hunting through the Habits tab

---

### **Overview & Context**
The Dashboard's Daily Habits preview, per `docs/spec/spec.md#07--habit-scheduling--daily-tracking-model`: despite the Stitch mock showing only 1–2 rows, this is the **complete list** of today's due habits (0 to N), computed **dynamically** from each habit's schedule at request time — not pre-materialized. Per `docs/spec/spec.md#08--habits-tab-gap-closing`: zero due habits shows an empty-state message as a tappable link to the Habits tab.

* **Jira:** [THRYV-57](https://zyrozhq.atlassian.net/browse/THRYV-57)
* **Epic / Parent:** [Epic 04 — Daily Habit Tracking](../epics/epic-04-daily-habit-tracking.md)
* **Depends On:** [Epic 03 — Habit Management](../epics/epic-03-habit-management.md) (habits must exist); [Story 00-04 — iOS App Shell & 4-Tab Navigation](./story-00-04-ios-app-shell-navigation.md)

---

### **Acceptance Criteria**

- [x] **Criterion 1:** The Dashboard shows every habit due today — Daily habits always, Specific Days habits only on their selected weekday(s).
- [x] **Criterion 2:** The list can render 0, 2, or N rows with no fixed cap.
- [x] **Criterion 3:** Each row shows streak, name/subtitle, and a circular toggle (empty ring = not done, filled check = done). **Note:** the toggle is a static empty ring for now — it's non-interactive until Story 04-02 adds actual check-off.
- [x] **Criterion 4:** With zero due habits, a tappable empty-state link to the Habits tab renders instead.
- [x] **Criterion 5:** The due-list is computed fresh on each Dashboard load for today (and would be correct for any future date, though only today is shown here) — never a stale/cached snapshot from creation time.

---

### **Technical Notes & Dependencies**

* **API Endpoints:** `GET /habits/due?date=` — dynamic computation from habit configs, not a stored due-list.
* **Dependencies:** Epic 03.
* **Security / Compliance:** N/A.

---

### **Tasks**

- [x] **Backend Task:** Habit-tracking service method computing "due today" by evaluating each habit's `repeat`/`selectedDays` against the requested date; `GET /habits/due?date=` endpoint.
- [x] **iOS Task:** Dashboard's Daily Habits preview section — dynamic row list, empty-state link to Habits tab. Lives on the placeholder `WorkoutView` for now (the real Dashboard doesn't exist until Epic 06/08) — see that view model's doc comment.
- [x] **Testing Task:** Backend e2e tests covering Daily (always due), Specific Days (due only on selected weekdays), and the zero-habits case.
- [x] **Migration/Seed Task:** N/A.

---

### **Out of Scope**

* Checking a habit off — [Story 04-02](./story-04-02-check-off-habit.md).
* Future-date due-list UI — only today's is shown on the Dashboard; the underlying computation supports future dates but no screen surfaces them yet.
