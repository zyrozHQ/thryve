# User Story: End-of-Day Missed Habit Sweep & Streak Calculation

**As a** user
**I want to** have my missed habits correctly recorded at the end of the day, and my streaks accurately reflect consistency per scheduled day
**So that** my history and streak numbers are trustworthy, not just an approximation

---

### **Overview & Context**
The core of `docs/spec/spec.md#07--habit-scheduling--daily-tracking-model`: an end-of-day scheduled sweep writes a **"missed"** entry for every habit due that day with no completion — finalizing that day's complete historical record. Past dates are read directly from stored entries, **never recomputed** from current config. For **Specific Days** habits, each selected day tracks an **independent streak** (a miss on Wednesday doesn't affect Monday's or Friday's); the Habits-list row displays the **minimum** of the active per-day streaks.

* **Jira:** [THRYV-59](https://zyrozhq.atlassian.net/browse/THRYV-59)
* **Epic / Parent:** [Epic 04 — Daily Habit Tracking](../epics/epic-04-daily-habit-tracking.md)
* **Depends On:** [Story 04-02 — Check Off / Un-check a Habit for Today](./story-04-02-check-off-habit.md)

---

### **Acceptance Criteria**

- [x] **Criterion 1:** At end of day, every due-but-incomplete habit gets a "missed" entry written automatically.
- [x] **Criterion 2:** A past date's habit state is always read from stored entries (done/missed), never recomputed from the habit's current config — editing a schedule later doesn't rewrite history.
- [x] **Criterion 3:** For a Specific Days habit, each selected day's streak increments/resets independently of the others.
- [x] **Criterion 4:** The Habits list's displayed `STREAK: N DAYS` is the minimum of the active per-day streaks for that habit.
- [x] **Criterion 5:** A Daily habit has one streak that increments on completion and resets on a missed day.

---

### **Technical Notes & Dependencies**

* **API Endpoints:** None new user-facing — this is a scheduled background job (`@nestjs/schedule`) plus the streak-calculation logic consumed by `GET /habits` (Story 03-04).
* **Dependencies:** Story 04-02.
* **Security / Compliance:** N/A.

---

### **Tasks**

- [x] **Backend Task:** Scheduled cron job (end-of-day boundary — confirm local-device-midnight vs. server timezone at implementation time, per spec step 06/07's flagged open question) sweeping all habits' due dates and writing `missed` entries where no completion exists; streak-calculation service, per-day-of-week for Specific Days habits, wired into `GET /habits`'s response.
- [x] **iOS Task:** No new UI — this story makes Story 03-04's streak display accurate rather than stubbed. (Also picked up an optimistic ±1 streak nudge + a toggle-in-flight guard on `WorkoutViewModel.toggleHabit`, beyond the story's own minimum scope.)
- [x] **Testing Task:** Backend unit tests for the streak-calculation logic (consecutive completions, a miss resetting only its own day, minimum-of-streaks aggregation) and an e2e/integration test for the sweep job itself.
- [x] **Migration/Seed Task:** N/A.

---

### **Out of Scope**

* Any UI indicating a "missed" day distinctly (vs. just affecting the streak number) — flagged open in spec step 07, not addressed here.
* Push notifications reminding the user before a habit is about to be swept as missed — Epic 10 covers reminders, not this.
