# User Story: Browse & Filter Exercise Library

**As a** user
**I want to** search and filter the exercise library by body part
**So that** I can find exercises relevant to what I want to train, any time — independent of today's plan

---

### **Overview & Context**
Per `docs/spec/idea.md`'s "Immersive Exercise Library" and `docs/spec/spec.md#09--library-tab-data-reconciliation`: a search bar plus filter chips matching the real `body_parts` taxonomy exactly (15 categories with actual data, no grouping), **All** default-selected, active/inactive chip styling only (no per-category colors), full-bleed row list with neutral (uncolored) muscle-group tags.

* **Jira:** [THRYV-28](https://zyrozhq.atlassian.net/browse/THRYV-28)
* **Epic / Parent:** [Epic 02 — Exercise Library Foundation](../epics/epic-02-exercise-library-foundation.md)
* **Depends On:** [Story 02-01 — Exercise Dataset Seeded into MongoDB](./story-02-01-exercise-dataset-seeded.md); [Story 00-04 — iOS App Shell & 4-Tab Navigation](./story-00-04-ios-app-shell-navigation.md)

---

### **Acceptance Criteria**

- [x] **Criterion 1:** The Library tab shows a search bar and 16 filter chips (All + 15 real `body_parts` categories), All selected by default.
- [x] **Criterion 2:** Selecting a chip filters the list to exercises with that `bodyPart`; searching filters by name; both combine correctly.
- [x] **Criterion 3:** No filter chip or exercise-row muscle-group tag renders with a per-category color — active/inactive and neutral badges only.
- [x] **Criterion 4:** The list is performant/paginated for 5,125 total records (no full-list-at-once load on a mobile connection).

---

### **Technical Notes & Dependencies**

* **API Endpoints:** `GET /exercises?bodyPart=&search=&page=&limit=`
* **Dependencies:** Story 02-01.
* **Security / Compliance:** N/A — no auth, read-only public data within the app.

---

### **Tasks**

- [x] **Backend Task:** Exercises repository/service/controller — `GET /exercises` with filter/search/pagination, response DTO omitting `videoUrl`/`targetMuscles` when absent rather than nulling them.
- [x] **iOS Task:** Library home screen — search bar, filter chip row, paginated list matching the row style shared with the Habits list (per `docs/spec/idea.md`).
- [x] **Testing Task:** Backend e2e tests for filter/search/pagination combinations, including the "All" case and a category with a small result count (e.g. Neck, 62 exercises).
- [x] **Migration/Seed Task:** N/A — reuses Story 02-01's seed.

---

### **Out of Scope**

* Exercise detail view — [Story 02-03](./story-02-03-view-exercise-detail.md).
* Any create/edit/delete UI for exercises — this catalog is seed-only.
