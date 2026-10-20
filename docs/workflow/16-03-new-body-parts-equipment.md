# 16-03 — New Body Parts & Equipment

> **Status:** done — live-verified 2026-10-20 by the owner in the admin (Local) and on the iPhone; iOS tests 242/242 on the device.

## What was done
- **Shared lists** (`@shared-types`), new values appended so the original order is unchanged:
  - `BODY_PART_CATEGORIES` +5: Plyometrics, Weightlifting, Yoga, Full body, Stretching.
  - `EQUIPMENT_OPTIONS` +7: EZ Barbell, Sled machine, Power Sled, Trap bar, Wheel roller, Olympic barbell, Hammer.
- **Backend:** `GET /exercises?bodyPart=…`, the admin filters and admin edits now accept them.
- **Admin:** the filter bar and edit form list them.
- **iOS:** the Library's chip row has 20 chips (`LibraryViewModel.bodyPartCategories`).

Visible counts on the new catalog: Plyometrics 111, Weightlifting 36, Yoga 26, Full body 10, Stretching 14.

## Affected files
- `packages/shared-types/src/exercise-catalog.ts`
- `apps/ios/Thryve/Features/Library/LibraryViewModel.swift`
- `dataset/equipment.json` (named ids, with 16-01)
- Tests:
  - `apps/backend/test/exercises.e2e-spec.ts` (each new body part filters)
  - `apps/backend/test/admin.e2e-spec.ts` (edit and filter with new values)
  - `apps/admin/src/features/exercises/BulkHideAndEquipment.test.tsx` (new filter options)
  - `apps/ios/ThryveTests/LibraryViewModelTests.swift` (20 chips, order)

## Changelog
- Tests first (admin red, backend red with the catalog), then the constants and the iOS list.

## Tests
- Backend e2e `315/315`, admin `64/64`.
- iOS: compiles. The on-device run was blocked: "Developer App Certificate is not trusted" (see 16-05).

## Follow-ups
- `docs/spec/spec.md#09` still describes 15 categories; update it when the spec is next touched.
