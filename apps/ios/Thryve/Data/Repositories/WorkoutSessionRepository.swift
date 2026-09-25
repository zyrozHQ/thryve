import Foundation

protocol WorkoutSessionRepository {
    /// Story 06-01 — always 200; `isRestDay` (derived from a zero-exercise
    /// list) is the rest-day signal, never a 404.
    func fetchToday() async throws -> TodayWorkoutSession

    /// Story 06-02 — idempotent; scoped to the literal current date, so
    /// there's no way to address a past day's session through this call at
    /// all (Criterion 4 falls out of that structurally).
    func setExerciseDone(exerciseId: String, isDone: Bool) async throws -> TodayWorkoutExercise

    /// Story 06-05 — throws (surfaced as an `APIClientError`, a 409 from
    /// the server) if not every exercise is currently done; the server
    /// re-checks this fresh against its own stored state, never trusting
    /// whatever the client last fetched.
    func completeToday() async throws -> WorkoutCompletionSummary
}

struct APIWorkoutSessionRepository: WorkoutSessionRepository {
    let apiClient: APIClient

    func fetchToday() async throws -> TodayWorkoutSession {
        let response: APIResponse<TodayWorkoutSession> = try await apiClient.send(.todayWorkoutSession)
        return response.data
    }

    func setExerciseDone(exerciseId: String, isDone: Bool) async throws -> TodayWorkoutExercise {
        let endpoint = try Endpoint.setWorkoutExerciseDone(exerciseId: exerciseId, isDone: isDone)
        let response: APIResponse<TodayWorkoutExercise> = try await apiClient.send(endpoint)
        return response.data
    }

    func completeToday() async throws -> WorkoutCompletionSummary {
        let response: APIResponse<WorkoutCompletionSummary> = try await apiClient.send(.completeTodayWorkoutSession)
        return response.data
    }
}
