# User Story: Notifications Settings Entry Point

**As a** user
**I want to** reach a Notifications settings area from the main Settings screen
**So that** I have one predictable place to manage notification-related preferences

---

### **Overview & Context**
Per `docs/spec/idea.md`'s Settings screen: an Account section with a Notifications nav row (simple chevron nav, per the "unlabeled tools group" pattern already confirmed for Exercise Planner/Workout Diary).

* **Epic / Parent:** [Epic 09 — Settings & Profile](../epics/epic-09-settings-profile.md)
* **Depends On:** [Story 09-01 — View & Edit Profile](./story-09-01-view-edit-profile.md) (same screen)

---

### **Acceptance Criteria**

- [ ] **Criterion 1:** An Account section with a Notifications row renders on Settings.
- [ ] **Criterion 2:** Tapping it navigates to a Notifications screen (content scope: system notification-permission status at minimum; per-habit reminder management already lives on each habit's own Edit Existing form, Epic 03 — this screen doesn't duplicate that).

---

### **Technical Notes & Dependencies**

* **API Endpoints:** None required if this screen is purely a system-permission-status view.
* **Dependencies:** Story 09-01.
* **Security / Compliance:** N/A.

---

### **Tasks**

- [ ] **Backend Task:** N/A.
- [ ] **iOS Task:** Notifications nav row + a minimal Notifications screen (system permission status, link to iOS Settings if denied).
- [ ] **Testing Task:** iOS test for the navigation wiring.
- [ ] **Migration/Seed Task:** N/A.

---

### **Out of Scope**

* Per-habit reminder configuration — already covered by Epic 03's Edit Existing form; this is not a duplicate management surface.
