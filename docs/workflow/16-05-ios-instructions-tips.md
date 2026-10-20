# 16-05 — Instructions & Tips on iOS Exercise Detail

> **Status:** done — live-verified 2026-10-20 by the owner in the admin (Local) and on the iPhone; iOS tests 242/242 on the device.

## What was done
**Model**
- `Exercise` gains optional `instructions`, `tips` and `overview`.
- They default to nil, so existing initialisers and list decoding are unchanged.

**View model** (`ExerciseDetailViewModel`)
- Takes the text from the exercise it was given (Today's list already passes a full `GET /exercises/:id` result).
- `loadDetail()` fetches `GET /exercises/:id`, because Library and Planner rows don't carry the text. It fails silently, like Related Exercises.
- `hasOverview` / `hasInstructions` / `hasTips` drive the sections; a blank overview counts as none.

**View** (`ExerciseDetailView`)
- Below Target Muscles: the overview paragraph, then an INSTRUCTIONS card (numbered) and a KEY TIPS card (bullets).
- Same card style as Target Muscles; text wraps and is never truncated.
- A section with no data isn't shown.
- The detail and related loads run in parallel.

## Affected files
- `apps/ios/Thryve/Models/Exercise.swift`
- `apps/ios/Thryve/Features/Library/ExerciseDetailViewModel.swift`
- `apps/ios/Thryve/Features/Library/ExerciseDetailView.swift`
- `apps/ios/ThryveTests/ExerciseDetailViewModelTests.swift`: 5 new tests (no text before load, load shows text, empty section hidden, failed load is silent, decoding with and without the fields).

## Changelog
- Wrote the tests, then the model, view model and view.
- First build: the new tests needed `@MainActor`. Also restored the `@MainActor` that inserting the 16-03 test had taken off the test after it.
- `xcodebuild test` on the connected iPhone then compiled everything but couldn't launch the test runner: "The application could not be launched because the Developer App Certificate is not trusted."

## Tests
- iOS: **compiles; not run**. It needs the iPhone to trust the developer certificate. Following the device-only policy, the simulator wasn't used.

## Follow-ups
- On the iPhone: Settings → General → VPN & Device Management → trust the developer app. If it still refuses, open the app once by hand.
- Then run the tests:
  ```
  cd apps/ios && xcodebuild test -project Thryve.xcodeproj -scheme Thryve-CLI -destination 'id=00008130-001C093A21F2001C' -derivedDataPath build -allowProvisioningUpdates -only-testing:ThryveTests
  ```
  Then `pnpm run ios:run` for the live check.
- The device needs an `API_BASE_URL` tunnel to the local backend to see the new data before production is re-seeded.
- `docs/spec/spec.md#09` and `idea.md` still say Instructions/Key Tips were dropped; update them at the live check.
