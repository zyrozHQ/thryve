import XCTest
@testable import Thryve

/// The Workout tab's testing-only Apple Health day navigator — not part of
/// the formal story plan (Epic 05/06 haven't built the real Workout tab/
/// Dashboard yet), added ad hoc so previous days' values can be eyeballed.
/// Story 04-01's Daily Habits preview (real product content) is also
/// covered here — see `WorkoutViewModel`'s doc comment for why it lives on
/// this placeholder screen for now.
final class WorkoutViewModelTests: XCTestCase {
    private final class FakeHealthMetricsRepository: HealthMetricsRepository {
        private(set) var requestedDates: [Date] = []

        func requestAuthorization() async {}

        func fetchMetrics(for date: Date) async -> HealthMetrics {
            requestedDates.append(date)
            return HealthMetrics(restingHeartRateBPM: nil, stepCount: nil, activeEnergyBurnedKcal: nil)
        }
    }

    private final class FakeHabitRepository: HabitRepository {
        var dueHabitsToReturn: [Habit] = []
        private(set) var requestedDates: [String] = []
        var shouldThrow = false

        private(set) var markedDone: [(id: String, date: String)] = []
        private(set) var unmarked: [(id: String, date: String)] = []
        var shouldThrowOnToggle = false

        func createHabit(_ request: CreateHabitRequest) async throws -> Habit { fatalError("not used") }
        func fetchHabits() async throws -> [Habit] { fatalError("not used") }
        func updateHabit(id: String, _ request: CreateHabitRequest) async throws -> Habit { fatalError("not used") }
        func deleteHabit(id: String) async throws { fatalError("not used") }

        func fetchDueHabits(date: String) async throws -> [Habit] {
            requestedDates.append(date)
            if shouldThrow { throw APIClientError.invalidResponse }
            return dueHabitsToReturn
        }

        func markHabitDone(id: String, date: String) async throws {
            markedDone.append((id: id, date: date))
            if shouldThrowOnToggle { throw APIClientError.invalidResponse }
        }

        func unmarkHabitDone(id: String, date: String) async throws {
            unmarked.append((id: id, date: date))
            if shouldThrowOnToggle { throw APIClientError.invalidResponse }
        }
    }

    private func makeHabit(id: String = "1", streak: Int = 0, isDone: Bool? = false) -> Habit {
        Habit(
            id: id,
            name: "Drink Water",
            icon: .waterDrop,
            repeat: .daily,
            selectedDays: nil,
            timeOfDay: "08:00",
            remindersEnabled: false,
            remindBeforeMinutes: 10,
            streak: streak,
            isDone: isDone
        )
    }

    @MainActor
    func testGoToPreviousDayMovesSelectedDateBackOneDayAndReloads() async {
        let repository = FakeHealthMetricsRepository()
        let viewModel = WorkoutViewModel(healthMetricsRepository: repository, habitRepository: FakeHabitRepository())
        let today = viewModel.selectedDate
        XCTAssertTrue(viewModel.isViewingToday)

        await viewModel.goToPreviousDay()

        let expectedYesterday = Calendar.current.date(byAdding: .day, value: -1, to: today)!
        XCTAssertTrue(Calendar.current.isDate(viewModel.selectedDate, inSameDayAs: expectedYesterday))
        XCTAssertFalse(viewModel.isViewingToday)
        XCTAssertEqual(repository.requestedDates.count, 1)
    }

    @MainActor
    func testGoToTodayResetsSelectedDateAfterNavigatingBack() async {
        let repository = FakeHealthMetricsRepository()
        let viewModel = WorkoutViewModel(healthMetricsRepository: repository, habitRepository: FakeHabitRepository())
        await viewModel.goToPreviousDay()
        await viewModel.goToPreviousDay()
        XCTAssertFalse(viewModel.isViewingToday)

        await viewModel.goToToday()

        XCTAssertTrue(viewModel.isViewingToday)
    }

    // MARK: - Story 04-01: Daily Habits preview

    @MainActor
    func testLoadDueHabitsPopulatesFromRepository() async {
        let habitRepository = FakeHabitRepository()
        habitRepository.dueHabitsToReturn = [makeHabit(id: "1"), makeHabit(id: "2")]
        let viewModel = WorkoutViewModel(healthMetricsRepository: FakeHealthMetricsRepository(), habitRepository: habitRepository)

        await viewModel.loadDueHabits()

        XCTAssertEqual(viewModel.dueHabits.map(\.id), ["1", "2"])
        XCTAssertFalse(viewModel.isLoadingDueHabits)
    }

