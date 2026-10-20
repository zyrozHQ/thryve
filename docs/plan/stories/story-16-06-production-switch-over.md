# User Story: Production Switch-over

**Story ID:** STORY-16-06
**Epic:** [EPIC-16 — Lyfta Catalog Rebuild](../epics/epic-16-lyfta-catalog-rebuild.md)
**Added:** 2026-10-18

**As the** owner of Thryve, **I want** the rebuilt catalog applied to production safely, with a backup and a check that nothing lost its exercise, **so that** my plan, history and skill keep working after the switch.

---

### **Overview & Context**

Production (Render, https://thryve.zyrozhq.com, MongoDB Atlas) holds real planner entries, workout sessions, media suggestions and any admin edits/custom exercises. The old seed unhid everything (fixed by 13-09), so the order of deploys matters.

* **Depends On:** Stories 13-09, 16-01..16-04 deployed (16-05 can ship in the next iOS build)

---

### **Acceptance Criteria**

- [ ] **Criterion 1:** Before the re-seed, a backup of the production `exercises` collection exists (`mongodump` or an Atlas snapshot), and restoring it is written down in `README.md`.
- [ ] **Criterion 2:** A read-only pre-check script reports which stored exercise ids would not be in `catalog.json`. Expected: zero. It covers:
  - every `exerciseId` in `planner_days` and `media_suggestions`
  - every done id in `workout_sessions`
  - the ids pinned in `.claude/skills/recommend-exercise`
- [ ] **Criterion 3:** The re-seed runs against production only after the 13-09 and 16-02 backend is deployed. The pre-check passes.
- [ ] **Criterion 4:** After the re-seed, the same script reports zero unresolved ids, and the counts match 16-01's summary.
- [ ] **Criterion 5:** On the iPhone:
  - the Planner and Today's list show the same exercises as before
  - the Library shows Lyfta names
  - a sample of 20 exercises plays its image/video
- [ ] **Criterion 6:** `/recommend-exercise`'s planner sync still works against production.

Story is only "Done" when every criterion above is true **on the live app** — not just tests passing in isolation.

---

### **Technical Notes & Dependencies**

* **Script:** `apps/backend/src/scripts/check-exercise-refs.ts` (read-only), run like `seed:exercises` with the production `MONGODB_URI`.
* **Prerequisite:** `ADMIN_API_KEY` set in Render (Epic 13).
* **Rollback:** restore the `exercises` backup. No other collection is written by the seed.

---

### **Tasks**

- [ ] **Backend Task:** the reference-check script + an e2e test that a missing id is reported.
- [ ] **Migration/Seed Task:**
  - back up `exercises`
  - deploy
  - pre-check
  - `pnpm run seed:exercises` against production
  - post-check
- [ ] **Testing Task:** the live check on the iPhone and the skill sync.
- [ ] **Docs Task:** README production section (catalog source, backup/restore, licensing note).

---

### **Out of Scope**

- Moving media to R2.
- Any change to non-exercise collections.
