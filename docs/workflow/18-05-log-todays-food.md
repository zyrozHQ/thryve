# 18-05 — Log Today's Food

> **Status:** built test-first and committed 2026-11-25 during the Epics 18–19 autopilot run. Backend e2e green. iOS: compiled for the device with every new test; **the on-device run of the new tests is pending** — the iPhone dropped off the network between 18-04 (295/295 on device) and this story. **Live check pending** (logging real meals, the on-device model reading a typed sentence).

## What was done
**Backend**
- `meal_logs` collection: one `meal` entry per planned meal per date (unique `date`+`mealId`) and any number of `extra` entries. A log stores the typed items (`food`, `amount`, `unit`) and the raw sentence; it keeps its own meal name/time and, for "as planned", a copy of the option's numbers — later plan edits never rewrite history.
- Item nutrients are computed **on read** from the food table (spec open question 1 answered: on read), so a food or alias added later fixes past logs — tested ("kozhukattai" resolves once added).
- `GET /diet/days/:date` now also returns `logs`, `extras`, `actualTotals` and `loggedMealCount`; planned totals use the option actually eaten for meals logged as planned.
- Writes, each returning the whole day, **today only** (`409` otherwise, `APP_TIMEZONE`): `PUT /diet/days/:date/meals/:mealId/log` (`{ kind: 'as_planned', optionLabel }` or `{ kind: 'items', items, rawText? }`; unknown option → 400, meal not in the date's plan → 404), `DELETE` the same, `POST /diet/days/:date/extras`, `DELETE /diet/days/:date/extras/:id`.
- `DietPlansService.unknownFoods()` aggregates typed names that match no food (for 18-03's admin list).

**iOS**
- Meal cards on today get a **LOG / DONE** menu: "Ate as planned" (one per option), "Log what I ate…", "Clear". Logged meals show what was logged under the card (option, or items with kcal; "Not in food table" for unknowns) and their totals. Logs whose meal left the plan still show.
- **Log what I ate / Add extra** sheet (`FoodLogView`, `FoodLogViewModel`): type or dictate → **READ** → `OnDeviceFoodParser` (Foundation Models, `@Generable` list of `food` / `amount` / `unit`, iOS 26+, guarded by `#available` and `SystemLanguageModel.default.availability`; the app's minimum stays iOS 17) → `POST /diet/calculate` → review: amount stepper, remove, CHANGE / pick a food from search (the table's exact name), ADD A FOOD → **Save**. The model only extracts foods and amounts — it is told never to estimate nutrition.
- Without the model (Apple Intelligence off, older iOS) the sheet opens straight to an empty review with food search. When the model finds nothing, the review opens empty with the typed text kept.
- Header shows planned · actual (kcal, protein, carbs, fat) and "N of M meals logged"; an **Extras** card with ADD EXTRA and delete on today. Failed writes show an alert and keep the day.

## Affected files
- Backend: `modules/diet/schemas/meal-log.schema.ts`, `meal-logs.repository.ts`, `dto/meal-log.dto.ts`, `diet-plans.service.ts`, `diet-plans.controller.ts`, `dto/diet-day-response.dto.ts`, `diet.module.ts`; `test/diet-logs.e2e-spec.ts` (9 cases)
- iOS: `Models/Diet.swift` (logs, extras, food items, requests), `Data/Repositories/DietRepository.swift`, `Core/Networking/Endpoint.swift`, `Features/Diet/FoodParser.swift`, `FoodLogViewModel.swift`, `FoodLogView.swift` (+ `FoodSearchView`), `DietViewModel.swift`, `DietView.swift` (+ `LogSummary`), `App/AppEnvironment.swift`, `AppRootView.swift`, `Core/Navigation/AppRootNavigation.swift`
- iOS tests: `DietLoggingTests.swift` (6), `FoodLogViewModelTests.swift` (9), `FakeDietRepository.swift` (fake writes, calculate, `FakeFoodParser`)

## Changelog
- Backend e2e first (red: suite failed to compile), then the implementation. One spec fix: the logs spec now sets and sends its own admin key — an admin key from another spec in the same Jest worker turned its admin calls into 401s.
- iOS tests first, then models, repository, parser, sheet, tab changes; device build green.

## Tests
- Backend e2e 427/427 (+9), unit 75/75, lint 0 errors.
- iOS: build-for-testing green; **device run pending** (iPhone unreachable).

## Follow-ups
- Run the iOS suite on the iPhone (expected 310: 295 + 15 new).
- Check the on-device model's reading of real sentences (Tamil/English food names, "half a cup") during the live check; add aliases in the admin for names it produces that the table misses.
