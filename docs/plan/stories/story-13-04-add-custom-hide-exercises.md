# User Story: Add Custom & Hide/Unhide Exercises

**As the** app owner
**I want** to add my own exercises and hide ones I never use
**So that** the Library and Planner only show exercises that matter to me

---

### **Overview & Context**
Per [`docs/spec/spec.md#13-04`](../../spec/spec.md#13-04--add-custom--hideunhide-exercises). Hiding reuses the existing soft-delete field `deletedAt`, which every exercise read already filters. One catch: `ExercisesRepository.findByIds` also filters it, and the Planner and workout sessions use that to resolve their entries. Without a change, hiding an exercise would make it vanish from existing plans and logged sessions.

* **Jira:** [THRYV-175](https://zyrozhq.atlassian.net/browse/THRYV-175)
* **Epic / Parent:** [Epic 13 — Exercise Admin](../epics/epic-13-exercise-admin.md)
* **Depends On:** [Story 13-03 — Edit an Exercise](./story-13-03-edit-exercise.md) (shared form and validation)

---

### **Acceptance Criteria**

- [x] **Criterion 1:** "New exercise" creates an exercise from the same form as edit (name, body part and exercise type required); it appears in the admin and in the iPhone Library.
- [x] **Criterion 2:** Custom exercises are labelled "Custom" in the admin and are never touched by the seed.
- [x] **Criterion 3:** Hide asks for confirmation, then removes the exercise from the iPhone Library, search, Related Exercises and the Planner add flow.
- [x] **Criterion 4:** A hidden exercise that's already in a Planner day still shows there as a normal card, not a broken one.
- [x] **Criterion 5:** Unhide restores the exercise everywhere.

Story is only "Done" when every criterion above is true **on the live app** — not just tests passing in isolation.

---

### **Technical Notes & Dependencies**

* **API Endpoints:** `POST /admin/exercises`, `POST /admin/exercises/:id/hide`, `POST /admin/exercises/:id/unhide`.
* **Dependencies:** Story 13-01 (`source`), Story 13-03 (validation, `MediaUrlValidator`); `planner.service.ts` and workout sessions (lookups that must include hidden exercises).
* **Security / Compliance:** N/A.

---

### **Tasks**

- [x] **Backend Task:** `POST /admin/exercises` (custom source), hide and unhide endpoints. — [THRYV-190](https://zyrozhq.atlassian.net/browse/THRYV-190)
- [x] **Backend Task:** Planner and workout-session lookups still resolve hidden exercises. — [THRYV-191](https://zyrozhq.atlassian.net/browse/THRYV-191)
- [x] **Web Task:** New exercise form, Custom badge, Hide (with confirmation) and Unhide actions. — [THRYV-192](https://zyrozhq.atlassian.net/browse/THRYV-192)
- [x] **Testing Task:** Create/hide/unhide e2e, including a planner day containing a hidden exercise and the seed leaving custom exercises alone. — [THRYV-193](https://zyrozhq.atlassian.net/browse/THRYV-193)
- [x] **Migration/Seed Task:** N/A.

---

### **Out of Scope**

* Permanently deleting exercises.
* Hiding exercises from the iPhone app itself.
