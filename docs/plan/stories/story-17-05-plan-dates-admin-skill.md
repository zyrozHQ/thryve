# User Story: Plan Dates from the Admin App and the Coach Skill

**Story ID:** STORY-17-05
**Epic:** [EPIC-17 — One-time Plans](../epics/epic-17-one-time-plans.md)
**Added:** 2026-11-18  
**Jira:** [THRYV-237](https://zyrozhq.atlassian.net/browse/THRYV-237)

**As the** owner of Thryve, **I want** to plan the coming weeks date by date from my laptop — by hand in the admin app or through `/recommend-exercise` — **so that** a whole week (or more) lands in the app in one go.

---

### **Overview & Context**

Spec: [`docs/spec/spec.md#17-05`](../../spec/spec.md#17-05--plan-dates-from-the-admin-app-and-the-coach-skill).

* **Depends On:** 17-01 (and 17-02's entry endpoints for the admin's inline edits)

---

### **Acceptance Criteria**

- [x] **Criterion 1:** `GET /api/planner/dates?from=&to=` (max 93 days) lists every date in the range with its effective plan summary: `date`, `day`, `isOneTime`, `exerciseCount`.
- [x] **Criterion 2:** The admin app has a **Calendar** view (week rows, ~3 months): one-time dates are marked; clicking a date opens the date editor (same interactions as the weekly planner), with Reset and Move to….
- [x] **Criterion 3:** `/recommend-exercise week` (and `plan <dates>`) writes **dated** plans for the given dates through `PUT /planner/dates/:date`, after a dry-run diff and the usual "Production / Local / Not now" question; it no longer overwrites the weekly planner.
- [x] **Criterion 4:** The skill asks for the week's office / trip days and lays the rotation out over the dates using the profile's rules.

Story is only "Done" when every criterion above is true **on the live app** — not just tests passing in isolation.

---

### **Tasks**

- [x] **Backend Task:** range listing endpoint. — [THRYV-254](https://zyrozhq.atlassian.net/browse/THRYV-254)
- [x] **Admin Task:** Calendar view and date editor (React + Vite, `apps/admin`). — [THRYV-255](https://zyrozhq.atlassian.net/browse/THRYV-255)
- [x] **Skill Task:** `planner_sync.py` gains `show-dates START END`, `apply-dates --plan {date: [...]}` (one `PUT` per date, `--dry-run`) and `reset-dates`; SKILL.md's sync section writes dated one-time plans (never the weekly plan), and `week` asks for office/trip days and plans all 7 dates. — [THRYV-256](https://zyrozhq.atlassian.net/browse/THRYV-256)
- [x] **Testing Task:** backend e2e for the listing; admin Vitest tests for the calendar and editor. — [THRYV-257](https://zyrozhq.atlassian.net/browse/THRYV-257)

---

### **Out of Scope**

- Planning more than ~3 months at once.
