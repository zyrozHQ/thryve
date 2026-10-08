# User Story: View Habits List

**As a** user
**I want to** see all my configured habits in one place, or a clear empty state if I haven't created any yet
**So that** I can review and manage what I'm tracking, and know how to get started if I have nothing set up

---

### **Overview & Context**
The Icon-Anchored List — the Habits tab's home view — per `docs/spec/idea.md` and `docs/spec/spec.md#08--habits-tab-gap-closing`: full-bleed rows (icon, `STREAK: N DAYS`, name, schedule line), **one row per habit config regardless of day count** (a Specific Days habit spanning multiple days still shows once, with the row's streak being the minimum of its active per-day streaks), no colored underline bar (dropped, confirmed decorative), and an empty-state message pointing at **+** when zero habits exist.

* **Jira:** [THRYV-42](https://zyrozhq.atlassian.net/browse/THRYV-42)
* **Epic / Parent:** [Epic 03 — Habit Management](../epics/epic-03-habit-management.md)
* **Depends On:** [Story 03-01 — Create a New Habit](./story-03-01-create-habit.md)

---

### **Acceptance Criteria**

- [x] **Criterion 1:** Every created habit appears as exactly one row, regardless of how many days it's scheduled for. *(Pulled forward into Story 03-01, live-verified against a user-supplied `docs/ui/HabbitList.html` reference — see that story's own file.)*
- [x] **Criterion 2:** Each row shows its icon, `STREAK: N DAYS` (the minimum of active per-day streaks for Specific Days habits), name, and schedule line (`DAILY @ HH:MM` or the selected days). *(Pulled forward — streak itself is still the backend's stubbed 0 until Epic 04's real calculation lands; the minimum-of-active-streaks display rule has nothing to compute against yet.)*
- [x] **Criterion 3:** No colored underline bar renders anywhere on this screen. *(Pulled forward — deliberately not ported from the mockup, per spec step 08.)*
- [x] **Criterion 4:** With zero habits, an empty-state message renders, pointing at the **+** button. *(Pulled forward.)*
- [x] **Criterion 5:** Tapping a row opens Edit Existing pre-filled (Story 03-02); tapping **+** opens it blank (Story 03-01). *(Completed as part of Story 03-02 — row tap now pushes the pre-filled form via `NavigationLink(value: habit)`.)*

---

### **Technical Notes & Dependencies**

* **API Endpoints:** `GET /habits` (list, including each habit's current streak — depends on Epic 04's tracking data for real streak values; returns 0/no-streak gracefully before any tracking data exists).
* **Dependencies:** Story 03-01. Full streak accuracy depends on [Epic 04 — Daily Habit Tracking](../epics/epic-04-daily-habit-tracking.md), but this story can ship with streak always 0 until then.
* **Security / Compliance:** N/A.

---

### **Tasks**

- [x] **Backend Task:** `GET /habits` list endpoint, response DTO including a `streak` field (stubbed at 0 until Epic 04 lands the real calculation). *(Done in Story 03-01.)*
- [x] **iOS Task:** Habits list screen — row rendering, empty state, and navigation to both create (Story 03-01) and edit (Story 03-02) are all done. **This story is now fully complete, entirely via pull-forward from 03-01/03-02/03-03 — no dedicated implementation work of its own was needed.**
- [x] **Testing Task:** Backend e2e test for the list endpoint (empty and populated cases). *(Done in Story 03-01.)* iOS empty-state rendering is visual/manual, not covered by a `HabitsViewModelTests` case.
- [ ] **Migration/Seed Task:** N/A.

---

### **Out of Scope**

* Marking a habit done for today — that's a Dashboard action ([Epic 04](../epics/epic-04-daily-habit-tracking.md)), not available on this screen by design.
* Real streak calculation logic — [Story 04-03](./story-04-03-end-of-day-missed-sweep-streaks.md).
