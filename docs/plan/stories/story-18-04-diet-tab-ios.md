# User Story: Diet Tab on the iPhone

**Story ID:** STORY-18-04
**Epic:** [EPIC-18 — Diet Plan & Food Logging](../epics/epic-18-diet-plan-food-logging.md)
**Added:** 2026-11-25  
**Jira:** none yet

**As the** owner of Thryve, **I want** a Diet tab that shows the diet plan for today and lets me move to earlier and later dates, **so that** I can follow today's meals and see what's coming to plan errands and prep.

---

### **Overview & Context**

A fifth tab, **Diet**, between Habits and Library. Read-only in this story; logging is 18-05. Spec: [`docs/spec/spec.md#18-04`](../../spec/spec.md#18-04--diet-tab-on-the-iphone).

* **Depends On:** [18-02](./story-18-02-diet-plan.md)

---

### **Acceptance Criteria**

- [ ] **Criterion 1:** The tab bar has five tabs: Workout, Habits, **Diet** (fork-and-knife icon), Library, Progress. Diet opens on **today**.
- [ ] **Criterion 2:** A date control at the top shows the selected date with **previous / next** arrows and a **Today** button that appears when another date is selected. Any past or future date can be selected.
- [ ] **Criterion 3:** The day shows its meals in time order: time, name, and each option's description with its kcal and protein. A one-line header shows the day's planned totals (kcal, protein, carbs, fat) and where the plan comes from when it isn't the default ("Tuesday plan", "Plan for this date").
- [ ] **Criterion 4:** **Get ready** card: on today, the next day's prep notes ("Tomorrow: soak black chana tonight"); on a future date, that date's own prep notes. Hidden when there are none.
- [ ] **Criterion 5:** A **Food rules** card (collapsible) shows the rules list.
- [ ] **Criterion 6:** Dates other than today are **read-only**: no logging controls. Past dates show what was logged once 18-05 exists; future dates show the plan only.
- [ ] **Criterion 7:** **Meal reminders:** a local notification 10 minutes before each of today's meals, scheduled for the next 7 days from the plan whenever the tab loads, with an on/off toggle (default on) in the tab's menu. Turning it off removes the scheduled notifications.
- [ ] **Criterion 8:** Loading, error (with Retry) and empty (no plan yet: "No diet plan yet — set one up in the admin app") states.

Story is only "Done" when every criterion above is true **on the live app** — not just tests passing in isolation.

---

### **Technical Notes & Dependencies**

* **iOS:** `Features/Diet/` (MVVM per `docs/standards/ios.md`): `DietView`, `DietViewModel`, `DietRepository`; `Endpoint` cases for `GET /diet/days/:date` and `GET /diet/rules`.
* **Reminders:** reuse the habit reminder scheduling (Epic 10, `UNUserNotificationCenter`); identifiers prefixed `diet-` so habit reminders are untouched.
* **Design:** follow `docs/spec/design-system.md`; the date control reuses the Dashboard week strip's styling where it fits.

---

### **Tasks**

- [x] **iOS Task:** fifth tab; Diet view with date control, meal list, totals header, Get ready card, Food rules card, states.
- [x] **iOS Task:** meal reminders (schedule, toggle, clean-up).
- [x] **Testing Task:** view-model tests (today default, date navigation, read-only off today, prep card source, empty/error states) and reminder scheduling tests.

---

### **Out of Scope**

* Logging (18-05).
* Editing the plan on the phone.
