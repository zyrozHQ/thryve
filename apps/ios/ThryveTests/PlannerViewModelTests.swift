import XCTest
@testable import Thryve

/// Story 05-01's iOS Task: day selector + exercise card list for the
/// Exercise Planner screen.
final class PlannerViewModelTests: XCTestCase {
    private final class FakePlannerRepository: PlannerRepository {
        private(set) var requestedDays: [DayOfWeek] = []
        var exercisesByDay: [DayOfWeek: [PlannerExercise]] = [:]
        var shouldThrowOnAdd = false
        private(set) var addCalls: [(day: DayOfWeek, exerciseId: String)] = []
        var exerciseToReturnFromAdd: PlannerExercise?
        var shouldThrowOnUpdate = false
        private(set) var updateCalls: [(day: DayOfWeek, entryId: String, sets: Int, reps: Int, weight: Double?)] = []
        var exerciseToReturnFromUpdate: PlannerExercise?
        var shouldThrowOnDelete = false
        private(set) var deleteCalls: [(day: DayOfWeek, entryId: String)] = []

        func fetchPlanner(day: DayOfWeek) async throws -> PlannerDay {
            requestedDays.append(day)
            return PlannerDay(day: day, exercises: exercisesByDay[day] ?? [])
        }

        func addExercise(day: DayOfWeek, exerciseId: String) async throws -> PlannerExercise {
            addCalls.append((day, exerciseId))
            if shouldThrowOnAdd { throw APIClientError.invalidResponse }
            return exerciseToReturnFromAdd ?? PlannerExercise(id: exerciseId, exerciseId: exerciseId, name: "Added", imageUrl: nil, sets: 3, reps: 10, weight: nil)
        }

        func updateExercise(day: DayOfWeek, entryId: String, sets: Int, reps: Int, weight: Double?) async throws -> PlannerExercise {
            updateCalls.append((day, entryId, sets, reps, weight))
            if shouldThrowOnUpdate { throw APIClientError.invalidResponse }
            return exerciseToReturnFromUpdate ?? PlannerExercise(id: entryId, exerciseId: entryId, name: "Updated", imageUrl: nil, sets: sets, reps: reps, weight: weight)
        }

        func deleteExercise(day: DayOfWeek, entryId: String) async throws {
            deleteCalls.append((day, entryId))
            if shouldThrowOnDelete { throw APIClientError.invalidResponse }
        }
    }

    private func makeExercise(id: String, sets: Int = 3, reps: Int = 10, weight: Double? = nil) -> PlannerExercise {
        PlannerExercise(id: id, exerciseId: id, name: "Exercise \(id)", imageUrl: nil, sets: sets, reps: reps, weight: weight)
    }

    @MainActor
    func testDefaultSelectedDayIsToday() {
        let viewModel = PlannerViewModel(plannerRepository: FakePlannerRepository(), initialDay: .wed)

        XCTAssertEqual(viewModel.selectedDay, .wed)
        XCTAssertTrue(viewModel.exercises.isEmpty)
    }

    @MainActor
    func testOnAppearLoadsTheInitiallySelectedDay() async {
        let repository = FakePlannerRepository()
        repository.exercisesByDay[.mon] = [makeExercise(id: "1")]
        let viewModel = PlannerViewModel(plannerRepository: repository, initialDay: .mon)

        await viewModel.onAppear()

        XCTAssertEqual(viewModel.exercises.map(\.id), ["1"])
        XCTAssertEqual(repository.requestedDays, [.mon])
    }

    // Criterion 1: tapping a day highlights it and shows that day's exercises.
    @MainActor
    func testSelectingADayLoadsAndHighlightsThatDay() async {
        let repository = FakePlannerRepository()
        repository.exercisesByDay[.tue] = [makeExercise(id: "2")]
        let viewModel = PlannerViewModel(plannerRepository: repository, initialDay: .mon)
        await viewModel.onAppear()

        await viewModel.selectDay(.tue)

        XCTAssertEqual(viewModel.selectedDay, .tue)
        XCTAssertEqual(viewModel.exercises.map(\.id), ["2"])
        XCTAssertEqual(repository.requestedDays, [.mon, .tue])
    }

    @MainActor
    func testSelectingTheAlreadySelectedDayDoesNotReload() async {
        let repository = FakePlannerRepository()
        repository.exercisesByDay[.mon] = [makeExercise(id: "1")]
        let viewModel = PlannerViewModel(plannerRepository: repository, initialDay: .mon)
        await viewModel.onAppear()

        await viewModel.selectDay(.mon)

        XCTAssertEqual(repository.requestedDays, [.mon])
    }

    // Criterion 3: a day with no exercises yet is a clean empty state.
    @MainActor
    func testADayWithNoPlanYetLoadsAsEmpty() async {
        let repository = FakePlannerRepository()
        let viewModel = PlannerViewModel(plannerRepository: repository, initialDay: .sun)

        await viewModel.onAppear()

        XCTAssertEqual(viewModel.exercises, [])
    }

    // MARK: - Story 05-02: `PlannerAddTarget` conformance

    @MainActor
    func testIsExerciseInPlanReflectsCurrentlyLoadedExercises() async {
        let repository = FakePlannerRepository()
        repository.exercisesByDay[.mon] = [makeExercise(id: "1")]
        let viewModel = PlannerViewModel(plannerRepository: repository, initialDay: .mon)
        await viewModel.onAppear()

        XCTAssertTrue(viewModel.isExerciseInPlan("1"))
        XCTAssertFalse(viewModel.isExerciseInPlan("2"))
    }

