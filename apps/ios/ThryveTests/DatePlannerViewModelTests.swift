import XCTest
@testable import Thryve

/// Story 17-02 — the date editor: one calendar date's workout (one-time or
/// weekly), add / edit / delete / swap, Reset to weekly plan, Move to….
final class DatePlannerViewModelTests: XCTestCase {
    private final class FakeDatedPlanRepository: DatedPlanRepository {
        var plansByDate: [String: DatedPlan] = [:]
        var shouldThrow = false
        private(set) var addCalls: [(date: String, exerciseId: String)] = []
        private(set) var updateCalls: [(date: String, entryId: String, sets: Int, reps: Int, weight: Double?)] = []
        private(set) var deleteCalls: [(date: String, entryId: String)] = []
        private(set) var swapCalls: [(date: String, entryId: String, exerciseId: String)] = []
        private(set) var resetCalls: [String] = []
        private(set) var moveCalls: [(from: String, to: String)] = []
        private(set) var makeRecurringCalls: [(date: String, day: DayOfWeek, mode: MakeRecurringMode)] = []
        var makeRecurringResult = MakeRecurringResult(day: .fri, copied: 2, skipped: 1)

        func fetchPlan(date: String) async throws -> DatedPlan {
            if shouldThrow { throw APIClientError.invalidResponse }
            return plansByDate[date] ?? DatedPlan(date: date, day: .mon, isOneTime: false, exercises: [])
        }

        func addExercise(date: String, exerciseId: String) async throws -> PlannerExercise {
            addCalls.append((date, exerciseId))
            if shouldThrow { throw APIClientError.invalidResponse }
            return PlannerExercise(id: "new-\(exerciseId)", exerciseId: exerciseId, name: "Added", imageUrl: nil, sets: 3, reps: 10, weight: nil)
        }

        func updateExercise(date: String, entryId: String, sets: Int, reps: Int, weight: Double?) async throws -> PlannerExercise {
            updateCalls.append((date, entryId, sets, reps, weight))
            if shouldThrow { throw APIClientError.invalidResponse }
            return PlannerExercise(id: entryId, exerciseId: "ex-\(entryId)", name: "Updated", imageUrl: nil, sets: sets, reps: reps, weight: weight)
        }

        func deleteExercise(date: String, entryId: String) async throws {
            deleteCalls.append((date, entryId))
            if shouldThrow { throw APIClientError.invalidResponse }
        }

        func swapExercise(date: String, entryId: String, exerciseId: String) async throws -> PlannerExercise {
            swapCalls.append((date, entryId, exerciseId))
            if shouldThrow { throw APIClientError.invalidResponse }
            return PlannerExercise(id: entryId, exerciseId: exerciseId, name: "Swapped", imageUrl: nil, sets: 4, reps: 6, weight: 90)
        }

        func resetToWeekly(date: String) async throws {
            resetCalls.append(date)
            if shouldThrow { throw APIClientError.invalidResponse }
        }

        func makeRecurring(date: String, day: DayOfWeek, mode: MakeRecurringMode) async throws -> MakeRecurringResult {
            makeRecurringCalls.append((date, day, mode))
            if shouldThrow { throw APIClientError.invalidResponse }
            return makeRecurringResult
        }

        func movePlan(from: String, to: String) async throws -> DatedPlan {
            moveCalls.append((from, to))
            if shouldThrow { throw APIClientError.invalidResponse }
            return DatedPlan(date: to, day: .tue, isOneTime: true, exercises: [])
        }
    }

    private let date = "2026-11-23"

    private func exercise(_ id: String, exerciseId: String? = nil) -> PlannerExercise {
        PlannerExercise(id: id, exerciseId: exerciseId ?? "ex-\(id)", name: "Exercise \(id)", imageUrl: nil, sets: 3, reps: 10, weight: nil)
    }

    @MainActor
    private func makeViewModel(_ repository: FakeDatedPlanRepository, isOneTime: Bool = false, exercises: [PlannerExercise]? = nil) async -> DatePlannerViewModel {
        repository.plansByDate[date] = DatedPlan(date: date, day: .mon, isOneTime: isOneTime, exercises: exercises ?? [exercise("1"), exercise("2")])
        let viewModel = DatePlannerViewModel(date: date, repository: repository)
        await viewModel.onAppear()
        return viewModel
    }