    @MainActor
    func testLoadDueHabitsFailsSilentlyToAnEmptyList() async {
        let habitRepository = FakeHabitRepository()
        habitRepository.shouldThrow = true
        let viewModel = WorkoutViewModel(healthMetricsRepository: FakeHealthMetricsRepository(), habitRepository: habitRepository)

        await viewModel.loadDueHabits()

        XCTAssertTrue(viewModel.dueHabits.isEmpty)
    }

    @MainActor
    func testLoadDueHabitsSendsSelectedDateAsYearMonthDay() async {
        let habitRepository = FakeHabitRepository()
        let viewModel = WorkoutViewModel(healthMetricsRepository: FakeHealthMetricsRepository(), habitRepository: habitRepository)

        await viewModel.loadDueHabits()

        XCTAssertEqual(habitRepository.requestedDates.count, 1)
        XCTAssertTrue(habitRepository.requestedDates[0].matches(#"^\d{4}-\d{2}-\d{2}$"#))
    }

    @MainActor
    func testGoToPreviousDayReloadsDueHabitsForTheNewDate() async {
        let habitRepository = FakeHabitRepository()
        let viewModel = WorkoutViewModel(healthMetricsRepository: FakeHealthMetricsRepository(), habitRepository: habitRepository)

        await viewModel.goToPreviousDay()

        XCTAssertEqual(habitRepository.requestedDates.count, 1)
    }

    @MainActor
    func testOnAppearLoadsBothHealthMetricsAndDueHabits() async {
        let healthRepository = FakeHealthMetricsRepository()
        let habitRepository = FakeHabitRepository()
        habitRepository.dueHabitsToReturn = [makeHabit()]
        let viewModel = WorkoutViewModel(healthMetricsRepository: healthRepository, habitRepository: habitRepository)

        await viewModel.onAppear()

        XCTAssertEqual(healthRepository.requestedDates.count, 1)
        XCTAssertEqual(viewModel.dueHabits.count, 1)
    }

    // MARK: - Story 04-02: check off / un-check

    @MainActor
    func testTogglingANotDoneHabitMarksItDoneOptimisticallyAndCallsMarkDone() async {
        let habitRepository = FakeHabitRepository()
        habitRepository.dueHabitsToReturn = [makeHabit(id: "1", isDone: false)]
        let viewModel = WorkoutViewModel(healthMetricsRepository: FakeHealthMetricsRepository(), habitRepository: habitRepository)
        await viewModel.loadDueHabits()

        await viewModel.toggleHabit(viewModel.dueHabits[0])

        XCTAssertEqual(viewModel.dueHabits[0].isDone, true)
        XCTAssertEqual(habitRepository.markedDone.map(\.id), ["1"])
        XCTAssertTrue(habitRepository.unmarked.isEmpty)
    }

    @MainActor
    func testTogglingADoneHabitUnmarksItAndCallsUnmark() async {
        let habitRepository = FakeHabitRepository()
        habitRepository.dueHabitsToReturn = [makeHabit(id: "1", isDone: true)]
        let viewModel = WorkoutViewModel(healthMetricsRepository: FakeHealthMetricsRepository(), habitRepository: habitRepository)
        await viewModel.loadDueHabits()

        await viewModel.toggleHabit(viewModel.dueHabits[0])

        XCTAssertEqual(viewModel.dueHabits[0].isDone, false)
        XCTAssertEqual(habitRepository.unmarked.map(\.id), ["1"])
        XCTAssertTrue(habitRepository.markedDone.isEmpty)
    }

    @MainActor
    func testToggleSendsTheSelectedDateAsYearMonthDay() async {
        let habitRepository = FakeHabitRepository()
        habitRepository.dueHabitsToReturn = [makeHabit(id: "1", isDone: false)]
        let viewModel = WorkoutViewModel(healthMetricsRepository: FakeHealthMetricsRepository(), habitRepository: habitRepository)
        await viewModel.loadDueHabits()

        await viewModel.toggleHabit(viewModel.dueHabits[0])

        XCTAssertTrue(habitRepository.markedDone[0].date.matches(#"^\d{4}-\d{2}-\d{2}$"#))
    }

    @MainActor
    func testToggleRevertsTheOptimisticUpdateOnFailure() async {
        let habitRepository = FakeHabitRepository()
        habitRepository.dueHabitsToReturn = [makeHabit(id: "1", isDone: false)]
        habitRepository.shouldThrowOnToggle = true
        let viewModel = WorkoutViewModel(healthMetricsRepository: FakeHealthMetricsRepository(), habitRepository: habitRepository)
        await viewModel.loadDueHabits()

        await viewModel.toggleHabit(viewModel.dueHabits[0])

        XCTAssertEqual(viewModel.dueHabits[0].isDone, false)
    }
}

private extension String {
    func matches(_ pattern: String) -> Bool {
        range(of: pattern, options: .regularExpression) != nil
    }
}
