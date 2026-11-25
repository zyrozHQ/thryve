import XCTest
@testable import Thryve

/// Story 18-05 — logging on the Diet tab: Ate as planned, clear, extras,
/// today only.
final class DietLoggingTests: XCTestCase {
    private let fixedNow: Date = {
        var c = DateComponents()
        c.year = 2026; c.month = 11; c.day = 25; c.hour = 9
        return Calendar.current.date(from: c)!
    }()

    private let breakfast = DietFixtures.meal("b", "08:00", "Breakfast", options: [
        DietFixtures.option("Vegetarian", "2 pesarattu", kcal: 430, protein: 25),
        DietFixtures.option("Non-vegetarian", "2 idli, omelette", kcal: 500, protein: 30),
    ])

    @MainActor
    private func makeViewModel(_ repository: FakeDietRepository) -> DietViewModel {
        DietViewModel(
            dietRepository: repository,
            reminderScheduler: FakeMealReminderScheduler(),
            reminderSettings: FakeMealReminderSettingsStore(enabled: false),
            now: { self.fixedNow }
        )
    }

    private func loggedDay(_ log: MealLog?, extras: [ExtraLog] = []) -> DietDay {
        var day = DietFixtures.day("2026-11-25", meals: [breakfast])
        day.logs = log.map { [$0] } ?? []
        day.extras = extras
        day.actualTotals = MacroTotals(kcal: log?.totals.kcal ?? 0, protein: log?.totals.protein ?? 0, carbs: 0, fat: 0)
        day.loggedMealCount = log == nil ? 0 : 1
        return day
    }

    private func asPlannedLog(_ option: String, kcal: Double) -> MealLog {
        MealLog(mealId: "b", mealName: "Breakfast", mealTime: "08:00", kind: .asPlanned, optionLabel: option, items: [], rawText: nil, totals: MacroTotals(kcal: kcal, protein: 30, carbs: 0, fat: 0))
    }

    @MainActor
    func testAteAsPlannedSendsTheOptionAndShowsTheReturnedDay() async {
        let repository = FakeDietRepository()
        repository.daysByDate["2026-11-25"] = DietFixtures.day("2026-11-25", meals: [breakfast])
        repository.dayAfterWrite = loggedDay(asPlannedLog("Non-vegetarian", kcal: 500))
        let viewModel = makeViewModel(repository)
        await viewModel.onAppear()

        await viewModel.logAsPlanned(breakfast, option: breakfast.options[1])

        XCTAssertEqual(repository.loggedAsPlanned.map(\.option), ["Non-vegetarian"])
        XCTAssertEqual(repository.loggedAsPlanned.map(\.date), ["2026-11-25"])
        XCTAssertEqual(viewModel.log(for: breakfast)?.optionLabel, "Non-vegetarian")
        XCTAssertEqual(viewModel.day?.actualTotals.kcal, 500)
        XCTAssertEqual(viewModel.loggedSummary, "1 of 1 meals logged")
    }

    @MainActor
    func testClearingALogRemovesIt() async {
        let repository = FakeDietRepository()
        repository.daysByDate["2026-11-25"] = loggedDay(asPlannedLog("Vegetarian", kcal: 430))
        repository.dayAfterWrite = loggedDay(nil)
        let viewModel = makeViewModel(repository)
        await viewModel.onAppear()
        XCTAssertNotNil(viewModel.log(for: breakfast))

        await viewModel.clearLog(breakfast)

        XCTAssertEqual(repository.clearedMeals, ["b"])
        XCTAssertNil(viewModel.log(for: breakfast))
    }

    @MainActor
    func testNothingIsWrittenOffToday() async {
        let repository = FakeDietRepository()
        repository.daysByDate["2026-11-24"] = DietFixtures.day("2026-11-24", meals: [breakfast])
        let viewModel = makeViewModel(repository)
        await viewModel.onAppear()
        await viewModel.showPreviousDay()

        await viewModel.logAsPlanned(breakfast, option: breakfast.options[0])
        await viewModel.clearLog(breakfast)

        XCTAssertTrue(repository.loggedAsPlanned.isEmpty)
        XCTAssertTrue(repository.clearedMeals.isEmpty)
    }

    @MainActor
    func testAFailedWriteKeepsTheDayAndShowsAnError() async {
        let repository = FakeDietRepository()
        repository.daysByDate["2026-11-25"] = DietFixtures.day("2026-11-25", meals: [breakfast])
        repository.shouldThrowOnWrite = true
        let viewModel = makeViewModel(repository)
        await viewModel.onAppear()

        await viewModel.logAsPlanned(breakfast, option: breakfast.options[0])

        XCTAssertEqual(viewModel.actionError, "Couldn't save that. Try again.")
        XCTAssertNil(viewModel.log(for: breakfast))
    }

    @MainActor
    func testDeletingAnExtra() async {
        let extra = ExtraLog(id: "x1", items: [], rawText: "tea", totals: .zero)
        let repository = FakeDietRepository()
        repository.daysByDate["2026-11-25"] = loggedDay(nil, extras: [extra])
        repository.dayAfterWrite = loggedDay(nil)
        let viewModel = makeViewModel(repository)
        await viewModel.onAppear()

        await viewModel.deleteExtra(extra)

        XCTAssertEqual(repository.deletedExtras, ["x1"])
        XCTAssertEqual(viewModel.day?.extras, [])
    }

    @MainActor
    func testApplyingADayFromTheLogSheetReplacesTheShownDay() async {
        let repository = FakeDietRepository()
        repository.daysByDate["2026-11-25"] = DietFixtures.day("2026-11-25", meals: [breakfast])
        let viewModel = makeViewModel(repository)
        await viewModel.onAppear()

        viewModel.apply(loggedDay(asPlannedLog("Vegetarian", kcal: 430)))

        XCTAssertEqual(viewModel.log(for: breakfast)?.optionLabel, "Vegetarian")
    }
}
