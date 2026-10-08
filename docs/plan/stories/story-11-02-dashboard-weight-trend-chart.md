# User Story: Dashboard Weight Trend Chart

**As a** user
**I want to** see my logged weight as a line chart on the Dashboard
**So that** I can tell at a glance which way it's trending

---

### **Overview & Context**
Requested by the user on 2026-09-29 — full spec: [`docs/spec/spec.md#11-02`](../../spec/spec.md#11-02--dashboard-weight-trend-chart). The Dashboard trend that Story 11-01's weight log was for.

* **Jira:** [THRYV-145](https://zyrozhq.atlassian.net/browse/THRYV-145)
* **Epic / Parent:** [Epic 11 — Weight Tracking](../epics/epic-11-weight-tracking.md)
* **Depends On:** [Story 11-01 — Log Today's Weight](./story-11-01-log-todays-weight.md)

---

### **Acceptance Criteria**

- [x] **Criterion 1:** A full-width Weight card sits directly below the Apple Health cards on the Dashboard.
- [x] **Criterion 2:** It shows a line chart of logged weight (kg) for the last 7 days by default, with a 7D / 30D toggle (30 days max).
- [x] **Criterion 3:** One point per logged day; the line connects logged days, skipping unlogged ones; the x-axis spans the whole selected range.
- [x] **Criterion 4:** The header shows the latest weight and the change over the selected range (latest minus earliest; hidden with fewer than two points).
- [x] **Criterion 5:** With nothing logged in the range, the card says "Log your weight to see your trend".
- [x] **Criterion 6:** Tapping the card opens the Weight Log screen; coming back refreshes the chart.

---

### **Technical Notes & Dependencies**

* **API Endpoints:** `GET /weight-logs?from=YYYY-MM-DD` — optional `from` (inclusive) added to Story 11-01's list endpoint; still newest first.
* **iOS:** Swift Charts (`LineMark` + `PointMark`).

---

### **Tasks**

- [x] **Backend Task:** optional, validated `from` query on `GET /weight-logs`.
- [x] **iOS Task:** `WeightTrendViewModel` (range, points, latest, change) + a Weight card on the Dashboard below the Apple Health cards, tappable into Weight Log.
- [x] **Testing Task:** Backend e2e for `from` (filtering, validation); iOS view-model tests (range → `from`, ordering, latest/change, empty/failure).
- [x] **Migration/Seed Task:** N/A.

---

### **Out of Scope**

* Ranges beyond 30 days; goal-weight line; smoothing/averages; LBS.