    @MainActor
    func testAddExerciseCallsTheRepositoryForTheSelectedDayAndAppendsTheResult() async throws {
        let repository = FakePlannerRepository()
        repository.exerciseToReturnFromAdd = makeExercise(id: "9")
        let viewModel = PlannerViewModel(plannerRepository: repository, initialDay: .fri)

        try await viewModel.addExercise("9")

        XCTAssertEqual(repository.addCalls.count, 1)
        XCTAssertEqual(repository.addCalls.first?.day, .fri)
        XCTAssertEqual(repository.addCalls.first?.exerciseId, "9")
        XCTAssertEqual(viewModel.exercises.map(\.id), ["9"])
    }

    @MainActor
    func testAddExercisePropagatesAFailureWithoutAppending() async {
        let repository = FakePlannerRepository()
        repository.shouldThrowOnAdd = true
        let viewModel = PlannerViewModel(plannerRepository: repository, initialDay: .fri)

        do {
            try await viewModel.addExercise("9")
            XCTFail("expected addExercise to throw")
        } catch {
            // expected
        }

        XCTAssertTrue(viewModel.exercises.isEmpty)
    }

    // MARK: - Story 05-03: inline edit

    // Criterion 1/2
    @MainActor
    func testUpdateExerciseReplacesTheMatchingEntryInPlace() async {
        let repository = FakePlannerRepository()
        repository.exercisesByDay[.mon] = [makeExercise(id: "1"), makeExercise(id: "2")]
        repository.exerciseToReturnFromUpdate = makeExercise(id: "1", sets: 4, reps: 8, weight: 62.5)
        let viewModel = PlannerViewModel(plannerRepository: repository, initialDay: .mon)
        await viewModel.onAppear()

        await viewModel.updateExercise(entryId: "1", sets: 4, reps: 8, weight: 62.5)

        XCTAssertEqual(repository.updateCalls.count, 1)
        XCTAssertEqual(repository.updateCalls.first?.day, .mon)
        XCTAssertEqual(repository.updateCalls.first?.entryId, "1")
        let updated = viewModel.exercises.first { $0.id == "1" }
        XCTAssertEqual(updated?.sets, 4)
        XCTAssertEqual(updated?.reps, 8)
        XCTAssertEqual(updated?.weight, 62.5)
    }

    // Criterion 3
    @MainActor
    func testUpdateExerciseDoesNotAffectAnyOtherEntry() async {
        let repository = FakePlannerRepository()
        repository.exercisesByDay[.mon] = [makeExercise(id: "1"), makeExercise(id: "2", sets: 5, reps: 5)]
        repository.exerciseToReturnFromUpdate = makeExercise(id: "1", sets: 4, reps: 8)
        let viewModel = PlannerViewModel(plannerRepository: repository, initialDay: .mon)
        await viewModel.onAppear()

        await viewModel.updateExercise(entryId: "1", sets: 4, reps: 8, weight: nil)

        let untouched = viewModel.exercises.first { $0.id == "2" }
        XCTAssertEqual(untouched?.sets, 5)
        XCTAssertEqual(untouched?.reps, 5)
    }

    @MainActor
    func testUpdateExerciseLeavesTheListUnchangedOnFailure() async {
        let repository = FakePlannerRepository()
        repository.exercisesByDay[.mon] = [makeExercise(id: "1")]
        repository.shouldThrowOnUpdate = true
        let viewModel = PlannerViewModel(plannerRepository: repository, initialDay: .mon)
        await viewModel.onAppear()

        await viewModel.updateExercise(entryId: "1", sets: 4, reps: 8, weight: nil)

        let unchanged = viewModel.exercises.first { $0.id == "1" }
        XCTAssertEqual(unchanged?.sets, 3)
        XCTAssertEqual(unchanged?.reps, 10)
    }

    // MARK: - Story 05-04: delete

    // Criterion 1/2
    @MainActor
    func testDeleteExerciseRemovesOnlyTheMatchingEntryPreservingOrder() async {
        let repository = FakePlannerRepository()
        repository.exercisesByDay[.mon] = [makeExercise(id: "1"), makeExercise(id: "2"), makeExercise(id: "3")]
        let viewModel = PlannerViewModel(plannerRepository: repository, initialDay: .mon)
        await viewModel.onAppear()

        await viewModel.deleteExercise(entryId: "2")

        XCTAssertEqual(repository.deleteCalls.count, 1)
        XCTAssertEqual(repository.deleteCalls.first?.day, .mon)
        XCTAssertEqual(repository.deleteCalls.first?.entryId, "2")
        XCTAssertEqual(viewModel.exercises.map(\.id), ["1", "3"])
    }

    @MainActor
    func testDeleteExerciseLeavesTheListUnchangedOnFailure() async {
        let repository = FakePlannerRepository()
        repository.exercisesByDay[.mon] = [makeExercise(id: "1")]
        repository.shouldThrowOnDelete = true
        let viewModel = PlannerViewModel(plannerRepository: repository, initialDay: .mon)
        await viewModel.onAppear()

        await viewModel.deleteExercise(entryId: "1")

        XCTAssertEqual(viewModel.exercises.map(\.id), ["1"])
    }
}
