import XCTest
@testable import Thryve

/// Story 07-01's Testing Task: the Workout Ledger's search/date-range
/// filtering and explicit (not infinite-scroll) pagination.
@MainActor
final class WorkoutLedgerViewModelTests: XCTestCase {
    private final class FakeWorkoutSessionRepository: WorkoutSessionRepository {
        var itemsToReturn: [WorkoutSessionSummary] = []
        var paginationToReturn = APIPaginationMeta(totalItems: 0, itemsPerPage: 20, totalPages: 0, currentPage: 1)
        var shouldThrow = false
        private(set) var ledgerCalls: [(search: String?, from: String?, to: String?, page: Int, limit: Int)] = []

        func fetchToday() async throws -> TodayWorkoutSession { fatalError("not used") }
        func setExerciseDone(exerciseId: String, isDone: Bool) async throws -> TodayWorkoutExercise { fatalError("not used") }
        func completeToday() async throws -> WorkoutCompletionSummary { fatalError("not used") }

        func fetchLedger(search: String?, from: String?, to: String?, page: Int, limit: Int) async throws -> (items: [WorkoutSessionSummary], pagination: APIPaginationMeta) {
            ledgerCalls.append((search, from, to, page, limit))
            if shouldThrow { throw APIClientError.invalidResponse }
            return (itemsToReturn, paginationToReturn)
        }

        func fetchSessionDetail(id: String) async throws -> WorkoutSessionDetail {
            fatalError("not used")
        }

        func uploadTodaySelfie(_ imageData: Data, contentType: String) async throws -> String { fatalError("not used") }

        func fetchDay(date: String) async throws -> TodayWorkoutSession { fatalError("not used") }

        func fetchWeekSummary(from: String, to: String) async throws -> [WorkoutDaySummary] {
            fatalError("not used")
        }
    }

    private func makeSummary(id: String, date: String) -> WorkoutSessionSummary {
        WorkoutSessionSummary(id: id, name: "Monday Workout", category: "STRENGTH", date: date, time: "14:00", exerciseCount: 3)
    }

    func testOnAppearLoadsSessionsFromTheRepository() async {
        let repository = FakeWorkoutSessionRepository()
        repository.itemsToReturn = [makeSummary(id: "1", date: "2026-01-01")]
        let viewModel = WorkoutLedgerViewModel(workoutSessionRepository: repository)

        await viewModel.onAppear()

        XCTAssertEqual(viewModel.sessions.map(\.id), ["1"])
    }

    func testOnAppearDefaultsToTheLast30DaysRange() async {
        let repository = FakeWorkoutSessionRepository()
        let viewModel = WorkoutLedgerViewModel(workoutSessionRepository: repository)

        await viewModel.onAppear()

        XCTAssertEqual(repository.ledgerCalls.first?.from, WorkoutLedgerDateRange.last30Days.fromDateString())
    }

    func testSearchReloadsWithTheGivenTerm() async {
        let repository = FakeWorkoutSessionRepository()
        let viewModel = WorkoutLedgerViewModel(workoutSessionRepository: repository)
        await viewModel.onAppear()

        await viewModel.search("monday")

        XCTAssertEqual(repository.ledgerCalls.last?.search, "monday")
    }

    func testEmptySearchIsSentAsNilNotAnEmptyString() async {
        let repository = FakeWorkoutSessionRepository()
        let viewModel = WorkoutLedgerViewModel(workoutSessionRepository: repository)

        await viewModel.search("")

        XCTAssertNil(repository.ledgerCalls.last?.search)
    }

    func testSelectingARangeReloadsWithItsFromDate() async {
        let repository = FakeWorkoutSessionRepository()
        let viewModel = WorkoutLedgerViewModel(workoutSessionRepository: repository)
        await viewModel.onAppear()

        await viewModel.selectRange(.allTime)

        XCTAssertNil(repository.ledgerCalls.last?.from)
        XCTAssertEqual(viewModel.selectedRange, .allTime)
    }

    // Criterion 4: pagination, not infinite scroll — only exercised via an
    // explicit `loadMore()` call, never a side effect of reading `sessions`.
    func testLoadMoreAppendsTheNextPageRatherThanReplacing() async {
        let repository = FakeWorkoutSessionRepository()
        repository.itemsToReturn = [makeSummary(id: "1", date: "2026-01-05")]
        repository.paginationToReturn = APIPaginationMeta(totalItems: 2, itemsPerPage: 1, totalPages: 2, currentPage: 1)
        let viewModel = WorkoutLedgerViewModel(workoutSessionRepository: repository)
        await viewModel.onAppear()

        repository.itemsToReturn = [makeSummary(id: "2", date: "2026-01-04")]
        repository.paginationToReturn = APIPaginationMeta(totalItems: 2, itemsPerPage: 1, totalPages: 2, currentPage: 2)
        await viewModel.loadMore()

        XCTAssertEqual(viewModel.sessions.map(\.id), ["1", "2"])
        XCTAssertEqual(repository.ledgerCalls.last?.page, 2)
    }

    func testLoadMoreDoesNothingWhenNoMorePagesRemain() async {
        let repository = FakeWorkoutSessionRepository()
        repository.paginationToReturn = APIPaginationMeta(totalItems: 1, itemsPerPage: 20, totalPages: 1, currentPage: 1)
        let viewModel = WorkoutLedgerViewModel(workoutSessionRepository: repository)
        await viewModel.onAppear()

        await viewModel.loadMore()

        XCTAssertEqual(repository.ledgerCalls.count, 1)
    }

    func testFailureSurfacesAnErrorMessageWithoutCrashing() async {
        let repository = FakeWorkoutSessionRepository()
        repository.shouldThrow = true
        let viewModel = WorkoutLedgerViewModel(workoutSessionRepository: repository)

        await viewModel.onAppear()

        XCTAssertNotNil(viewModel.errorMessage)
        XCTAssertEqual(viewModel.sessions, [])
    }
}
