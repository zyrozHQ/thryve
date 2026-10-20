# User Story: Seed the Rebuilt Catalog

**Story ID:** STORY-16-02
**Epic:** [EPIC-16 — Lyfta Catalog Rebuild](../epics/epic-16-lyfta-catalog-rebuild.md)
**Added:** 2026-10-18

**As the** owner of Thryve, **I want** the seed to load `dataset/catalog.json` with its new fields, **so that** a re-seed upgrades the catalog in place without losing planner entries, admin edits or hides.

---

### **Overview & Context**

The seed (`apps/backend/src/scripts/seed-exercises.ts`) reads `massaged_excersise.json` and upserts by `_id`, protecting custom exercises and `editedFields` (13-01) and never unhiding (13-09). The schema deliberately omits instructions (0% populated in the old data).

* **Depends On:** Story 16-01 (the file), Story 13-09 (never-unhide seed)

---

### **Acceptance Criteria**

- [x] **Criterion 1:** The `Exercise` schema gains optional `lyftaId`, `instructions: string[]`, `tips: string[]`, `overview`, `legacyImageUrl` and `legacyVideoUrl`. Each is absent, not empty, when the source has none (same rule as the existing optional fields).
- [x] **Criterion 2:** The seed reads `dataset/catalog.json` (the path is configurable; `massaged_excersise.json` stays as the input to 16-01). The source type is extended with the new snake_case fields.
- [x] **Criterion 3:** Re-seeding a database that holds the old catalog:
  - updates matched exercises **in place** (same `_id`)
  - inserts the Lyfta-only ones
  - hides the not-in-lyfta ones without deleting them
  - Planner entries and workout-session done ids all still resolve.
- [x] **Criterion 4:** Custom exercises, every `editedFields` field (including `hidden`) and existing hide dates are untouched. A field the admin edited keeps the admin's value even if Lyfta differs.
- [x] **Criterion 5:** Running the seed twice changes nothing the second time (`modifiedCount` 0).
- [x] **Criterion 6:** After re-seeding the local database, the Library and admin show Lyfta names, and planned exercises still appear in the Planner and Today's list.

Story is only "Done" when every criterion above is true **on the live app** — not just tests passing in isolation.

---

### **Technical Notes & Dependencies**

* **API Endpoints:** none changed here (16-04 exposes the fields).
* **Data-dependent tests:** the hard-coded counts in `exercises.e2e-spec.ts` and `seed-exercises.e2e-spec.ts` (5,125 / 4,216, Neck 54, …) are re-derived from the new file.
* **Dependencies:** 13-01 protection, 13-09 hide logic. `findByIdsIncludingHidden` keeps hidden planned exercises visible in the Planner.

---

### **Tasks**

- [x] **Backend Task:** schema fields; `toExerciseDocument` maps them; seed path → `catalog.json`.
- [x] **Testing Task:** seed e2e:
  - in-place update keeps `_id`
  - new insert; not-in-lyfta hidden
  - `editedFields` respected for the new fields
  - idempotent
  - a planner entry survives the re-seed
- [x] **Testing Task:** update the data-dependent counts.
- [x] **Migration/Seed Task:** re-seed the local (dev Atlas) database and check the Planner, Today's list and the admin.

---

### **Implementation Decisions**

- 2026-10-19 — refines 13-09's "never unhides": the seed records `hiddenReason` when it hides, and unhides only exercises with one once the catalog stops hiding them. Admin hides (`editedFields: hidden`) and older hides without a reason are never unhidden.
- 2026-10-19 — idempotence is checked on stored data excluding `updatedAt` (Mongoose bumps it on every upsert).

---

### **Out of Scope**

- Production (16-06).
- Showing the new fields anywhere (16-04, 16-05).
