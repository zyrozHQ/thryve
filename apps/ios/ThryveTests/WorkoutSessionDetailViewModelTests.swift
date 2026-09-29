import XCTest
@testable import Thryve

/// Story 07-02's Testing Task: the read-only Session Detail screen.
@MainActor
final class WorkoutSessionDetailViewModelTests: XCTestCase {
    private final class FakeWorkoutSessionRepository: WorkoutSessionRepository {
        var detailToReturn = WorkoutSessionDetail(id: "1", name: "Monday Workout", category: "STRENGTH", date: "2026-01-01", time: "14:00", exerciseCount: 3, selfieUrl: nil)
        var shouldThrow = false
        private(set) var requestedIds: [String] = []

        func fetchToday() async throws -> TodayWorkoutSession { fatalError("not used") }
        func setExerciseDone(exerciseId: String, isDone: Bool) async throws -> TodayWorkoutExercise { fatalError("not used") }
        func completeToday() async throws -> WorkoutCompletionSummary { fatalError("not used") }
        func fetchLedger(search: String?, from: String?, to: String?, page: Int, limit: Int) async throws -> (items: [WorkoutSessionSummary], pagination: APIPaginationMeta) {
            fatalError("not used")
        }

        func fetchSessionDetail(id: String) async throws -> WorkoutSessionDetail {
            requestedIds.append(id)
            if shouldThrow { throw APIClientError.invalidResponse }
            return detailToReturn
        }

        func uploadTodaySelfie(_ imageData: Data, contentType: String) async throws -> String { fatalError("not used") }

        func fetchDay(date: String) async throws -> TodayWorkoutSession { fatalError("not used") }

        func fetchWeekSummary(from: String, to: String) async throws -> [WorkoutDaySummary] {
            fatalError("not used")
        }
    }

    func testOnAppearLoadsTheDetailForTheGivenId() async {
        let repository = FakeWorkoutSessionRepository()
        let viewModel = WorkoutSessionDetailViewModel(sessionId: "abc", workoutSessionRepository: repository)

        await viewModel.onAppear()

        XCTAssertEqual(repository.requestedIds, ["abc"])
        XCTAssertEqual(viewModel.detail?.id, "1")
    }

    func testFailureSurfacesAnErrorMessageWithoutCrashing() async {
        let repository = FakeWorkoutSessionRepository()
        repository.shouldThrow = true
        let viewModel = WorkoutSessionDetailViewModel(sessionId: "abc", workoutSessionRepository: repository)

        await viewModel.onAppear()

        XCTAssertNotNil(viewModel.errorMessage)
        XCTAssertNil(viewModel.detail)
    }
}
