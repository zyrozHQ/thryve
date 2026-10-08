# Epic: Weight Tracking

**Epic Goal:** Let the user log their body weight once a day and, later, see how it trends.

---

### Overview & Context

Added 2026-09-29 at the user's request, after the original 11 epics were built. Spec: [`docs/spec/spec.md#11-01`](../../spec/spec.md#11-01--log-todays-weight).

* **Execution Order:** Epic 11 (added after the MVP plan)
* **Jira:** [THRYV-142](https://zyrozhq.atlassian.net/browse/THRYV-142)
* **Depends On:** Epic 09 (Settings screen, Profile module)

---

### Scope

- Log today's weight (kg) from a Weight Log screen reached from Settings; one entry per day, editable only today
- Read-only history of past entries
- A Dashboard weight trend chart (Story 11-02)

---

### Stories in this Epic

- [x] [STORY-11-01 — Log Today's Weight](../stories/story-11-01-log-todays-weight.md)
- [x] [STORY-11-02 — Dashboard Weight Trend Chart](../stories/story-11-02-dashboard-weight-trend-chart.md)

---

### Definition of Done

- [x] Today's weight can be logged and corrected on the live app; past days are read-only and future days can't be logged.
- [x] Every story above is complete per its own Acceptance Criteria.

---

### Out of Scope

* LBS entry; goal tracking; Apple Health weight import.
