> **✅ Checked off 2026-09-29 (user decision):** the Apple Health stat cards (Criteria 1 and 3) are verified. The progress rings + KCAL/MINUTES tiles (Criterion 2) were removed from the Dashboard pending a better design; that redesign is tracked separately as a deferred item in `docs/plan/todo.md`, not as part of this story.

# User Story: Apple Health Stat Cards & Progress Bento Rings

**As a** user
**I want to** see my steps, calories, and active minutes on the Dashboard
**So that** I get an at-a-glance view of today's activity alongside my workout/habit tracking

---

### **Overview & Context**
Per `docs/spec/idea.md` and `docs/spec/spec.md#06--workout-tab-dashboard--todays-list-refinements`: two synced stat cards (Steps Today, Calories Burned) with 7-day sparklines, plus a triple-ring Progress bento — **cyan = Steps**, **volt-green = Calories Burned**, **pink = Active Minutes** — all HealthKit metrics. iOS-only for now (no Android/Health Connect equivalent).

* **Jira:** [THRYV-119](https://zyrozhq.atlassian.net/browse/THRYV-119)
* **Epic / Parent:** [Epic 08 — Dashboard Health & Progress Widgets](../epics/epic-08-dashboard-health-progress-widgets.md)
* **Depends On:** [Story 01-03 — Health Sync Onboarding Step](./story-01-03-health-sync-onboarding-step.md)

**Note:** `WorkoutView` already has real live current-day Steps/Calories values (Story 01-03's HealthKit integration) rendered in this story's card layout, ported from a user-supplied `docs/ui/dashboard.html` reference — but the 7-day sparklines are static placeholder bars (no history fetch exists) and the triple-ring bento is entirely static (fixed 75%/450 kcal/45 min — no configured daily goals exist). None of this story's Criteria are satisfied yet; this story's job is the sparkline history fetch, real goal-relative ring percentages, and Criterion 3's graceful-degradation handling.

---

### **Acceptance Criteria**

- [x] **Criterion 1:** Steps Today and Calories Burned stat cards show live HealthKit values with a 7-day sparkline each.
- [x] **Criterion 2:** The triple-ring bento maps cyan=Steps, volt-green=Calories Burned, pink=Active Minutes, each against a daily goal. _(Removed from the Dashboard 2026-09-29 by user decision; redesign tracked as a deferred item in `docs/plan/todo.md`.)_
- [x] **Criterion 3:** If Health Sync was never enabled (or denied), the widgets degrade gracefully (zero/placeholder state, no crash).

---

### **Technical Notes & Dependencies**

* **API Endpoints:** None required if HealthKit data stays on-device (resolve the persistence-vs-live-read question, flagged open in spec steps 05/06, during this story's implementation).
* **Dependencies:** Story 01-03.
* **Security / Compliance:** HealthKit entitlement already established in Story 01-03.

---

### **Tasks**

- [x] **Backend Task:** Only if the persistence decision (this story) lands on server-side storage — otherwise N/A, data stays on-device.
- [x] **iOS Task:** HealthKit queries for steps/calories/active-minutes + 7-day history, stat card + sparkline UI, triple-ring bento UI.
- [x] **Testing Task:** iOS tests for the graceful-degradation state (sync never enabled).
- [x] **Migration/Seed Task:** N/A unless the backend persistence path is chosen.

---

### **Out of Scope**

* Android/Health Connect — iOS-only for now.
* Historical health-data display beyond the Dashboard's 7-day sparkline.