    @MainActor
    func testOnAppearLoadsTheDatesPlanAndWhetherItIsOneTime() async {
        let repository = FakeDatedPlanRepository()
        let viewModel = await makeViewModel(repository, isOneTime: true)

        XCTAssertEqual(viewModel.exercises.map(\.id), ["1", "2"])
        XCTAssertTrue(viewModel.isOneTime)
        XCTAssertNil(viewModel.errorMessage)
    }

    @MainActor
    func testLoadFailureShowsAnError() async {
        let repository = FakeDatedPlanRepository()
        repository.shouldThrow = true
        let viewModel = DatePlannerViewModel(date: date, repository: repository)
        await viewModel.onAppear()

        XCTAssertNotNil(viewModel.errorMessage)
    }

    @MainActor
    func testTitleAndCTALabelUseTheDate() async {
        let viewModel = await makeViewModel(FakeDatedPlanRepository())
        XCTAssertEqual(viewModel.planLabel, "MON 23 NOV")
    }

    // Criterion 2 — the first change makes the date one-time (copy-on-first-write server side).
    @MainActor
    func testAddingAppendsAndMarksThePlanOneTime() async throws {
        let repository = FakeDatedPlanRepository()
        let viewModel = await makeViewModel(repository)

        try await viewModel.addExercise("ex-9")

        XCTAssertEqual(repository.addCalls.map(\.exerciseId), ["ex-9"])
        XCTAssertEqual(viewModel.exercises.map(\.exerciseId), ["ex-1", "ex-2", "ex-9"])
        XCTAssertTrue(viewModel.isOneTime)
        XCTAssertTrue(viewModel.isExerciseInPlan("ex-9"))
    }

    @MainActor
    func testUpdateReplacesTheEntryInPlace() async {
        let repository = FakeDatedPlanRepository()
        let viewModel = await makeViewModel(repository)

        await viewModel.updateExercise(entryId: "2", sets: 5, reps: 5, weight: 100)

        XCTAssertEqual(viewModel.exercises[1].sets, 5)
        XCTAssertEqual(viewModel.exercises[1].weight, 100)
        XCTAssertTrue(viewModel.isOneTime)
    }

    @MainActor
    func testDeleteRemovesTheEntry() async {
        let repository = FakeDatedPlanRepository()
        let viewModel = await makeViewModel(repository)

        await viewModel.deleteExercise(entryId: "1")

        XCTAssertEqual(viewModel.exercises.map(\.id), ["2"])
        XCTAssertTrue(viewModel.isOneTime)
    }

    @MainActor
    func testFailedDeleteKeepsTheEntryAndShowsAnError() async {
        let repository = FakeDatedPlanRepository()
        let viewModel = await makeViewModel(repository)
        repository.shouldThrow = true

        await viewModel.deleteExercise(entryId: "1")

        XCTAssertEqual(viewModel.exercises.map(\.id), ["1", "2"])
        XCTAssertNotNil(viewModel.errorMessage)
    }

    // Swap — Library's CTA goes through the same add-target, in swap mode.
    @MainActor
    func testSwapModeReplacesTheEntryInsteadOfAdding() async throws {
        let repository = FakeDatedPlanRepository()
        let viewModel = await makeViewModel(repository)

        viewModel.beginSwap(entryId: "1")
        XCTAssertTrue(viewModel.isSwapping)
        try await viewModel.addExercise("ex-7")

        XCTAssertTrue(repository.addCalls.isEmpty)
        XCTAssertEqual(repository.swapCalls.map { [$0.entryId, $0.exerciseId] }, [["1", "ex-7"]])
        XCTAssertEqual(viewModel.exercises.map(\.exerciseId), ["ex-7", "ex-2"])
        XCTAssertFalse(viewModel.isSwapping)
    }

    @MainActor
    func testCancelSwapGoesBackToAdding() async {
        let viewModel = await makeViewModel(FakeDatedPlanRepository())
        viewModel.beginSwap(entryId: "1")
        viewModel.cancelSwap()
        XCTAssertFalse(viewModel.isSwapping)
    }

