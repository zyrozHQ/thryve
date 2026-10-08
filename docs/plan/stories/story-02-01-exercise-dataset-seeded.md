# User Story: Exercise Dataset Seeded into MongoDB

**As a** developer
**I want to** a repeatable seed script that imports the real exercise dataset into MongoDB
**So that** the Library, Planner, and Today's List features all have real data to browse, search, and plan against from day one

---

### **Overview & Context**
Per `docs/spec/spec.md#09--library-tab-data-reconciliation`: the exercise catalog is seeded from `dataset/massaged_excersise.json` (5,125 exercises) into our own MongoDB — not called live from an external API, read-only in-app, reseedable when the source dataset changes.

* **Jira:** [THRYV-27](https://zyrozhq.atlassian.net/browse/THRYV-27)
* **Epic / Parent:** [Epic 02 — Exercise Library Foundation](../epics/epic-02-exercise-library-foundation.md)
* **Depends On:** [Story 00-02 — Backend Application Scaffold & Health Check](./story-00-02-backend-scaffold-health-check.md)

---

### **Acceptance Criteria**

- [x] **Criterion 1:** Running the seed script imports all 5,125 exercises into MongoDB with the schema fields from the source data intact (`name`, `imageUrl`, `videoUrl`, `equipments`, `bodyParts`, `exerciseType`, `targetMuscles`, `synergistMuscles`, `relatedExercises`, `sortPriority`).
- [x] **Criterion 2:** Fields absent in the source (video, target muscles) are stored as genuinely absent/undefined, not empty strings or nulls that would render as broken UI.
- [x] **Criterion 3:** Re-running the seed script is safe (idempotent — doesn't duplicate records) so it can be re-run when the dataset changes.
- [x] **Criterion 4:** Description, Instructions, and Key Tips are **not** stored at all (0% populated in source, dropped per spec step 09) — no schema fields exist for them.

---

### **Technical Notes & Dependencies**

* **API Endpoints:** None — this is a script, not an HTTP endpoint.
* **Dependencies:** Story 00-02 (needs a working DB connection).
* **Security / Compliance:** N/A.

---

### **Tasks**

- [x] **Backend Task:** `apps/backend/src/modules/exercises/schemas/exercise.schema.ts`; `apps/backend/src/scripts/seed-exercises.ts` reading `dataset/massaged_excersise.json` and upserting by source `id`.
- [x] **iOS Task:** N/A.
- [x] **Testing Task:** A script-level test (or a `*.spec.ts` against a test DB) asserting record count == 5,125 and spot-checking a known record's shape after seeding.
- [x] **Migration/Seed Task:** This story **is** the migration/seed task — first population of the `exercises` collection.

---

### **Out of Scope**

* The `GET /exercises` browse/search/filter API — [Story 02-02](./story-02-02-browse-filter-exercise-library.md).
* Any reseed-trigger mechanism (cron, admin command) beyond manually running the script — flagged open in spec step 09.
