# Epic: Onboarding

**Epic Goal:** Take a first-time user from the splash screen through the two-step onboarding flow (Physical Baseline & Weight Goals, then Health Sync) and land them on the Dashboard — a one-time setup, never shown again after first launch.

---

### Overview & Context

Covers `docs/spec/idea.md`'s "App launch flow & navigation" and "3. Onboarding"/"5. Splash" pillars, plus the Health Sync redesign in `docs/spec/spec.md#05--onboarding-health-sync-screen`.

* **Execution Order:** Epic 01 of 10
* **Jira:** [THRYV-14](https://zyrozhq.atlassian.net/browse/THRYV-14)
* **Depends On:** Epic 00 (Foundation & Tooling) — needs the iOS app shell and backend scaffold to exist.

---

### Scope

- Splash "boot sequence" screen (first launch and every launch)
- Physical Baseline & Weight Goals (Step 01/02): weight/goal/height/body-fat capture, unit toggle, live CUT/BULK/MAINTENANCE label
- Health Sync (Step 02/02): Apple Health toggle with sync animation, non-blocking permission denial — no habit-picker (habits start empty, per `docs/spec/spec.md#07--habit-scheduling--daily-tracking-model`)

---

### Stories in this Epic

- [x] [STORY-01-01 — Splash Screen](../stories/story-01-01-splash-screen.md)
- [x] [STORY-01-02 — Physical Baseline & Weight Goals](../stories/story-01-02-physical-baseline-weight-goals.md)
- [x] [STORY-01-03 — Health Sync Onboarding Step](../stories/story-01-03-health-sync-onboarding-step.md)

---

### Definition of Done

- [x] A first launch walks Splash → Physical Baseline → Health Sync → Dashboard, with Skip available at every onboarding step.
- [x] Every subsequent launch goes straight from Splash to Dashboard — onboarding never shows again.
- [x] Every story above is complete per its own Acceptance Criteria.

---

### Out of Scope

* Re-onboarding or editing onboarding-captured data after the fact (profile editing is Epic 09).
* Habit selection during onboarding — deliberately removed, see Epic 03 for habit creation instead.
