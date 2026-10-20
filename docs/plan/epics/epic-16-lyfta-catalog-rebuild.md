# Epic: Lyfta Catalog Rebuild

**Epic Goal:** Rebuild the exercise catalog on Lyfta's current library (4,880 exercises, with instructions and tips) while keeping every existing exercise id, so planner entries, workout sessions, media suggestions, admin edits and the `/recommend-exercise` skill's pinned ids all keep working.

---

### Overview & Context

Added 2026-10-18. `dataset/lyfta/exercises.json` was downloaded from Lyfta's public exercise pages (`dataset/scripts/download_lyfta.py`). Comparison with the current catalog (4,216 visible of 5,125):

- 3,431 visible exercises are the same exercise in Lyfta: the same 4-digit Gymvisual media number. 18 more match by exact name. **767 have no Lyfta equivalent.**
- Lyfta has ~1,000 exercises we don't, many of them anatomy entries or male/female duplicates (1,135 repeated names, 124 records with no media).
- Media:
  - Lyfta has images for 4,678 exercises and videos for 2,324; links are derived from the media number (`lyfta.app/images/exercises/…`, `lyftaweb.s3…/GymvisualMP4/…`).
  - **702 of our 2,383 visible videos have no Lyfta video**, and our current `apilyfta.com` links still work.
- Text: instructions for 4,839 and tips for 4,865. The current schema models neither.
- New vocabulary:
  - **Body parts:** Plyometrics, Weightlifting, Yoga, Full body, Stretching, and a literal `"null"` (25 records).
  - **Equipment:** EZ Barbell, Sled machine, Power Sled, Trap bar, Wheel roller, Olympic barbell, Hammer.
  - **Muscles:** an unknown muscle id `"1"` (142 times).

A wipe-and-reload would orphan every stored exercise id: the planner drops entries it can't resolve (`planner.service.ts`), done ticks and media suggestions point at nothing, and 32 ids are pinned in the skill. It would also lose the 702 videos.

Decisions (user, 2026-10-18):
- Use **Lyfta**, not `dataset/exercises-dataset`.
- **Keep the existing ids**: matched exercises keep their `_id`, and Lyfta-only ones get new, stable ids.
- **Keep the current image/video URLs as extra (legacy) information.**

Licensing: Lyfta's terms allow personal use only and forbid republishing/redistribution; media is © Gym visual. Keep the data and media out of anything public. `dataset/lyfta/exercises.json` stays local (git-ignored).

* **Execution Order:** Epic 16 — see `docs/plan/todo.md`
* **Jira:** [THRYV-225](https://zyrozhq.atlassian.net/browse/THRYV-225)
* **Depends On:** Epic 13 — 13-01 (re-seed protection), 13-04/13-08 (hide), **13-09** (the seed never unhides; must be deployed before any production re-seed)

---

### Scope

- A converter that turns the Lyfta download into the seed file, matching on media number then name, and keeping ids, admin hides and legacy media (16-01)
- Schema and seed support for `lyftaId`, instructions, tips, overview and legacy media (16-02)
- The new body parts and equipment across shared-types, the admin and the iOS Library filters (16-03)
- Instructions, tips and legacy media in the API and the admin (16-04)
- Instructions and tips on the iOS Exercise Detail screen (16-05)
- A backed-up, verified production switch-over (16-06)

---

### Stories in this Epic

- [x] [STORY-16-01 — Lyfta → Catalog Converter](../stories/story-16-01-lyfta-catalog-converter.md)
- [x] [STORY-16-02 — Seed the Rebuilt Catalog](../stories/story-16-02-seed-rebuilt-catalog.md)
- [x] [STORY-16-03 — New Body Parts & Equipment](../stories/story-16-03-new-body-parts-equipment.md)
- [x] [STORY-16-04 — Instructions, Tips & Legacy Media in the API and Admin](../stories/story-16-04-instructions-legacy-media-api-admin.md)
- [x] [STORY-16-05 — Instructions & Tips on iOS Exercise Detail](../stories/story-16-05-ios-instructions-tips.md)
- [ ] [STORY-16-06 — Production Switch-over](../stories/story-16-06-production-switch-over.md)

Order: 16-01 → 16-02 → 16-03 → 16-04 → 16-05 → 16-06. 16-03 can run in parallel with 16-02; 16-05 needs 16-04's API fields.

---

### Definition of Done

- [ ] Every story above is complete and working on the live app (per each story's own Acceptance Criteria).
- [ ] After the production re-seed:
  - every planner entry, today's done state and pending media suggestion still resolves to an exercise
  - `/recommend-exercise`'s pinned ids still sync
  - custom exercises and admin edits are unchanged
- [ ] No exercise lost an image or video it had before the switch.

---

### Out of Scope

* Copying media into R2 (separate script later), and any public hosting of Lyfta data or Gym visual media.
* Using the owner's Lyfta login; re-downloading on a schedule.
* `dataset/exercises-dataset` (the 180×180 open dataset).
* Lyfta's `variations`, `beginner` text, YouTube ids and video thumbnails beyond storing them.
