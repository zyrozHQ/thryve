import XCTest
@testable import Thryve

/// Story 18-04 — the Diet tab: today by default, previous/next/Today date
/// navigation, read-only off today, the Get ready card, food rules, states,
/// and meal reminders for the next 7 days.
final class DietViewModelTests: XCTestCase {
    /// Wednesday 2026-11-25 at 07:00, local time.
    private let fixedNow: Date = {
        var c = DateComponents()
        c.year = 2026; c.month = 11; c.day = 25; c.hour = 7
        return Calendar.current.date(from: c)!
    }()

    @MainActor
    private func makeViewModel(
        _ repository: FakeDietRepository,
        scheduler: FakeMealReminderScheduler = FakeMealReminderScheduler(),
        settings: FakeMealReminderSettingsStore = FakeMealReminderSettingsStore()
    ) -> DietViewModel {
        DietViewModel(dietRepository: repository, reminderScheduler: scheduler, reminderSettings: settings, now: { self.fixedNow })
    }

    @MainActor
    func testOpensOnTodayAndLoadsItsPlanAndRules() async {
        let repository = FakeDietRepository()
        repository.daysByDate["2026-11-25"] = DietFixtures.day("2026-11-25", meals: [DietFixtures.meal("m1", "08:00", "Breakfast")])
        repository.rules = ["No added sugar"]
        let viewModel = makeViewModel(repository)

        await viewModel.onAppear()

        XCTAssertEqual(viewModel.selectedDateString, "2026-11-25")
        XCTAssertTrue(viewModel.isToday)
        XCTAssertFalse(viewModel.isReadOnly)
        XCTAssertEqual(viewModel.day?.meals.map(\.name), ["Breakfast"])
        XCTAssertEqual(viewModel.rules, ["No added sugar"])
        XCTAssertEqual(viewModel.state, .loaded)
    }

    @MainActor
    func testPreviousAndNextMoveOneDayAndAreReadOnlyOffToday() async {
        let repository = FakeDietRepository()
        let viewModel = makeViewModel(repository)
        await viewModel.onAppear()

        await viewModel.showNextDay()
        XCTAssertEqual(viewModel.selectedDateString, "2026-11-26")
        XCTAssertTrue(viewModel.isReadOnly)
        XCTAssertTrue(viewModel.showsTodayButton)

        await viewModel.showPreviousDay()
        await viewModel.showPreviousDay()
        XCTAssertEqual(viewModel.selectedDateString, "2026-11-24")
        XCTAssertTrue(viewModel.isReadOnly)

        await viewModel.showToday()
        XCTAssertEqual(viewModel.selectedDateString, "2026-11-25")
        XCTAssertFalse(viewModel.showsTodayButton)
        XCTAssertEqual(repository.requestedDates.suffix(4), ["2026-11-26", "2026-11-25", "2026-11-24", "2026-11-25"])
    }

    @MainActor
    func testGetReadyOnTodayShowsTomorrowsPrepNotes() async {
        let repository = FakeDietRepository()
        repository.daysByDate["2026-11-25"] = DietFixtures.day(
            "2026-11-25",
            meals: [DietFixtures.meal("m1", "17:00", "Snack", prep: "Today's own note")],
            nextDayPrep: [PrepNote(time: "13:00", mealName: "Lunch", prepNote: "Buy 150 g mathi")]
        )
        let viewModel = makeViewModel(repository)
        await viewModel.onAppear()

        XCTAssertEqual(viewModel.getReadyTitle, "Get ready for tomorrow")
        XCTAssertEqual(viewModel.getReadyItems.map(\.prepNote), ["Buy 150 g mathi"])
    }

    @MainActor
    func testGetReadyOnAFutureDateShowsThatDatesOwnPrepNotes() async {
        let repository = FakeDietRepository()
        repository.daysByDate["2026-11-26"] = DietFixtures.day(
            "2026-11-26",
            meals: [DietFixtures.meal("m1", "17:00", "Pre-workout", prep: "Soak black chana tonight"), DietFixtures.meal("m2", "20:00", "Dinner")],
            nextDayPrep: [PrepNote(time: "08:00", mealName: "Breakfast", prepNote: "Not this one")]
        )
        let viewModel = makeViewModel(repository)
        await viewModel.onAppear()
        await viewModel.showNextDay()

        XCTAssertEqual(viewModel.getReadyTitle, "Get ready")
        XCTAssertEqual(viewModel.getReadyItems.map(\.prepNote), ["Soak black chana tonight"])
    }

