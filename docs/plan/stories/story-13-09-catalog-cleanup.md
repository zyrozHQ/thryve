# User Story: Exercise Catalog Cleanup

**Story ID:** STORY-13-09
**Epic:** [EPIC-13 — Exercise Admin](../epics/epic-13-exercise-admin.md)
**Added:** 2026-10-18 (after comparing the catalog with `dataset/exercises-dataset`)  
**Jira:** [THRYV-239](https://zyrozhq.atlassian.net/browse/THRYV-239)

---

### **Overview & Context**

**As the** owner of Thryve, **I want** the exercise catalog's data problems fixed at the source, **so that** the Library shows clear, distinct exercise names and no entries that aren't real, usable exercises.

Analysis of `dataset/massaged_excersise.json` (5,125 exercises) found:
- 1,371 names end in a space: a variant whose tag was lost (`'Burpee '` is *Burpee (female)*). The media filename still carries the full name.
- After restoring those, 134 names still repeat, mostly without their equipment ("Incline Bench Press" ×3: dumbbell, barbell, cable); a few are the same exercise twice.
- 437 male/female variants; 108 exercises exist in both.
- 108 exercises carry a bare numeric equipment id (5, 7, 14, 17, 18, 26, 28) instead of a name.
- 42 entries are muscle-reference entries ("Deltoid"), not exercises.
- Re-running the seed set `deletedAt: null` on every exercise, unhiding everything hidden in the admin.

Decisions (user, 2026-10-18): fix the seed JSON with a script and re-seed; hide female variants where a male/untagged one exists; hide numeric-equipment exercises for now; images/videos are out of scope (separate R2 script later).

---

### **Acceptance Criteria**

- [ ] **Criterion 1:** `dataset/scripts/clean_catalog.py` fixes `massaged_excersise.json` in place (`--dry-run` reports only) and writes a CSV of every change (id, old name, new name, hidden reason). Running it twice changes nothing the second time.
- [ ] **Criterion 2:** Names ending in a space get their full name back from the media filename (keeping the original spelling of the part they already had); when the filename doesn't extend the name, the name is just trimmed.
- [ ] **Criterion 3:** A name still shared by several exercises takes its fuller name from the media filename (e.g. "Dumbbell Incline Bench Press"); exercises that are genuinely the same (same name, equipment and body parts) keep one copy visible (the one with the most media) and hide the rest.
- [ ] **Criterion 4:** Marked hidden in the JSON (`"hidden": true` + `"hidden_reason"`): female variants whose male/untagged version exists, exercises with a numeric equipment id, and muscle-reference entries.
- [ ] **Criterion 5:** The seed hides an exercise the JSON marks hidden, keeps an already-hidden exercise's original hide date, and **never unhides** an exercise.
- [ ] **Criterion 6:** Hiding or unhiding an exercise in the admin (single, selected or all matching) records `hidden` in its `editedFields`, so a re-seed respects the admin's choice.
- [ ] **Criterion 7:** After re-seeding the local database, the Library and the admin show the cleaned names and none of the hidden exercises.

Story is only "Done" when every criterion above is true **on the live app** — not just tests passing in isolation.

---

### **Technical Notes & Dependencies**

* **API Endpoints:** none new; the admin hide/unhide endpoints (13-04, 13-08) now also `$addToSet` `editedFields: 'hidden'`.
* **Seed:** `seedExercises(appContext, sources?)`; `deletedAt` leaves the `$set`. New documents get `deletedAt` from `$setOnInsert` (now if hidden, else null); an existing one is hidden by a pipeline update only when the source says hidden, it isn't hidden yet and `hidden` isn't in `editedFields`.
* **Dependencies:** Story 13-01 (`editedFields` protection), 13-04/13-08 (hide). Hidden exercises already in a Planner day still render (13-04).
* **Production:** run the seed against production only after this ships (the old seed would unhide everything).

---

### **Tasks**

- [ ] **Data Task:** `clean_catalog.py` + unit tests (`dataset/scripts/test_clean_catalog.py`); run it and commit the cleaned JSON. — [THRYV-261](https://zyrozhq.atlassian.net/browse/THRYV-261)
- [ ] **Backend Task:** seed hides from the source and never unhides; admin hide/unhide records `hidden` in `editedFields`. — [THRYV-262](https://zyrozhq.atlassian.net/browse/THRYV-262)
- [ ] **Testing Task:** seed e2e for hide/never-unhide/respect-admin; admin e2e for `editedFields`. — [THRYV-263](https://zyrozhq.atlassian.net/browse/THRYV-263)
- [ ] **Migration/Seed Task:** re-seed local (`pnpm run seed:exercises`), then production after deploy. — [THRYV-264](https://zyrozhq.atlassian.net/browse/THRYV-264)

---

### **Out of Scope**

- Images and videos (separate download → R2 script).
- Naming the numeric equipment ids (hidden for now).
- Instructions from `exercises-dataset`.
