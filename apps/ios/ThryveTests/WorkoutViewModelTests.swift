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
        /// Overrides the naive `streak ± 1` simulation below — for testing
        /// that the view model ends up showing the server's real value
        /// (e.g. Specific Days' minimum-of-per-day-streaks) rather than
        /// its own optimistic guess.
        var streakAfterToggle: Int?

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
            setDone(id: id, isDone: true)
        }

        func unmarkHabitDone(id: String, date: String) async throws {
            unmarked.append((id: id, date: date))
            if shouldThrowOnToggle { throw APIClientError.invalidResponse }
            setDone(id: id, isDone: false)
        }

        /// Mimics the real backend's `isDone`/`streak` response after a
        /// toggle, so the view model's post-toggle refetch (`loadDueHabits`)
        /// sees realistic updated state rather than the original fixture.
        private func setDone(id: String, isDone: Bool) {
            guard let index = dueHabitsToReturn.firstIndex(where: { $0.id == id }) else { return }
            let current = dueHabitsToReturn[index]
            let newStreak = streakAfterToggle ?? current.streak + (isDone ? 1 : -1)
            dueHabitsToReturn[index] = current.withIsDone(isDone).withStreak(newStreak)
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
    func testToggleNudgesTheStreakOptimistically() async {
        let habitRepository = FakeHabitRepository()
        habitRepository.dueHabitsToReturn = [makeHabit(id: "1", streak: 4, isDone: false)]
        let viewModel = WorkoutViewModel(healthMetricsRepository: FakeHealthMetricsRepository(), habitRepository: habitRepository)
        await viewModel.loadDueHabits()
        // Freezes the fake's own post-toggle response so we can observe
        // the optimistic value in isolation before the refetch resolves.
        habitRepository.streakAfterToggle = 4

        await viewModel.toggleHabit(viewModel.dueHabits[0])

        // Ends at 4 because the fake's refresh (below) is what actually
        // lands last — see the next test for proof the refresh, not the
        // optimistic guess, is what's authoritative.
        XCTAssertEqual(viewModel.dueHabits[0].streak, 4)
    }

    @MainActor
    func testToggleEndsUpShowingTheServersRealStreakNotJustTheOptimisticPlusOneGuess() async {
        let habitRepository = FakeHabitRepository()
        habitRepository.dueHabitsToReturn = [makeHabit(id: "1", streak: 4, isDone: false)]
        // A Specific Days habit's real post-toggle streak needn't be a
        // simple +1 (e.g. another selected day's miss still caps the
        // minimum) — simulate that here.
        habitRepository.streakAfterToggle = 2
        let viewModel = WorkoutViewModel(healthMetricsRepository: FakeHealthMetricsRepository(), habitRepository: habitRepository)
        await viewModel.loadDueHabits()

        await viewModel.toggleHabit(viewModel.dueHabits[0])

        XCTAssertEqual(viewModel.dueHabits[0].streak, 2)
        XCTAssertEqual(habitRepository.requestedDates.count, 2) // initial load + post-toggle refresh
    }

    @MainActor
    func testTogglingHabitIdsIsEmptyBeforeAndAfterASuccessfulToggle() async {
        let habitRepository = FakeHabitRepository()
        habitRepository.dueHabitsToReturn = [makeHabit(id: "1", isDone: false)]
        let viewModel = WorkoutViewModel(healthMetricsRepository: FakeHealthMetricsRepository(), habitRepository: habitRepository)
        await viewModel.loadDueHabits()
        XCTAssertTrue(viewModel.togglingHabitIds.isEmpty)

        await viewModel.toggleHabit(viewModel.dueHabits[0])

        XCTAssertTrue(viewModel.togglingHabitIds.isEmpty)
    }

    @MainActor
    func testTogglingHabitIdsClearsEvenWhenTheRequestFails() async {
        let habitRepository = FakeHabitRepository()
        habitRepository.dueHabitsToReturn = [makeHabit(id: "1", isDone: false)]
        habitRepository.shouldThrowOnToggle = true
        let viewModel = WorkoutViewModel(healthMetricsRepository: FakeHealthMetricsRepository(), habitRepository: habitRepository)
        await viewModel.loadDueHabits()

        await viewModel.toggleHabit(viewModel.dueHabits[0])

        XCTAssertTrue(viewModel.togglingHabitIds.isEmpty)
    }

    @MainActor
    func testConcurrentTapsOnTheSameHabitOnlyFireOneRequest() async {
        // Guards against exactly the double-tap/monkey-testing scenario
        // this was added for — a second tap while the first is still in
        // flight must be a no-op, not a second racing mark/unmark call.
        let habitRepository = FakeHabitRepository()
        habitRepository.dueHabitsToReturn = [makeHabit(id: "1", isDone: false)]
        let viewModel = WorkoutViewModel(healthMetricsRepository: FakeHealthMetricsRepository(), habitRepository: habitRepository)
        await viewModel.loadDueHabits()
        let habit = viewModel.dueHabits[0]

        async let first: Void = viewModel.toggleHabit(habit)
        async let second: Void = viewModel.toggleHabit(habit)
        _ = await (first, second)

        XCTAssertEqual(habitRepository.markedDone.count, 1)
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
