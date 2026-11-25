# User Story: Bulk Hide/Unhide & Equipment Filter

**Story ID:** STORY-13-08
**Epic:** [EPIC-13 — Exercise Admin](../epics/epic-13-exercise-admin.md)
**Added:** 2026-10-18 (user request after live-checking 13-02..13-05)  
**Jira:** [THRYV-238](https://zyrozhq.atlassian.net/browse/THRYV-238)

---

### **Overview & Context**

**As the** owner of Thryve, **I want to** filter the admin exercise browser by equipment and hide or unhide many exercises at once, **so that** I can clean up the catalog (e.g. hide every exercise for equipment I don't have) without opening each exercise.

Builds on 13-02's browser and 13-04's single hide/unhide.

---

### **Acceptance Criteria**

- [ ] **Criterion 1:** An Equipment filter (from the known equipment list) combines with search, body part, Missing and Show hidden, for both the list and the Missing counts.
- [ ] **Criterion 2:** Each row has a checkbox, and a header checkbox selects every row on the current page. The selection clears when the filters or the page change.
- [ ] **Criterion 3:** With rows selected, a bar shows "N selected" with Hide, Unhide and Clear actions.
- [ ] **Criterion 4:** Hide asks for confirmation, then hides every selected exercise in one request; Unhide restores them in one request. The list and counts refresh, and the selection clears.
- [ ] **Criterion 5:** Bulk hide has the same effect on the iPhone app as 13-04's single hide (Library, search, Related Exercises, Planner add flow; already-planned cards still render).
- [ ] **Criterion 6:** Once every row on the page is selected and more exercises match, "Select all N matching exercises" selects every exercise the current filters (incl. Missing and Show hidden) match, on every page; Hide/Unhide then apply to all of them (Hide confirms with the count). Paging keeps it; unticking a row drops back to that page's rows; a filter change clears it.

Story is only "Done" when every criterion above is true **on the live app** — not just tests passing in isolation.

---

### **Technical Notes & Dependencies**

* **API Endpoints:** `GET /admin/exercises` and `/stats` gain `equipment=`; new `POST /admin/exercises/hide-batch` / `unhide-batch` with `{ ids: string[] }` (1–100 Mongo ids), and `POST /admin/exercises/hide-matching` / `unhide-matching` whose body is the browser's filters (`search`, `bodyPart`, `equipment`, `missing`, `includeHidden`) — both → `{ updated: number }`. Unknown ids are skipped; exercises already in the target state aren't counted.
* **Dependencies:** Story 13-02 (browser, filters), Story 13-04 (hide via `deletedAt`); `EQUIPMENT_OPTIONS` in `@shared-types`.
* **Security / Compliance:** Admin key only, like every `/admin/*` route.

---

### **Tasks**

- [ ] **Backend Task:** `equipment` filter on the admin list and stats; `hide-batch` / `unhide-batch` and `hide-matching` / `unhide-matching` endpoints. — [THRYV-258](https://zyrozhq.atlassian.net/browse/THRYV-258)
- [ ] **Web Task:** Equipment dropdown; row/page checkboxes, selection bar with Hide (confirm) / Unhide / Clear and "Select all N matching". — [THRYV-259](https://zyrozhq.atlassian.net/browse/THRYV-259)
- [ ] **Testing Task:** Backend e2e for the equipment filter and batch hide/unhide; web tests for the filter, selection and bulk actions. — [THRYV-260](https://zyrozhq.atlassian.net/browse/THRYV-260)
- [ ] **Migration/Seed Task:** N/A.

---

### **Out of Scope**

- Picking individual rows across several pages (only "this page" or "all matching").
- Multi-select equipment filter.
