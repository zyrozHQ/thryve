# 06-04 — Capture a Workout Selfie

**Status: BLOCKED, not started** — see Follow-ups.

## What was done

Nothing implemented. This story's Backend Task explicitly requires "Cloudflare R2 integration (upload client)" and its Dependencies list "Cloudflare R2 credentials configured" — confirmed via `README.md`/`docs/spec/idea.md`'s Tech Stack table (Cloudflare R2 is the documented decision for image storage) that no such credentials, bucket, or SDK dependency exist anywhere in this repo yet: `apps/backend/.env.example` has no R2 variables, and neither `package.json` lists an S3/R2-compatible SDK.

**This is a genuine external blocker, not a design ambiguity I can resolve myself.** Every other judgment call made earlier in this session (the Dashboard workout-name/category drop, the Library back-button, the no-confirmation delete) was an engineering interpretation of an underspecified *design* detail — something reasonable to decide unilaterally and flag for review. Provisioning real cloud storage is different in kind: it means creating or accessing a Cloudflare account, creating an R2 bucket, generating API credentials, and potentially incurring real cost — an external, consequential action that has to come from the user directly, not something to fabricate or route around with fake/stubbed "as-if-it-worked" code. Building the backend upload endpoint against fabricated credentials would produce code that's never actually been exercised against real storage, which isn't a meaningfully verified implementation — it would just be a different, worse kind of untested code than what this session has otherwise been careful to flag honestly (compile-checked-but-not-run iOS code, at least, genuinely compiles and has real unit test coverage; a fabricated R2 client wouldn't even have that).

**What was deliberately not attempted, to avoid wasted/misleading work:** the iOS camera-capture/retake-confirm UI, on its own, could technically be built and unit-tested without R2 (its ViewModel could hold a local `UIImage`/`Data` and call through a `SelfieRepository` protocol exactly like every other repository in this app). But building that UI now, with no real upload path behind it and no way to verify the full flow end-to-end, risks the same kind of premature-schema mistake Story 05-01 hit with `PlannerEntry`'s `_id` — except worse, since the actual upload contract (what the multipart request looks like, what the response returns, how replace-semantics surface to the client) can't be pinned down without knowing the real backend implementation, which itself can't be built without R2 access. Better to wait for real credentials and build both sides together, TDD'd against a real (or realistically mocked-at-the-SDK-level) R2 client, than to guess now and likely redo it.

## Affected files

None.

## Changelog

None — story not started.

## Tests

N/A — no code written.

## Follow-ups

- **This story is blocked on the user providing Cloudflare R2 credentials** (account, bucket, API token/secret with read/write/delete permissions on that bucket) — add them to `apps/backend/.env` (and `.env.example` as a template, with placeholder values) once available. Until then, this story cannot proceed past design discussion.
- Once credentials exist, the actual implementation is reasonably well-specified already (spec.md#03 + this story's own Acceptance Criteria/Tasks) — no further product-design decisions are anticipated, just backend (R2 client wrapper, `POST /workout-sessions/today/selfie` multipart handling storing the R2 object key on the `WorkoutSession` document introduced in Story 06-02, delete-old-object-on-replace) and iOS (camera permission + capture via `AVFoundation`/`UIImagePickerController` or `PhotosUI`, retake/confirm preview, upload) work, both TDD'd normally.
- This also blocks Story 06-05's "show the selfie on Completion Summary if one was taken" sub-requirement specifically — but 06-05's other requirements (the Complete Workout gate, Ledger/session-detail entry, Exercise Count stat) don't depend on selfies existing at all and can proceed independently. See that story's own workflow log for how this was handled.
- Given this session's user is unreachable (see this session's other workflow logs for context) and explicitly asked work to continue without waiting, this blocker was surfaced as a workflow log rather than a blocking question, per the same reasoning already applied to this session's flagged product-decision gaps — but unlike those, there is genuinely no unilateral engineering call available here to keep moving with. Skipping ahead to Story 06-05 instead.
