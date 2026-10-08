# Epic: Workout Sharing

**Epic Goal:** Let the user share a branded image card of a completed workout, and require the selfie that the card is built on.

---

### Overview & Context

Added 2026-09-30 at the user's request, after the 1.0.0 release. It extends the Workout Completion Summary (Epic 06) with a Share action and makes the session selfie mandatory, which changes spec §03. Spec: [`docs/spec/spec.md#12-01`](../../spec/spec.md#12-01--mandatory-workout-selfie) and [`#12-02`](../../spec/spec.md#12-02--share-workout-card).

* **Execution Order:** Epic 12 (added after the 1.0.0 release) — see `docs/plan/todo.md`
* **Jira:** [THRYV-155](https://zyrozhq.atlassian.net/browse/THRYV-155)
* **Depends On:** Epic 06 (Workout Execution: selfie capture, Complete Workout, Completion Summary)

---

### Scope

- Complete Workout requires every exercise DONE **and** an uploaded selfie, with a hint, a camera-denied Open Settings prompt, and upload Retry; the backend enforces the rule with a 409
- A 9:16 share card (selfie, exercise count, Thryve watermark) rendered on the device and shared through the iOS share sheet from the Completion Summary

---

### Stories in this Epic

- [ ] [STORY-12-01 — Mandatory Workout Selfie](../stories/story-12-01-mandatory-workout-selfie.md)
- [ ] [STORY-12-02 — Share Workout Card](../stories/story-12-02-share-workout-card.md) — **blocked on the user's card design**

---

### Definition of Done

- [ ] Every story above is complete and its functionality is working on the live app (per each story's own Acceptance Criteria).
- [ ] A workout can't be completed on the live app without a selfie, and the finished workout's card can be shared or saved from the Completion Summary.

---

### Out of Scope

* Sharing from past workouts (Workout Diary, Session Detail, past calendar days).
* Direct Instagram Stories integration; captions or links in the share.
* Choosing a selfie from the photo library; backfilling selfies for older sessions.