    // Criterion 3
    @MainActor
    func testResetToWeeklyDeletesTheOneTimePlanAndReloads() async {
        let repository = FakeDatedPlanRepository()
        let viewModel = await makeViewModel(repository, isOneTime: true)
        repository.plansByDate[date] = DatedPlan(date: date, day: .mon, isOneTime: false, exercises: [exercise("w")])

        await viewModel.resetToWeekly()

        XCTAssertEqual(repository.resetCalls, [date])
        XCTAssertFalse(viewModel.isOneTime)
        XCTAssertEqual(viewModel.exercises.map(\.id), ["w"])
    }

    // Criterion 4
    @MainActor
    func testMoveSendsTheTargetDateAndReloadsThisDate() async {
        let repository = FakeDatedPlanRepository()
        let viewModel = await makeViewModel(repository, isOneTime: true)
        repository.plansByDate[date] = DatedPlan(date: date, day: .mon, isOneTime: false, exercises: [])
        let target = DateComponents(calendar: .current, year: 2026, month: 11, day: 25).date!

        let moved = await viewModel.move(to: target)

        XCTAssertTrue(moved)
        XCTAssertEqual(repository.moveCalls.map { [$0.from, $0.to] }, [[date, "2026-11-25"]])
        XCTAssertFalse(viewModel.isOneTime)
    }

    @MainActor
    func testMoveFailureReportsFalseWithAnError() async {
        let repository = FakeDatedPlanRepository()
        let viewModel = await makeViewModel(repository, isOneTime: true)
        repository.shouldThrow = true

        let moved = await viewModel.move(to: Date())

        XCTAssertFalse(moved)
        XCTAssertNotNil(viewModel.errorMessage)
    }

    func testTodayWorkoutSessionDecodesWithAndWithoutIsOneTime() throws {
        let withFlag = #"{"day":"mon","isRestDay":true,"exercises":[],"selfieUrl":null,"isOneTime":true}"#
        let without = #"{"day":"mon","isRestDay":true,"exercises":[],"selfieUrl":null}"#
        let decoder = JSONDecoder()

        XCTAssertTrue(try decoder.decode(TodayWorkoutSession.self, from: Data(withFlag.utf8)).isOneTimePlan)
        XCTAssertFalse(try decoder.decode(TodayWorkoutSession.self, from: Data(without.utf8)).isOneTimePlan)
    }

    // MARK: - Story 17-04: make it recurring

    @MainActor
    func testMakeRecurringDefaultsToTheDatesOwnWeekday() async {
        let viewModel = await makeViewModel(FakeDatedPlanRepository(), isOneTime: true)
        XCTAssertEqual(viewModel.weekday, .mon)
    }

    @MainActor
    func testMakeRecurringSendsDayAndModeAndReportsCopiedAndSkipped() async {
        let repository = FakeDatedPlanRepository()
        let viewModel = await makeViewModel(repository, isOneTime: true)

        let ok = await viewModel.makeRecurring(day: .fri, mode: .add)

        XCTAssertTrue(ok)
        XCTAssertEqual(repository.makeRecurringCalls.map { [$0.date, $0.day.rawValue, $0.mode.rawValue] }, [[date, "fri", "add"]])
        XCTAssertEqual(viewModel.infoMessage, "Copied 2 exercises to FRIDAY's plan · skipped 1 (already there or hidden)")
    }

    @MainActor
    func testMakeRecurringWithNothingSkippedSaysSo() async {
        let repository = FakeDatedPlanRepository()
        repository.makeRecurringResult = MakeRecurringResult(day: .mon, copied: 1, skipped: 0)
        let viewModel = await makeViewModel(repository, isOneTime: true)

        _ = await viewModel.makeRecurring(day: .mon, mode: .replace)

        XCTAssertEqual(viewModel.infoMessage, "Copied 1 exercise to MONDAY's plan")
    }

    @MainActor
    func testMakeRecurringFailureShowsAnError() async {
        let repository = FakeDatedPlanRepository()
        let viewModel = await makeViewModel(repository, isOneTime: true)
        repository.shouldThrow = true

        let ok = await viewModel.makeRecurring(day: .fri, mode: .replace)

        XCTAssertFalse(ok)
        XCTAssertNotNil(viewModel.errorMessage)
        XCTAssertNil(viewModel.infoMessage)
    }
}
