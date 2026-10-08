# User Story: View Exercise Detail

**As a** user
**I want to** open an exercise from the Library and see its video and target muscles
**So that** I can learn proper form before adding it to my plan or performing it

---

### **Overview & Context**
The shared Exercise Video Demo screen per `docs/spec/idea.md` and `docs/spec/spec.md#09--library-tab-data-reconciliation`: video section omitted when `videoUrl` is absent (~41.6% of exercises), Target Muscles card omitted when `targetMuscles` is absent (~14%), Description/Instructions/Key Tips dropped entirely (0% populated). From the Library entry point, the CTA reads "ADD TO CURRENT WORKOUT."

* **Jira:** [THRYV-29](https://zyrozhq.atlassian.net/browse/THRYV-29)
* **Epic / Parent:** [Epic 02 — Exercise Library Foundation](../epics/epic-02-exercise-library-foundation.md)
* **Depends On:** [Story 02-02 — Browse & Filter Exercise Library](./story-02-02-browse-filter-exercise-library.md)

---

### **Acceptance Criteria**

- [x] **Criterion 1:** Tapping a Library row opens Exercise Video Demo showing back-link, category chip(s), exercise name.
- [x] **Criterion 2:** Video section renders when `videoUrl` is present, is fully omitted (no placeholder) when absent.
- [x] **Criterion 3:** Target Muscles card renders when `targetMuscles` is present, is fully omitted when absent — independently of the video section's presence.
- [x] **Criterion 4:** No Description, Instructions, or Key Tips section ever renders.
- [x] **Criterion 5:** From this (Library) entry point, the CTA reads "ADD TO CURRENT WORKOUT" (today's Today's Exercise List) — not the Planner-specific variant, which is [Story 05-02](./story-05-02-add-exercise-to-plan.md)'s concern.
- [x] **Criterion 6 (user follow-up):** A "Related Exercises" section resolves `relatedExercises` ids to full summaries below the CTA — fails silently (empty) rather than erroring.
- [x] **Criterion 7 (user follow-up):** When `videoUrl` is absent, the media area falls back to the exercise's still image, then to a placeholder only if neither exists — video still always takes priority over the image when both are present.

---

### **Technical Notes & Dependencies**

* **API Endpoints:** `GET /exercises/:id`, `GET /exercises/:id/related` (user follow-up, Criterion 6)
* **Dependencies:** Story 02-02.
* **Security / Compliance:** N/A.

---

### **Tasks**

- [x] **Backend Task:** `GET /exercises/:id` — 404 via RFC 9457 Problem Details for an unknown id. Also `GET /exercises/:id/related` (user follow-up), same 404 handling.
- [x] **iOS Task:** Exercise Video Demo screen with conditional video/Target Muscles rendering; the "ADD TO CURRENT WORKOUT" CTA wired to today's Today's Exercise List (full add semantics land with [Epic 06](../epics/epic-06-workout-execution.md), this story just needs the CTA present and correctly labeled for the Library entry context). Also a Related Exercises section and image-fallback media (user follow-ups).
- [x] **Testing Task:** iOS tests for all 4 content-presence permutations (video+muscles, video-only, muscles-only, neither), plus the media-fallback chain and related-exercises loading/failure cases.
- [x] **Migration/Seed Task:** N/A.

---

### **Out of Scope**

* The Planner-specific "ADD TO [DAY]'S PLAN" CTA variant and duplicate-blocking — Story 05-02.
* The CTA's suppression when reached from Today's Exercise List — Story 06-03.
* ~~`related_exercises`-powered UI — deliberately unused.~~ Reversed mid-story by user follow-up — see Criterion 6.
