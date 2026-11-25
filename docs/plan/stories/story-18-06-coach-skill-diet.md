# User Story: Coach Skill Writes the Diet Plan and Foods

**Story ID:** STORY-18-06
**Epic:** [EPIC-18 — Diet Plan & Food Logging](../epics/epic-18-diet-plan-food-logging.md)
**Added:** 2026-11-25  
**Jira:** none yet

**As the** owner of Thryve, **I want** Claude to write my diet plan, food rules and missing foods into Thryve after I confirm, **so that** a plan worked out in conversation lands in the app in one step.

---

### **Overview & Context**

Extends the coach skill (`.claude/skills/recommend-exercise/`, whose sync script already writes weekly and dated workout plans) with diet commands. Same rules as today: show a dry-run diff, ask **Production / Local / Not now** every time, then write through the API. Spec: [`docs/spec/spec.md#18-06`](../../spec/spec.md#18-06--coach-skill-writes-the-diet-plan-and-foods).

* **Depends On:** [18-01](./story-18-01-food-table-meal-macros.md), [18-02](./story-18-02-diet-plan.md), [18-03](./story-18-03-diet-plan-foods-admin.md) (admin food endpoints)

---

### **Acceptance Criteria**

- [ ] **Criterion 1:** The skill can show the current diet setup: default plan, weekday and date plans in a range, food rules, and the Unknown foods list.
- [ ] **Criterion 2:** The skill can write the default plan, a weekday plan, date plans (e.g. Christmas, Pongal 14–15 Jan 2027, the weekly treat meal) and the food rules, each with a dry-run diff first and the instance question.
- [ ] **Criterion 3:** The skill can add foods or aliases for unknown names, with the source of its values stated (INDB code, USDA FDC id, or "estimated — check"), marked `needsReview` when estimated.
- [ ] **Criterion 4:** Loading the owner's 11-week plan (the six meals with vegetarian and non-vegetarian options, planned kcal/protein, prep notes, food rules) works end to end and shows correctly on the Diet tab.

Story is only "Done" when every criterion above is true **on the live app** — not just tests passing in isolation.

---

### **Technical Notes & Dependencies**

* **Skill script:** new `show-diet`, `apply-diet --plan <json>` (default / weekdays / dates / rules, `--dry-run`) and `add-foods` commands alongside `planner_sync.py`'s existing ones; uses the admin key for the chosen instance.
* **Untracked folder:** `.claude/skills/` is currently uncommitted; commit the skill changes with this story or keep them local — owner's call.

---

### **Tasks**

- [ ] **Skill Task:** diet commands in the sync script; SKILL.md instructions (when to use, confirm and instance rules, how to state food sources).
- [ ] **Testing Task:** script tests against a local backend (dry-run output, writes, food add); one end-to-end load of the 11-week plan on Local.

---

### **Out of Scope**

* Claude logging meals on the owner's behalf.
