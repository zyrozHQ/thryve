# 01-02 — Physical Baseline & Weight Goals

## What was done
Built Onboarding Step 01/02: a minimal backend Profile module (the first-ever Mongoose schema/DTO in this codebase) exposing `POST /profile/physical-baseline` as an upsert against a single implicit profile document, plus the real iOS Physical Baseline screen that replaces the first half of `OnboardingPlaceholderView`.

Being the first Mongoose schema/DTO in the project surfaced three real bugs that only show up once real persistence exists: `strictPropertyInitialization` requiring `!` on every `@Prop()`/class-validator field, Mongoose's `findOneAndUpdate({ new: true })` deprecation (→ `returnDocument: 'after'`), and — the significant one — a **double-response-wrapping bug**: `AGENTS.md`'s own canonical Controller pattern (`return { data: ... }`) contradicts the global `ResponseInterceptor` built in Story 00-02, which already wraps every controller return value. A temporary debug e2e test with `console.log(JSON.stringify(res.body))` caught `{"data":{"data":{...}}}` in the raw response. Fixed the controller to return the plain `ProfileResponseDto`, and corrected all three canonical pattern examples in `AGENTS.md` so no future module repeats any of this.

On iOS, the user supplied `docs/ui/onboarding-1.html` as the exact visual reference (Tailwind/Stitch mockup) — Bebas Neue/Hanken Grotesk/JetBrains Mono fonts, the dark M3-style color tokens, card layout, tick-ruler decoration, unit-toggle pill, and Skip/Continue footer. `Hanken Grotesk` and `JetBrains Mono` (previously placeholder system fonts per Story 01-01's note) are now real bundled fonts, matching `design-system.md`'s type scale for real for the first time.

The `PhysicalBaselineViewModel` always stores canonical state in metric (kg/cm) — `isMetric` only ever affects *display* conversion — so the KG/CM ↔ LBS/IN toggle (Criterion 4) can never lose precision the way a naive implementation would by overwriting the stored value with a rounded display-unit number on every toggle. The CUT/BULK/MAINTENANCE label (Criterion 2) is a pure three-way comparison on the canonical kg values. `Endpoint`/`APIClient` gained request-body support (previously GET-only), used by the new `ProfileRepository`/`APIProfileRepository`.

Onboarding is now coordinated by a new `OnboardingFlowView`: Physical Baseline (step 1) → Health Sync (step 2, still `OnboardingPlaceholderView` until Story 01-03). Skip, from either step, calls `completeOnboarding` directly (jumps straight to Main) rather than advancing the step — only Health Sync's own Continue calls `completeOnboarding` for real completion (Criterion 5).

## Affected files
- `apps/backend/src/modules/profile/schemas/profile.schema.ts` — new; `currentWeightKg`/`goalWeightKg`/`heightCm`/`bodyFatPercent`/`deletedAt`, all `!`-asserted
- `apps/backend/src/modules/profile/dto/update-physical-baseline.dto.ts` — new; class-validator DTO
- `apps/backend/src/modules/profile/dto/profile-response.dto.ts` — new; `_id` → `id` string mapping
- `apps/backend/src/modules/profile/profile.repository.ts` — new; `findOne()`, `upsertPhysicalBaseline()` (`{ deletedAt: null }` filter, `returnDocument: 'after'`, `upsert: true`)
- `apps/backend/src/modules/profile/profile.service.ts` — new; thin pass-through
- `apps/backend/src/modules/profile/profile.controller.ts` — new; `POST /profile/physical-baseline`, `@HttpCode(200)` (upsert, not a strict create), returns the plain `ProfileResponseDto`
- `apps/backend/src/modules/profile/profile.module.ts` — new
- `apps/backend/src/app.module.ts` — registers `ProfileModule`
- `apps/backend/test/profile.e2e-spec.ts` — new; create/upsert-idempotency/validation (missing field, negative weight)
- `AGENTS.md` — fixed all three canonical patterns (Repository `!`+`returnDocument`, DTO `!`, Controller no-manual-wrap) to match what the code actually needs/does
- `apps/ios/Thryve/Core/Networking/Endpoint.swift` — added `body: Data?` + `physicalBaseline(_:)` encode-at-construction factory
- `apps/ios/Thryve/Core/Networking/APIClient.swift` — `send()` now attaches `endpoint.body` with a JSON content-type when present
- `apps/ios/Thryve/Models/Profile.swift` — new; `UpdatePhysicalBaselineRequest`/`Profile`, mirroring the backend DTOs
- `apps/ios/Thryve/Data/Repositories/ProfileRepository.swift` — new; protocol + `APIProfileRepository`
- `apps/ios/Thryve/App/AppEnvironment.swift` — added `profileRepository`
- `apps/ios/Thryve/Features/Onboarding/PhysicalBaselineViewModel.swift` — new; canonical-metric state, unit-conversion display accessors, CUT/BULK/MAINTENANCE derivation, `save()`
- `apps/ios/Thryve/Features/Onboarding/PhysicalBaselineView.swift` — new; full screen port of `docs/ui/onboarding-1.html`
- `apps/ios/Thryve/Features/Onboarding/OnboardingFlowView.swift` — new; two-step onboarding coordinator (Physical Baseline → Health Sync)
- `apps/ios/Thryve/Features/Onboarding/OnboardingPlaceholderView.swift` — doc comment updated: now specifically the Health Sync (Story 01-03) stand-in, not "onboarding" generally
- `apps/ios/Thryve/App/AppRootView.swift` — `.onboarding` case now renders `OnboardingFlowView` instead of `OnboardingPlaceholderView` directly
- `apps/ios/Thryve/Core/Theme/Color+Theme.swift` — added `surfaceContainerLow/High/Highest`, `outline`, `onPrimary`, `tertiaryFixedDim` tokens
- `apps/ios/Thryve/Core/Theme/Font+Theme.swift` — `bodyMedium`/`labelCaps` now use real bundled fonts (were system-font placeholders); added `displayLarge`/`headlineMedium`/`statValue`/`bodyLarge`
- `apps/ios/Thryve/Resources/Fonts/{HankenGrotesk-Regular,HankenGrotesk-Medium,JetBrainsMono-Bold}.ttf` — new; downloaded from Google Fonts' static CDN
- `apps/ios/project.yml` — added the three new fonts to `UIAppFonts`
- `apps/ios/ThryveTests/PhysicalBaselineViewModelTests.swift` — new; this story's Testing Task
- `docs/ui/onboarding-1.html` — added by the user; the reference design this story ports

## Changelog
- Backend: built the full Profile module (schema/DTO/response-DTO/repository/service/controller/module), TDD'd against 4 new e2e tests (create, upsert-idempotency, missing-field validation, negative-weight validation)
- Hit `strictPropertyInitialization` errors on every new field (first Mongoose schema/DTO in the repo) — fixed with `!`, and fixed `AGENTS.md`'s canonical Repository/DTO examples to match
- Hit the Mongoose `{ new: true }` deprecation warning — switched to `returnDocument: 'after'` in both the code and `AGENTS.md`'s canonical `update()` example
- Discovered a double-wrapped `{"data":{"data":{...}}}` response via a temporary debug e2e test (`console.log(JSON.stringify(res.body))`, deleted after diagnosis) — root cause was `AGENTS.md`'s own canonical Controller pattern contradicting the real global `ResponseInterceptor`; fixed the controller and the canonical pattern
- `nx run backend:test-e2e` → 6/6 (2 health + 4 profile); `nx run-many -t lint test test-e2e build` → all green
- Live-verified against real MongoDB Atlas: `curl -X POST /api/profile/physical-baseline` twice with different values → same document id both times, fields updated, single-wrapped `{"data":{...}}` response
- iOS: read `docs/ui/onboarding-1.html`, extracted its color/font/layout tokens against `docs/spec/design-system.md` (Hanken Grotesk/JetBrains Mono weren't bundled yet — downloaded via the same `gwfh.mranftl.com` + manual `sfnt` name-table parsing approach as Story 01-01's fonts)
- Extended `Endpoint`/`APIClient` to support a POST body (previously GET-only), added `ProfileRepository`/`APIProfileRepository`/`Profile` model
- Built `PhysicalBaselineViewModel` with canonical-metric storage (unit toggle never rounds the stored value) and `PhysicalBaselineView` porting the reference layout (weight cards with stepper+slider+tick-ruler, delta badge, height/body-fat compact cards, unit toggle pill, chrome header/progress bar, Skip/Continue footer)
- Added `OnboardingFlowView` step coordinator; rewired `AppRootView`'s `.onboarding` case; updated `OnboardingPlaceholderView`'s doc comment to reflect its narrowed Health Sync-only role
- `apps/ios/ThryveTests/PhysicalBaselineViewModelTests.swift`: 8 new tests (cut/bulk/maintenance boundary cases, unit-toggle round-trip precision, displayed-vs-canonical conversion, save success/failure against a fake repository)
- Hit a device-locked stall running `xcodebuild test` (silent hang, no CPU activity) — diagnosed via the xcresult log (`Error ... "Unlock ramachandran's iPhone to Continue"`); resolved once the user unlocked the phone
- Full on-device suite: `xcodebuild test` (no `-only-testing` filter) → 14/14 (3 `AppRootViewModelTests` + 8 new `PhysicalBaselineViewModelTests` + 3 `TabBarSmokeTests`)
- Live device verification: uninstalled the app first (`xcrun devicectl device uninstall app`) to clear the `hasCompletedOnboarding` `UserDefaults` flag left over from Story 01-01's routing test, reinstalled/relaunched fresh — user confirmed the Physical Baseline screen matches `docs/ui/onboarding-1.html`

## Tests
- Backend: `6/6` e2e passing (`nx run backend:test-e2e`: 2 health + 4 profile) + `nx run-many -t lint test test-e2e build` all green
- iOS: `14/14` XCTest passing on the connected physical device (3 `AppRootViewModelTests` + 8 `PhysicalBaselineViewModelTests` + 3 `TabBarSmokeTests`)
- Live verification: backend — `curl` against real MongoDB Atlas (create + upsert); iOS — fresh install on-device, Splash → Onboarding → Physical Baseline, user-confirmed visual match against `docs/ui/onboarding-1.html`

## Follow-ups
- `OnboardingFlowView`'s Health Sync step is still `OnboardingPlaceholderView` — Story 01-03 replaces it with the real screen and keeps the same `completeOnboarding` hand-off contract.
- The tick-ruler decoration on the Current Weight card and the header's back-chevron are visual-only (no functional back navigation — there's nothing before Physical Baseline in the flow); acceptable since the user confirmed the overall visual match.
- `PhysicalBaselineViewModel`'s slider/stepper ranges (45–160kg, 120–230cm, 4–45% body fat) are taken from `docs/ui/onboarding-1.html`'s hardcoded bounds, tighter than the backend DTO's actual validation range (body fat 0–100) — a deliberate sensible-UI-range decision, not a bug.
- Height is stored as a `Double` in metric cm end-to-end (not rounded to `Int`) so repeated KG/CM↔LBS/IN toggling never degrades precision, even though the backend DTO and display both currently only ever show/send whole numbers in practice.

## Related
- Depends on [01-01 — Splash Screen](./01-01-splash-screen.md)
