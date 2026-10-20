# User Story: New Body Parts & Equipment

**Story ID:** STORY-16-03
**Epic:** [EPIC-16 — Lyfta Catalog Rebuild](../epics/epic-16-lyfta-catalog-rebuild.md)
**Added:** 2026-10-18

**As the** owner of Thryve, **I want** Lyfta's extra body parts and equipment recognised everywhere, **so that** I can filter by them in the Library and the admin, and edit exercises that use them.

---

### **Overview & Context**

`packages/shared-types/src/exercise-catalog.ts` defines `BODY_PART_CATEGORIES` (15) and `EQUIPMENT_OPTIONS` (21). The admin's edit and filter DTOs validate against them (`@IsIn`), and the iOS Library's body-part chips and the admin's equipment select are built from them. Lyfta adds:
- **Body parts:** Plyometrics (117), Weightlifting (37), Yoga (26), Full body (16), Stretching (14).
- **Equipment:** EZ Barbell (51), Sled machine (35), Power Sled (14), Trap bar (6), Wheel roller (3), Olympic barbell (2), Hammer (1).

* **Depends On:** None (can land before 16-02; values unused until the re-seed)

---

### **Acceptance Criteria**

- [x] **Criterion 1:** `BODY_PART_CATEGORIES` and `EQUIPMENT_OPTIONS` include the new values. Existing values and their order are unchanged; new ones are appended.
- [x] **Criterion 2:** `GET /exercises?bodyPart=Plyometrics` (and each new body part) filters correctly. An invalid value is still rejected with a 400 Problem Details.
- [x] **Criterion 3:** The admin's filter bar and edit form offer the new values. Saving an exercise with one succeeds.
- [x] **Criterion 4:** The iOS Library shows chips for the new body parts and filters by them.
- [x] **Criterion 5:** `dataset/equipment.json` (or wherever the admin's names come from) and `docs/spec/spec.md#09` list the new values.

Story is only "Done" when every criterion above is true **on the live app** — not just tests passing in isolation.

---

### **Technical Notes & Dependencies**

* **API Endpoints:** `GET /exercises`, `GET/PATCH /admin/exercises` — validation only.
* **iOS:** check that the chip row scrolls with 20 chips; no layout change expected.

---

### **Tasks**

- [x] **Backend Task:** extend the shared constants.
- [x] **iOS Task:** body-part chips come from the extended list (mirror the constants in Swift if they're duplicated there).
- [x] **Testing Task:** e2e for a new body part filter and a new-equipment admin edit; admin RTL test for the select options.

---

### **Out of Scope**

- Renaming or merging existing categories (e.g. Band vs Resistance Band).
