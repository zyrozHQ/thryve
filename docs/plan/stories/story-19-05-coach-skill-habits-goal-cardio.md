# User Story: Coach Skill Writes Habits, Goal & Cardio

**Story ID:** STORY-19-05
**Epic:** [EPIC-19 — Plan from the Admin: Habits, Goal & Cardio](../epics/epic-19-plan-from-admin.md)
**Added:** 2026-11-25  
**Jira:** none yet

**As the** owner of Thryve, **I want** Claude to set up my habits, goal, weekly checkpoints and cardio sessions after I confirm, **so that** a whole plan — and each phase change — lands in the app in one step.

---

### **Overview & Context**

Extends the coach skill's sync script (as 18-06 does for diet). Same confirm and instance rules. Spec: [`docs/spec/spec.md#19-05`](../../spec/spec.md#19-05--coach-skill-writes-habits-goal--cardio).

* **Depends On:** [19-01](./story-19-01-habit-notes-groups.md), [19-03](./story-19-03-goal-weekly-checkpoints.md), [19-04](./story-19-04-cardio-entries.md)

---

### **Acceptance Criteria**

- [ ] **Criterion 1:** The skill shows current habits, the goal with checkpoints and logged weights, and planned cardio for a range.
- [ ] **Criterion 2:** The skill creates, updates and deletes habits (with note and group, one-time habits included), sets the goal and checkpoints, and writes timed entries into weekly or dated plans — each with a dry-run diff and the Production / Local / Not now question.
- [ ] **Criterion 3:** Loading the 11-week plan's habits (supplements at their times, water, steps, sleep, sun, post-meal walks; the doctor visit and the early-March lab retest as one-time habits), its goal and checkpoints, and its cardio sessions works end to end.
- [ ] **Criterion 4:** A phase change (16 Dec, 13 Jan, 3 Feb) can be applied as one confirmed update: habit notes ("10,000 steps"), cardio durations and intervals.

Story is only "Done" when every criterion above is true **on the live app** — not just tests passing in isolation.

---

### **Technical Notes & Dependencies**

* **Skill script:** `show-habits`, `apply-habits`, `show-goal`, `apply-goal`, and timed entries in the existing `apply` / `apply-dates` plan commands.

---

### **Tasks**

- [ ] **Skill Task:** commands and SKILL.md instructions.
- [ ] **Testing Task:** script tests against a local backend; one end-to-end load on Local.

---

### **Out of Scope**

* Scheduled automatic phase changes (Claude applies them when asked).