    @MainActor
    func testGetReadyIsEmptyOnAPastDate() async {
        let repository = FakeDietRepository()
        repository.daysByDate["2026-11-24"] = DietFixtures.day(
            "2026-11-24",
            meals: [DietFixtures.meal("m1", "17:00", "Snack", prep: "Old note")],
            nextDayPrep: [PrepNote(time: "08:00", mealName: "Breakfast", prepNote: "Old")]
        )
        let viewModel = makeViewModel(repository)
        await viewModel.onAppear()
        await viewModel.showPreviousDay()

        XCTAssertTrue(viewModel.getReadyItems.isEmpty)
    }

    @MainActor
    func testSourceLabelNamesAWeekdayOrDatePlan() async {
        let repository = FakeDietRepository()
        repository.daysByDate["2026-11-25"] = DietFixtures.day("2026-11-25", source: .weekday, meals: [DietFixtures.meal("m1", "08:00", "Breakfast")])
        repository.daysByDate["2026-11-26"] = DietFixtures.day("2026-11-26", source: .date, meals: [DietFixtures.meal("m1", "08:00", "Breakfast")])
        let viewModel = makeViewModel(repository)

        await viewModel.onAppear()
        XCTAssertEqual(viewModel.sourceLabel, "Wednesday plan")
        await viewModel.showNextDay()
        XCTAssertEqual(viewModel.sourceLabel, "Plan for this date")
    }

    @MainActor
    func testNoPlanAtAllIsTheEmptyState() async {
        let viewModel = makeViewModel(FakeDietRepository())
        await viewModel.onAppear()
        XCTAssertEqual(viewModel.state, .noPlan)
    }

    @MainActor
    func testADatePlanWithNoMealsIsNotTheNoPlanState() async {
        let repository = FakeDietRepository()
        repository.daysByDate["2026-11-25"] = DietFixtures.day("2026-11-25", source: .date, meals: [])
        let viewModel = makeViewModel(repository)
        await viewModel.onAppear()
        XCTAssertEqual(viewModel.state, .noMeals)
    }

    @MainActor
    func testAFailedLoadShowsAnErrorAndRetryReloads() async {
        let repository = FakeDietRepository()
        repository.shouldThrowOnDay = true
        let viewModel = makeViewModel(repository)
        await viewModel.onAppear()
        XCTAssertEqual(viewModel.state, .failed("Couldn't load the diet plan."))

        repository.shouldThrowOnDay = false
        await viewModel.retry()
        XCTAssertEqual(viewModel.state, .noPlan)
    }

    @MainActor
    func testOnAppearSchedulesMealRemindersForTodayAndTheNextSixDays() async {
        let repository = FakeDietRepository()
        let scheduler = FakeMealReminderScheduler()
        let viewModel = makeViewModel(repository, scheduler: scheduler)

        await viewModel.onAppear()

        XCTAssertEqual(scheduler.resyncedDays.count, 1)
        XCTAssertEqual(scheduler.resyncedDays[0].map(\.date), ["2026-11-25", "2026-11-26", "2026-11-27", "2026-11-28", "2026-11-29", "2026-11-30", "2026-12-01"])
    }

    @MainActor
    func testTurningMealRemindersOffRemovesThemAndOnReschedules() async {
        let scheduler = FakeMealReminderScheduler()
        let settings = FakeMealReminderSettingsStore(enabled: true)
        let viewModel = makeViewModel(FakeDietRepository(), scheduler: scheduler, settings: settings)
        await viewModel.onAppear()

        await viewModel.setMealRemindersEnabled(false)
        XCTAssertFalse(settings.areMealRemindersEnabled)
        XCTAssertFalse(viewModel.mealRemindersEnabled)
        XCTAssertEqual(scheduler.removeAllCount, 1)

        await viewModel.setMealRemindersEnabled(true)
        XCTAssertEqual(scheduler.resyncedDays.count, 2)
    }

    @MainActor
    func testWithRemindersOffOnAppearSchedulesNothing() async {
        let scheduler = FakeMealReminderScheduler()
        let viewModel = makeViewModel(FakeDietRepository(), scheduler: scheduler, settings: FakeMealReminderSettingsStore(enabled: false))
        await viewModel.onAppear()
        XCTAssertTrue(scheduler.resyncedDays.isEmpty)
    }
}
