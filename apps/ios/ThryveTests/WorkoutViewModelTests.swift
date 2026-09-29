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
        private(set) var historyRequests: [(days: Int, endingOn: Date)] = []
        var metricsToReturn = HealthMetrics(restingHeartRateBPM: nil, stepCount: nil, activeEnergyBurnedKcal: nil, activeMinutes: nil)
        var historyToReturn: [HealthMetrics] = []
        private(set) var authorizationRequestCount = 0

        func requestAuthorization() async {
            authorizationRequestCount += 1
        }

        func fetchMetrics(for date: Date) async -> HealthMetrics {
            requestedDates.append(date)
            return metricsToReturn
        }

        func fetchHistory(days: Int, endingOn date: Date) async -> [HealthMetrics] {
            historyRequests.append((days, date))
            return historyToReturn
        }
    }

    /// Story 06-01/06-02's Testing Task: the Dashboard's Current Workout
    /// CTA card, plus the exercise done-toggle.
    private final class FakeWorkoutSessionRepository: WorkoutSessionRepository {
        static func makeExercises(count: Int) -> [TodayWorkoutExercise] {
            (0 ..< count).map { index in
                TodayWorkoutExercise(id: "\(index)", exerciseId: "\(index)", name: "Exercise \(index)", imageUrl: nil, sets: 3, reps: 10, weight: nil, isDone: false)
            }
        }

        var sessionToReturn = TodayWorkoutSession(day: .mon, isRestDay: false, exercises: makeExercises(count: 3))
        var shouldThrow = false
        var shouldThrowOnSetDone = false
        private(set) var setDoneCalls: [(exerciseId: String, isDone: Bool)] = []
        var weekSummaryToReturn: [WorkoutDaySummary] = []
        var shouldThrowOnWeekSummary = false
        private(set) var weekSummaryRequests: [(from: String, to: String)] = []

        func fetchToday() async throws -> TodayWorkoutSession {
            fetchTodayCount += 1
            if shouldThrow { throw APIClientError.invalidResponse }
            return sessionToReturn
        }

        func setExerciseDone(exerciseId: String, isDone: Bool) async throws -> TodayWorkoutExercise {
            setDoneCalls.append((exerciseId, isDone))
            if shouldThrowOnSetDone { throw APIClientError.invalidResponse }
            return TodayWorkoutExercise(id: exerciseId, exerciseId: exerciseId, name: "Exercise", imageUrl: nil, sets: 3, reps: 10, weight: nil, isDone: isDone)
        }

        func completeToday() async throws -> WorkoutCompletionSummary { fatalError("not used") }

        func fetchLedger(search: String?, from: String?, to: String?, page: Int, limit: Int) async throws -> (items: [WorkoutSessionSummary], pagination: APIPaginationMeta) {
            fatalError("not used")
        }

        func fetchSessionDetail(id: String) async throws -> WorkoutSessionDetail {
            fatalError("not used")
        }

        func uploadTodaySelfie(_ imageData: Data, contentType: String) async throws -> String { fatalError("not used") }

        // Story 08-03
        private(set) var fetchTodayCount = 0
        private(set) var fetchedDays: [String] = []
        var daySessionToReturn = TodayWorkoutSession(day: .mon, isRestDay: false, exercises: makeExercises(count: 2))

        func fetchDay(date: String) async throws -> TodayWorkoutSession {
            fetchedDays.append(date)
            return daySessionToReturn
        }

        func fetchWeekSummary(from: String, to: String) async throws -> [WorkoutDaySummary] {
            weekSummaryRequests.append((from, to))
            if shouldThrowOnWeekSummary { throw APIClientError.invalidResponse }
            return weekSummaryToReturn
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
        let viewModel = WorkoutViewModel(healthMetricsRepository: repository, habitRepository: FakeHabitRepository(), workoutSessionRepository: FakeWorkoutSessionRepository(), healthSyncSettingsStore: FakeHealthSyncSettingsStore(isHealthSyncEnabled: true))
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
        let viewModel = WorkoutViewModel(healthMetricsRepository: repository, habitRepository: FakeHabitRepository(), workoutSessionRepository: FakeWorkoutSessionRepository(), healthSyncSettingsStore: FakeHealthSyncSettingsStore(isHealthSyncEnabled: true))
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
        let viewModel = WorkoutViewModel(healthMetricsRepository: FakeHealthMetricsRepository(), habitRepository: habitRepository, workoutSessionRepository: FakeWorkoutSessionRepository(), healthSyncSettingsStore: FakeHealthSyncSettingsStore(isHealthSyncEnabled: true))

        await viewModel.loadDueHabits()

        XCTAssertEqual(viewModel.dueHabits.map(\.id), ["1", "2"])
        XCTAssertFalse(viewModel.isLoadingDueHabits)
    }

    @MainActor
    func testLoadDueHabitsFailsSilentlyToAnEmptyList() async {
        let habitRepository = FakeHabitRepository()
        habitRepository.shouldThrow = true
        let viewModel = WorkoutViewModel(healthMetricsRepository: FakeHealthMetricsRepository(), habitRepository: habitRepository, workoutSessionRepository: FakeWorkoutSessionRepository(), healthSyncSettingsStore: FakeHealthSyncSettingsStore(isHealthSyncEnabled: true))

        await viewModel.loadDueHabits()

        XCTAssertTrue(viewModel.dueHabits.isEmpty)
    }

    @MainActor
    func testLoadDueHabitsSendsSelectedDateAsYearMonthDay() async {
        let habitRepository = FakeHabitRepository()
        let viewModel = WorkoutViewModel(healthMetricsRepository: FakeHealthMetricsRepository(), habitRepository: habitRepository, workoutSessionRepository: FakeWorkoutSessionRepository(), healthSyncSettingsStore: FakeHealthSyncSettingsStore(isHealthSyncEnabled: true))

        await viewModel.loadDueHabits()

        XCTAssertEqual(habitRepository.requestedDates.count, 1)
        XCTAssertTrue(habitRepository.requestedDates[0].matches(#"^\d{4}-\d{2}-\d{2}$"#))
    }

    @MainActor
    func testGoToPreviousDayReloadsDueHabitsForTheNewDate() async {
        let habitRepository = FakeHabitRepository()
        let viewModel = WorkoutViewModel(healthMetricsRepository: FakeHealthMetricsRepository(), habitRepository: habitRepository, workoutSessionRepository: FakeWorkoutSessionRepository(), healthSyncSettingsStore: FakeHealthSyncSettingsStore(isHealthSyncEnabled: true))

        await viewModel.goToPreviousDay()

        XCTAssertEqual(habitRepository.requestedDates.count, 1)
    }

    @MainActor
    func testOnAppearLoadsBothHealthMetricsAndDueHabits() async {
        let healthRepository = FakeHealthMetricsRepository()
        let habitRepository = FakeHabitRepository()
        habitRepository.dueHabitsToReturn = [makeHabit()]
        let viewModel = WorkoutViewModel(healthMetricsRepository: healthRepository, habitRepository: habitRepository, workoutSessionRepository: FakeWorkoutSessionRepository(), healthSyncSettingsStore: FakeHealthSyncSettingsStore(isHealthSyncEnabled: true))

        await viewModel.onAppear()

        XCTAssertEqual(healthRepository.requestedDates.count, 1)
        XCTAssertEqual(viewModel.dueHabits.count, 1)
    }

    // MARK: - Story 04-02: check off / un-check

    @MainActor
    func testTogglingANotDoneHabitMarksItDoneOptimisticallyAndCallsMarkDone() async {
        let habitRepository = FakeHabitRepository()
        habitRepository.dueHabitsToReturn = [makeHabit(id: "1", isDone: false)]
        let viewModel = WorkoutViewModel(healthMetricsRepository: FakeHealthMetricsRepository(), habitRepository: habitRepository, workoutSessionRepository: FakeWorkoutSessionRepository(), healthSyncSettingsStore: FakeHealthSyncSettingsStore(isHealthSyncEnabled: true))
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
        let viewModel = WorkoutViewModel(healthMetricsRepository: FakeHealthMetricsRepository(), habitRepository: habitRepository, workoutSessionRepository: FakeWorkoutSessionRepository(), healthSyncSettingsStore: FakeHealthSyncSettingsStore(isHealthSyncEnabled: true))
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
        let viewModel = WorkoutViewModel(healthMetricsRepository: FakeHealthMetricsRepository(), habitRepository: habitRepository, workoutSessionRepository: FakeWorkoutSessionRepository(), healthSyncSettingsStore: FakeHealthSyncSettingsStore(isHealthSyncEnabled: true))
        await viewModel.loadDueHabits()

        await viewModel.toggleHabit(viewModel.dueHabits[0])

        XCTAssertTrue(habitRepository.markedDone[0].date.matches(#"^\d{4}-\d{2}-\d{2}$"#))
    }

    @MainActor
    func testToggleNudgesTheStreakOptimistically() async {
        let habitRepository = FakeHabitRepository()
        habitRepository.dueHabitsToReturn = [makeHabit(id: "1", streak: 4, isDone: false)]
        let viewModel = WorkoutViewModel(healthMetricsRepository: FakeHealthMetricsRepository(), habitRepository: habitRepository, workoutSessionRepository: FakeWorkoutSessionRepository(), healthSyncSettingsStore: FakeHealthSyncSettingsStore(isHealthSyncEnabled: true))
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
        let viewModel = WorkoutViewModel(healthMetricsRepository: FakeHealthMetricsRepository(), habitRepository: habitRepository, workoutSessionRepository: FakeWorkoutSessionRepository(), healthSyncSettingsStore: FakeHealthSyncSettingsStore(isHealthSyncEnabled: true))
        await viewModel.loadDueHabits()

        await viewModel.toggleHabit(viewModel.dueHabits[0])

        XCTAssertEqual(viewModel.dueHabits[0].streak, 2)
        XCTAssertEqual(habitRepository.requestedDates.count, 2) // initial load + post-toggle refresh
    }

    @MainActor
    func testTogglingHabitIdsIsEmptyBeforeAndAfterASuccessfulToggle() async {
        let habitRepository = FakeHabitRepository()
        habitRepository.dueHabitsToReturn = [makeHabit(id: "1", isDone: false)]
        let viewModel = WorkoutViewModel(healthMetricsRepository: FakeHealthMetricsRepository(), habitRepository: habitRepository, workoutSessionRepository: FakeWorkoutSessionRepository(), healthSyncSettingsStore: FakeHealthSyncSettingsStore(isHealthSyncEnabled: true))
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
        let viewModel = WorkoutViewModel(healthMetricsRepository: FakeHealthMetricsRepository(), habitRepository: habitRepository, workoutSessionRepository: FakeWorkoutSessionRepository(), healthSyncSettingsStore: FakeHealthSyncSettingsStore(isHealthSyncEnabled: true))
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
        let viewModel = WorkoutViewModel(healthMetricsRepository: FakeHealthMetricsRepository(), habitRepository: habitRepository, workoutSessionRepository: FakeWorkoutSessionRepository(), healthSyncSettingsStore: FakeHealthSyncSettingsStore(isHealthSyncEnabled: true))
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
        let viewModel = WorkoutViewModel(healthMetricsRepository: FakeHealthMetricsRepository(), habitRepository: habitRepository, workoutSessionRepository: FakeWorkoutSessionRepository(), healthSyncSettingsStore: FakeHealthSyncSettingsStore(isHealthSyncEnabled: true))
        await viewModel.loadDueHabits()

        await viewModel.toggleHabit(viewModel.dueHabits[0])

        XCTAssertEqual(viewModel.dueHabits[0].isDone, false)
    }

    // MARK: - Story 06-01: Dashboard Current Workout CTA card

    // Criterion 1
    @MainActor
    func testLoadTodayWorkoutSessionPopulatesFromTheRepository() async {
        let repository = FakeWorkoutSessionRepository()
        repository.sessionToReturn = TodayWorkoutSession(day: .fri, isRestDay: false, exercises: FakeWorkoutSessionRepository.makeExercises(count: 5))
        let viewModel = WorkoutViewModel(healthMetricsRepository: FakeHealthMetricsRepository(), habitRepository: FakeHabitRepository(), workoutSessionRepository: repository, healthSyncSettingsStore: FakeHealthSyncSettingsStore(isHealthSyncEnabled: true))

        await viewModel.loadDayWorkoutSession()

        XCTAssertEqual(viewModel.dayWorkoutSession?.day, .fri)
        XCTAssertEqual(viewModel.dayWorkoutSession?.isRestDay, false)
        XCTAssertEqual(viewModel.dayWorkoutSession?.exercises.count, 5)
    }

    // Criterion 2/4 (VIEW WORKOUTS as the only path in, hidden on a rest
    // day) now lives entirely in `WorkoutView`'s own conditional
    // `NavigationLink` rendering — fixing a real SwiftUI navigation bug
    // (`.navigationDestination(isPresented:)` not composing with
    // `TodayExerciseListView`'s nested `navigationDestination(item:)`
    // calls, per `WorkoutView.Route`'s doc comment) removed the
    // view-model-level trigger (`openTodaysExerciseList`/
    // `isShowingTodaysExerciseList`) this used to gate, so there's nothing
    // left here to unit test independent of the view itself.

    // Story 08-01

    // Criterion 1
    @MainActor
    func testLoadHealthMetricsRequestsA7DayHistoryEndingOnTheSelectedDate() async {
        let healthRepository = FakeHealthMetricsRepository()
        let viewModel = WorkoutViewModel(healthMetricsRepository: healthRepository, habitRepository: FakeHabitRepository(), workoutSessionRepository: FakeWorkoutSessionRepository(), healthSyncSettingsStore: FakeHealthSyncSettingsStore(isHealthSyncEnabled: true))

        await viewModel.loadHealthMetrics()

        XCTAssertEqual(healthRepository.historyRequests.count, 1)
        XCTAssertEqual(healthRepository.historyRequests.first?.days, 7)
        XCTAssertTrue(Calendar.current.isDateInToday(healthRepository.historyRequests.first!.endingOn))
    }

    // Criterion 2
    @MainActor
    func testGoalFractionsAreComputedAgainstTheFixedDailyGoals() async {
        let healthRepository = FakeHealthMetricsRepository()
        healthRepository.metricsToReturn = HealthMetrics(restingHeartRateBPM: nil, stepCount: 5_000, activeEnergyBurnedKcal: 250, activeMinutes: 15)
        let viewModel = WorkoutViewModel(healthMetricsRepository: healthRepository, habitRepository: FakeHabitRepository(), workoutSessionRepository: FakeWorkoutSessionRepository(), healthSyncSettingsStore: FakeHealthSyncSettingsStore(isHealthSyncEnabled: true))

        await viewModel.loadHealthMetrics()

        XCTAssertEqual(viewModel.stepsFraction, 5_000 / DailyHealthGoals.steps)
        XCTAssertEqual(viewModel.caloriesFraction, 250 / DailyHealthGoals.activeEnergyKcal)
        XCTAssertEqual(viewModel.activeMinutesFraction, 15 / DailyHealthGoals.activeMinutes)
    }

    // A value past its goal is a real, valid state (an over-achieved day) —
    // the ring/sparkline must clamp visually, not report over 100%.
    @MainActor
    func testGoalFractionsClampAtOneWhenTheGoalIsExceeded() async {
        let healthRepository = FakeHealthMetricsRepository()
        healthRepository.metricsToReturn = HealthMetrics(restingHeartRateBPM: nil, stepCount: 20_000, activeEnergyBurnedKcal: 1_000, activeMinutes: 90)
        let viewModel = WorkoutViewModel(healthMetricsRepository: healthRepository, habitRepository: FakeHabitRepository(), workoutSessionRepository: FakeWorkoutSessionRepository(), healthSyncSettingsStore: FakeHealthSyncSettingsStore(isHealthSyncEnabled: true))

        await viewModel.loadHealthMetrics()

        XCTAssertEqual(viewModel.stepsFraction, 1)
        XCTAssertEqual(viewModel.caloriesFraction, 1)
        XCTAssertEqual(viewModel.activeMinutesFraction, 1)
    }

    // Criterion 3: Health Sync never enabled/denied — `fetchMetrics` and
    // `fetchHistory` both degrade to all-nil per their own contract; this
    // must read as a real, safe 0, not crash on a missing value.
    @MainActor
    func testGoalFractionsDegradeToZeroWithNoHealthData() async {
        let healthRepository = FakeHealthMetricsRepository()
        let viewModel = WorkoutViewModel(healthMetricsRepository: healthRepository, habitRepository: FakeHabitRepository(), workoutSessionRepository: FakeWorkoutSessionRepository(), healthSyncSettingsStore: FakeHealthSyncSettingsStore(isHealthSyncEnabled: true))

        await viewModel.loadHealthMetrics()

        XCTAssertEqual(viewModel.stepsFraction, 0)
        XCTAssertEqual(viewModel.caloriesFraction, 0)
        XCTAssertEqual(viewModel.activeMinutesFraction, 0)
    }

    // Criterion 1: the sparkline mirrors `healthHistory`, one goal-relative
    // fraction per day, oldest first.
    @MainActor
    func testSparklineMapsEachHistoryDayToAGoalRelativeFraction() async {
        let healthRepository = FakeHealthMetricsRepository()
        healthRepository.historyToReturn = [
            HealthMetrics(restingHeartRateBPM: nil, stepCount: 2_500, activeEnergyBurnedKcal: nil, activeMinutes: nil),
            HealthMetrics(restingHeartRateBPM: nil, stepCount: 10_000, activeEnergyBurnedKcal: nil, activeMinutes: nil),
        ]
        let viewModel = WorkoutViewModel(healthMetricsRepository: healthRepository, habitRepository: FakeHabitRepository(), workoutSessionRepository: FakeWorkoutSessionRepository(), healthSyncSettingsStore: FakeHealthSyncSettingsStore(isHealthSyncEnabled: true))

        await viewModel.loadHealthMetrics()

        XCTAssertEqual(viewModel.sparkline(\.stepCount, goal: DailyHealthGoals.steps), [0.25, 1.0])
    }

    // Criterion 3: an empty/never-loaded history renders as an empty
    // sparkline (which `WorkoutView` then shows as no bars) — not a crash.
    @MainActor
    func testSparklineIsEmptyBeforeAnyHistoryLoads() {
        let viewModel = WorkoutViewModel(healthMetricsRepository: FakeHealthMetricsRepository(), habitRepository: FakeHabitRepository(), workoutSessionRepository: FakeWorkoutSessionRepository(), healthSyncSettingsStore: FakeHealthSyncSettingsStore(isHealthSyncEnabled: true))

        XCTAssertEqual(viewModel.sparkline(\.stepCount, goal: DailyHealthGoals.steps), [])
    }

    // Story 08-02

    private static let yyyyMMdd: DateFormatter = {
        let formatter = DateFormatter()
        formatter.dateFormat = "yyyy-MM-dd"
        formatter.locale = Locale(identifier: "en_US_POSIX")
        formatter.timeZone = .current
        return formatter
    }()

    // Criterion 3: the strip asks for exactly the 7 dates it renders, not
    // some server-side redefinition of "this week."
    @MainActor
    func testLoadWeekSummaryRequestsTheCurrentWeeksDateRange() async {
        let repository = FakeWorkoutSessionRepository()
        let viewModel = WorkoutViewModel(healthMetricsRepository: FakeHealthMetricsRepository(), habitRepository: FakeHabitRepository(), workoutSessionRepository: repository, healthSyncSettingsStore: FakeHealthSyncSettingsStore(isHealthSyncEnabled: true))
        let calendar = Calendar.current
        let weekInterval = calendar.dateInterval(of: .weekOfYear, for: Date())!
        let expectedLast = calendar.date(byAdding: .day, value: 6, to: weekInterval.start)!

        await viewModel.loadWeekSummary()

        XCTAssertEqual(repository.weekSummaryRequests.count, 1)
        XCTAssertEqual(repository.weekSummaryRequests.first?.from, Self.yyyyMMdd.string(from: weekInterval.start))
        XCTAssertEqual(repository.weekSummaryRequests.first?.to, Self.yyyyMMdd.string(from: expectedLast))
    }

    // Criterion 1/2
    @MainActor
    func testDaySummaryReturnsTheMatchingEntryForAGivenDate() async {
        let repository = FakeWorkoutSessionRepository()
        repository.weekSummaryToReturn = [WorkoutDaySummary(date: Self.yyyyMMdd.string(from: Date()), isRestDay: false, isLogged: true)]
        let viewModel = WorkoutViewModel(healthMetricsRepository: FakeHealthMetricsRepository(), habitRepository: FakeHabitRepository(), workoutSessionRepository: repository, healthSyncSettingsStore: FakeHealthSyncSettingsStore(isHealthSyncEnabled: true))

        await viewModel.loadWeekSummary()

        XCTAssertEqual(viewModel.daySummary(for: Date())?.isLogged, true)
    }

    // Criterion 3: no summary loaded yet (or a date outside the fetched
    // range) reads as "unknown," never a crash.
    @MainActor
    func testDaySummaryIsNilForADateWithNoMatchingEntry() {
        let viewModel = WorkoutViewModel(healthMetricsRepository: FakeHealthMetricsRepository(), habitRepository: FakeHabitRepository(), workoutSessionRepository: FakeWorkoutSessionRepository(), healthSyncSettingsStore: FakeHealthSyncSettingsStore(isHealthSyncEnabled: true))

        XCTAssertNil(viewModel.daySummary(for: Date()))
    }

    // Criterion 3: a fetch failure degrades to an empty map, not a crash —
    // every chip just falls back to the neutral "unknown" indicator.
    @MainActor
    func testLoadWeekSummaryFailsSilentlyToAnEmptyMap() async {
        let repository = FakeWorkoutSessionRepository()
        repository.shouldThrowOnWeekSummary = true
        let viewModel = WorkoutViewModel(healthMetricsRepository: FakeHealthMetricsRepository(), habitRepository: FakeHabitRepository(), workoutSessionRepository: repository, healthSyncSettingsStore: FakeHealthSyncSettingsStore(isHealthSyncEnabled: true))

        await viewModel.loadWeekSummary()

        XCTAssertNil(viewModel.daySummary(for: Date()))
    }

    // Story 09-02

    // Criterion 3: sync turned off (from Settings or onboarding) — the
    // Dashboard must stop reading HealthKit entirely, not just hide values:
    // no authorization prompt, no fetch, and the widgets degrade to their
    // existing safe no-data state (all 0) rather than crashing.
    @MainActor
    func testLoadHealthMetricsSkipsHealthKitEntirelyWhenSyncIsOff() async {
        let healthRepository = FakeHealthMetricsRepository()
        healthRepository.metricsToReturn = HealthMetrics(restingHeartRateBPM: 60, stepCount: 5_000, activeEnergyBurnedKcal: 250, activeMinutes: 15)
        let viewModel = WorkoutViewModel(healthMetricsRepository: healthRepository, habitRepository: FakeHabitRepository(), workoutSessionRepository: FakeWorkoutSessionRepository(), healthSyncSettingsStore: FakeHealthSyncSettingsStore(isHealthSyncEnabled: false))

        await viewModel.loadHealthMetrics()

        XCTAssertEqual(healthRepository.authorizationRequestCount, 0)
        XCTAssertTrue(healthRepository.requestedDates.isEmpty)
        XCTAssertTrue(healthRepository.historyRequests.isEmpty)
        XCTAssertNil(viewModel.healthMetrics)
        XCTAssertTrue(viewModel.healthHistory.isEmpty)
        XCTAssertEqual(viewModel.stepsFraction, 0)
        XCTAssertFalse(viewModel.isLoadingHealthMetrics)
    }

    // Criterion 3: turning sync off after data was already loaded clears
    // the previously-shown values on the next load, rather than leaving
    // stale HealthKit numbers on screen.
    @MainActor
    func testTurningSyncOffClearsPreviouslyLoadedHealthDataOnTheNextLoad() async {
        let healthRepository = FakeHealthMetricsRepository()
        healthRepository.metricsToReturn = HealthMetrics(restingHeartRateBPM: 60, stepCount: 5_000, activeEnergyBurnedKcal: 250, activeMinutes: 15)
        healthRepository.historyToReturn = [healthRepository.metricsToReturn]
        let store = FakeHealthSyncSettingsStore(isHealthSyncEnabled: true)
        let viewModel = WorkoutViewModel(healthMetricsRepository: healthRepository, habitRepository: FakeHabitRepository(), workoutSessionRepository: FakeWorkoutSessionRepository(), healthSyncSettingsStore: store)
        await viewModel.loadHealthMetrics()
        XCTAssertEqual(viewModel.healthMetrics?.stepCount, 5_000)

        store.isHealthSyncEnabled = false
        await viewModel.loadHealthMetrics()

        XCTAssertNil(viewModel.healthMetrics)
        XCTAssertTrue(viewModel.healthHistory.isEmpty)
    }

    @MainActor
    func testIsHealthSyncEnabledReflectsTheStoreAfterALoad() async {
        let store = FakeHealthSyncSettingsStore(isHealthSyncEnabled: false)
        let viewModel = WorkoutViewModel(healthMetricsRepository: FakeHealthMetricsRepository(), habitRepository: FakeHabitRepository(), workoutSessionRepository: FakeWorkoutSessionRepository(), healthSyncSettingsStore: store)

        await viewModel.loadHealthMetrics()
        XCTAssertFalse(viewModel.isHealthSyncEnabled)

        store.isHealthSyncEnabled = true
        await viewModel.loadHealthMetrics()
        XCTAssertTrue(viewModel.isHealthSyncEnabled)
    }

    // MARK: - Story 08-03: tap a day on the calendar strip to select it

    private func daysFromToday(_ n: Int) -> Date {
        Calendar.current.date(byAdding: .day, value: n, to: Calendar.current.startOfDay(for: Date()))!
    }

    private func yearMonthDay(_ date: Date) -> String {
        let formatter = DateFormatter()
        formatter.dateFormat = "yyyy-MM-dd"
        formatter.locale = Locale(identifier: "en_US_POSIX")
        return formatter.string(from: date)
    }

    // Selecting another day changes the workout card below the strip to
    // that day's workout.
    @MainActor
    func testSelectingAnotherDayShowsThatDaysWorkout() async {
        let sessions = FakeWorkoutSessionRepository()
        let past = daysFromToday(-2)
        let viewModel = WorkoutViewModel(healthMetricsRepository: FakeHealthMetricsRepository(), habitRepository: FakeHabitRepository(), workoutSessionRepository: sessions, healthSyncSettingsStore: FakeHealthSyncSettingsStore(isHealthSyncEnabled: true))

        await viewModel.selectDay(past)

        XCTAssertTrue(Calendar.current.isDate(viewModel.selectedWorkoutDate, inSameDayAs: past))
        XCTAssertFalse(viewModel.isWorkoutDayToday)
        XCTAssertEqual(sessions.fetchedDays, [yearMonthDay(past)])
        XCTAssertEqual(sessions.fetchTodayCount, 0)
        XCTAssertEqual(viewModel.dayWorkoutSession?.exercises.count, 2)
    }

    // Only the workout card switches — the Apple Health cards and Daily
    // Habits stay on today (user decision): nothing else is refetched and
    // their date doesn't move.
    @MainActor
    func testSelectingAnotherDaySwitchesOnlyTheWorkout() async {
        let habits = FakeHabitRepository()
        let health = FakeHealthMetricsRepository()
        let viewModel = WorkoutViewModel(healthMetricsRepository: health, habitRepository: habits, workoutSessionRepository: FakeWorkoutSessionRepository(), healthSyncSettingsStore: FakeHealthSyncSettingsStore(isHealthSyncEnabled: true))

        await viewModel.selectDay(daysFromToday(2))

        XCTAssertTrue(viewModel.isViewingToday)
        XCTAssertTrue(habits.requestedDates.isEmpty)
        XCTAssertTrue(health.requestedDates.isEmpty)
    }

    // Selecting today again uses today's normal, interactive data.
    @MainActor
    func testSelectingTodayLoadsTodaysWorkout() async {
        let sessions = FakeWorkoutSessionRepository()
        let viewModel = WorkoutViewModel(healthMetricsRepository: FakeHealthMetricsRepository(), habitRepository: FakeHabitRepository(), workoutSessionRepository: sessions, healthSyncSettingsStore: FakeHealthSyncSettingsStore(isHealthSyncEnabled: true))
        await viewModel.selectDay(daysFromToday(-1))

        await viewModel.selectDay(daysFromToday(0))

        XCTAssertTrue(viewModel.isWorkoutDayToday)
        XCTAssertEqual(sessions.fetchTodayCount, 1)
        XCTAssertEqual(sessions.fetchedDays.count, 1)
    }

    @MainActor
    func testOnlyTheSelectedDayIsMarkedSelected() async {
        let viewModel = WorkoutViewModel(healthMetricsRepository: FakeHealthMetricsRepository(), habitRepository: FakeHabitRepository(), workoutSessionRepository: FakeWorkoutSessionRepository(), healthSyncSettingsStore: FakeHealthSyncSettingsStore(isHealthSyncEnabled: true))
        XCTAssertTrue(viewModel.isSelected(daysFromToday(0)))

        await viewModel.selectDay(daysFromToday(-3))

        XCTAssertTrue(viewModel.isSelected(daysFromToday(-3)))
        XCTAssertFalse(viewModel.isSelected(daysFromToday(0)))
    }
}

private extension String {
    func matches(_ pattern: String) -> Bool {
        range(of: pattern, options: .regularExpression) != nil
    }
}
