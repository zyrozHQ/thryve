# Epic: Exercise Library Foundation

**Epic Goal:** Seed the real exercise dataset into MongoDB and let the user browse, filter, search, and view exercise detail — a read-only reference catalog that every workout-planning epic depends on.

---

### Overview & Context

Covers `docs/spec/idea.md`'s "Immersive Exercise Library" and "Exercise Video Demo" screens, fully reconciled against the real dataset in `docs/spec/spec.md#09--library-tab-data-reconciliation`.

* **Execution Order:** Epic 02 of 10
* **Jira:** [THRYV-26](https://zyrozhq.atlassian.net/browse/THRYV-26)
* **Depends On:** Epic 00 (Foundation & Tooling).

---

### Scope

- Seed script importing `dataset/massaged_excersise.json` (5,125 exercises) into MongoDB
- Library home screen: search + 15-category filter chips (matching real `body_parts` data exactly, no grouping), neutral (uncolored) tags
- Exercise Video Demo detail screen: video/Target Muscles sections that drop per-exercise when missing data; Description/Instructions/Key Tips dropped entirely (0% populated in source data)

---

### Stories in this Epic

- [x] [STORY-02-01 — Exercise Dataset Seeded into MongoDB](../stories/story-02-01-exercise-dataset-seeded.md)
- [x] [STORY-02-02 — Browse & Filter Exercise Library](../stories/story-02-02-browse-filter-exercise-library.md)
- [x] [STORY-02-03 — View Exercise Detail](../stories/story-02-03-view-exercise-detail.md)

---

### Definition of Done

- [x] All 5,125 exercises are queryable via the backend, correctly reflecting missing-field cases (no video, no target muscles).
- [x] The Library screen is fully browsable/searchable/filterable on the live app, matching `docs/spec/spec.md#09`'s taxonomy exactly.
- [x] Every story above is complete per its own Acceptance Criteria.

---

### Out of Scope

* Any create/edit/delete UI for exercises — the catalog is seed-only, reseeded via script when source data changes, not edited in-app.
* `equipments`-based filtering, custom `sortPriority` ordering — deliberately unused per spec step 09's Out of Scope notes.
* ~~`related_exercises`-powered UI~~ — reversed by a user follow-up on Story 02-03: now surfaced as a "Related Exercises" section on Exercise Video Demo (see `docs/spec/spec.md#09` and the story's own file).
