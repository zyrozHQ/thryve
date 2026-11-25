# User Story: Cardio Entries in the Plan

**Story ID:** STORY-19-04
**Epic:** [EPIC-19 — Plan from the Admin: Habits, Goal & Cardio](../epics/epic-19-plan-from-admin.md)
**Added:** 2026-11-25  
**Jira:** none yet

**As the** owner of Thryve, **I want** planned exercises to be timed cardio sessions — minutes, speed, incline, zone and intervals — **so that** "40 min Zone 2 cycling" or "6 × 1 min at 10–12% incline, 2 min easy" shows in today's workout as it should be done.

---

### **Overview & Context**

Planner entries (weekly and dated, Epics 05 and 17) are sets × reps × weight only. This adds a **timed** entry type. Spec: [`docs/spec/spec.md#19-04`](../../spec/spec.md#19-04--cardio-entries-in-the-plan).

* **Depends On:** Epic 05, Epic 17, 13-05 / 17-05 (admin planner and calendar)

---

### **Acceptance Criteria**

- [ ] **Criterion 1:** A plan entry is either **sets** (as today) or **timed**: duration in minutes, optional speed (km/h), incline (%), a zone note (e.g. "Zone 2, 115–130 bpm") and optional **intervals** (rounds, work time and setting, rest time and setting).
- [ ] **Criterion 2:** The admin planner, the admin date editor and the API create and edit timed entries in weekly and dated plans; existing entries read as **sets**.
- [ ] **Criterion 3:** Today's workout and the read-only day view show a timed entry as, for example, "40 min · 5.5 km/h · 6% · Zone 2" or "6 × (1 min @ 10–12% / 2 min easy)", and it is marked done like any exercise.
- [ ] **Criterion 4:** Clone (14-01), make recurring (17-04) and move (17-02) copy timed entries unchanged.

Story is only "Done" when every criterion above is true **on the live app** — not just tests passing in isolation.

---

### **Technical Notes & Dependencies**

* **Schema:** `kind: 'sets' | 'timed'` on planner entries (default `sets`); timed fields optional and validated only for `timed`. Older app builds: a timed entry still decodes (sets/reps fall back to 1/1) — confirm while building.
* **Exercises:** a timed entry still points at a catalog exercise (treadmill walk, stationary bike); add custom exercises in the admin where the catalog has none.
* **iOS editing:** the iPhone shows timed entries; creating them on the phone is out of scope (admin and Claude only).

---

### **Tasks**

- [ ] **Backend Task:** entry kind and timed fields in weekly and dated plans; validation; copy paths (clone, make recurring, move).
- [ ] **Web Task:** timed entry editor in the admin planner and date editor.
- [ ] **iOS Task:** timed entry display in today's workout and day views.
- [ ] **Testing Task:** backend e2e (create/edit timed, defaults for old entries, copies keep timed fields); admin Vitest; iOS view-model display tests.

---

### **Out of Scope**

* Timers or interval prompts during the workout.
* Heart-rate tracking.
