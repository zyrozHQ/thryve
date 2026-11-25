# Epic: Exercise Admin

**Epic Goal:** Give the owner a local admin web app to browse and curate the exercise catalog: fill in missing image and video URLs, edit, add and hide exercises, and plan the week from a laptop.

---

### Overview & Context

Added 2026-10-08 for release v1.1. Of the 5,125 seeded exercises, 320 have no image and 2,131 have no video, and all existing media is hot-linked from `apilyfta.com`. The backend only has read endpoints for exercises, and a re-seed would overwrite hand-edited fields. Spec: [`docs/spec/spec.md#13-01`](../../spec/spec.md#13-01--admin-api-access--re-seed-protection) through [`#13-07`](../../spec/spec.md#13-07--review-media-suggestions).

Decisions (user, 2026-10-08):
- A React web app run **locally only** (`nx serve admin`) against the production API.
- A **separate admin key**.
- **Direct image and MP4 URLs only**, so the iOS player is unchanged.
- **No web search.** Missing media is exported to CSV and the URLs the owner finds are imported, validated, and approved in the admin.

* **Execution Order:** Epic 13 (release v1.1) — see `docs/plan/todo.md`
* **Jira:** [THRYV-171](https://zyrozhq.atlassian.net/browse/THRYV-171)
* **Depends On:** Epic 02 (exercise catalog), Epic 05 (Planner endpoints)

---

### Scope

- Separate `ADMIN_API_KEY` and admin-only `/admin/*` endpoints; edited fields survive a re-seed
- `apps/admin` (React + Vite) run locally, proxied to the production API
- Browse, search and filter, with Missing image / video counts; edit every field; add custom exercises; hide and unhide
- A seven-day planner in the admin, reusing the existing Planner endpoints
- CLI scripts: a missing-media CSV report, and a URL import that validates direct image/MP4 URLs into a suggestions queue
- An admin review queue to approve or reject media suggestions

---

### Stories in this Epic

- [x] [STORY-13-01 — Admin API Access & Re-seed Protection](../stories/story-13-01-admin-api-access-reseed-protection.md)
- [x] [STORY-13-02 — Admin Web App & Exercise Browser](../stories/story-13-02-admin-web-app-exercise-browser.md)
- [x] [STORY-13-03 — Edit an Exercise](../stories/story-13-03-edit-exercise.md)
- [x] [STORY-13-04 — Add Custom & Hide/Unhide Exercises](../stories/story-13-04-add-custom-hide-exercises.md)
- [x] [STORY-13-05 — Plan the Week from Admin](../stories/story-13-05-plan-week-from-admin.md)
- [ ] [STORY-13-06 — Missing-Media Report & URL Import Scripts](../stories/story-13-06-missing-media-report-url-import.md)
- [ ] [STORY-13-07 — Review Media Suggestions](../stories/story-13-07-review-media-suggestions.md)
- [ ] [STORY-13-08 — Bulk Hide/Unhide & Equipment Filter](../stories/story-13-08-bulk-hide-equipment-filter.md) · [THRYV-238](https://zyrozhq.atlassian.net/browse/THRYV-238)
- [ ] [STORY-13-09 — Exercise Catalog Cleanup](../stories/story-13-09-catalog-cleanup.md) · [THRYV-239](https://zyrozhq.atlassian.net/browse/THRYV-239)

Order: 13-01 → 13-02 → 13-03 / 13-04 → 13-05 → 13-06 → 13-07 (13-06 needs only 13-01 and 13-03's URL validator).

---

### Definition of Done

- [ ] Every story above is complete and working against the production API from the locally run admin (per each story's own Acceptance Criteria).
- [ ] Media filled in through the admin shows in the iPhone app's Library and Exercise Video Demo, and survives a re-seed.

---

### Out of Scope

* Web search or scraping for media; YouTube or embedded video.
* Hosting the admin publicly; copying media into R2.
* Multiple admin users or roles; Planner reordering.
