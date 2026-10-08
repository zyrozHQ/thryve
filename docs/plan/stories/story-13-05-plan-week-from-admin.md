# User Story: Plan the Week from Admin

**As the** app owner
**I want** to build each weekday's workout plan from the admin web app
**So that** planning a week on a laptop is faster than on the phone

---

### **Overview & Context**
Per [`docs/spec/spec.md#13-05`](../../spec/spec.md#13-05--plan-the-week-from-admin). This is a web view over the **same Planner data** the iPhone app uses (Epic 05). It reuses the existing `/planner/:day` endpoints unchanged; Story 13-01 lets them accept the admin key. The rules match the app's: append at the end with 3 sets / 10 reps / no weight, and duplicates are blocked.

* **Jira:** [THRYV-176](https://zyrozhq.atlassian.net/browse/THRYV-176)
* **Epic / Parent:** [Epic 13 — Exercise Admin](../epics/epic-13-exercise-admin.md)
* **Depends On:** [Story 13-02 — Admin Web App & Exercise Browser](./story-13-02-admin-web-app-exercise-browser.md); [Epic 05 — Weekly Exercise Planning](../epics/epic-05-weekly-exercise-planning.md)

---

### **Acceptance Criteria**

- [ ] **Criterion 1:** A Planner page shows Monday–Sunday with each day's exercises (name, image, sets/reps/weight) — the same data as the iPhone Planner.
- [ ] **Criterion 2:** Adding an exercise to a day uses a catalog picker with search and body-part filter; it's appended with 3 sets / 10 reps / no weight; an exercise already in that day shows "Already in <Day>'s plan" and can't be added again.
- [ ] **Criterion 3:** Sets, reps and weight can be edited inline, with the same validation as the app.
- [ ] **Criterion 4:** An exercise can be removed from a day.
- [ ] **Criterion 5:** Changes appear in the iPhone Planner and Dashboard on next load.

Story is only "Done" when every criterion above is true **on the live app** — not just tests passing in isolation.

---

### **Technical Notes & Dependencies**

* **API Endpoints:** Existing `GET /planner/:day`, `POST /planner/:day/exercises` (409 on duplicate), `PATCH /planner/:day/exercises/:entryId`, `DELETE /planner/:day/exercises/:entryId`. No new backend endpoints.
* **Dependencies:** Story 13-01 (admin key accepted by app endpoints), Story 13-02 (table/filters reused as the picker).
* **Security / Compliance:** N/A.

---

### **Tasks**

- [ ] **Web Task:** Weekly Planner page (Mon–Sun) on the existing planner endpoints. — [THRYV-194](https://zyrozhq.atlassian.net/browse/THRYV-194)
- [ ] **Web Task:** Catalog picker, add, inline edit and delete, with duplicate handling. — [THRYV-195](https://zyrozhq.atlassian.net/browse/THRYV-195)
- [ ] **Testing Task:** Web tests for add, duplicate, edit and delete; a manual check on the iPhone Planner. — [THRYV-196](https://zyrozhq.atlassian.net/browse/THRYV-196)
- [ ] **Backend Task:** N/A — the endpoints are reused.
- [ ] **Migration/Seed Task:** N/A.

---

### **Out of Scope**

* Reordering exercises within a day; copying a day's plan to another day; named workout templates.
