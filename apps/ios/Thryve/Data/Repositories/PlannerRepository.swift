import Foundation

protocol PlannerRepository {
    /// Story 05-01 — always 200 with an `exercises: []` array for a day with
    /// no plan yet (Criterion 3), never a 404.
    func fetchPlanner(day: DayOfWeek) async throws -> PlannerDay

    /// Story 05-02 — appends with placeholder 3 sets/10 reps/no weight.
    /// Throws (409, surfaced as `APIClientError`) if the exercise is
    /// already in that day's plan; callers should prevent this from being
    /// reachable in the first place (Criterion 3) rather than relying on
    /// this as the primary guard.
    func addExercise(day: DayOfWeek, exerciseId: String) async throws -> PlannerExercise

    /// Story 05-03 — always sends the full current sets/reps/weight the
    /// inline editor shows, not a sparse patch of only-what-changed
    /// (`weight: nil` is the one exception, since there's no way to clear
    /// it back to the placeholder — see `UpdatePlannerExerciseRequest`).
    func updateExercise(day: DayOfWeek, entryId: String, sets: Int, reps: Int, weight: Double?) async throws -> PlannerExercise

    /// Story 05-04 — `204 No Content` on success; doesn't block a future
    /// `addExercise` for the same exerciseId/day (Criterion 3, enforced
    /// server-side).
    func deleteExercise(day: DayOfWeek, entryId: String) async throws

    /// Story 14-01 — appends `sourceDay`'s exercises to the end of `day`,
    /// skipping ones it already has and hidden ones; returns the new list.
    func cloneFrom(day: DayOfWeek, sourceDay: DayOfWeek) async throws -> CloneDayResult
}

struct APIPlannerRepository: PlannerRepository {
    let apiClient: APIClient

    func fetchPlanner(day: DayOfWeek) async throws -> PlannerDay {
        let response: APIResponse<PlannerDay> = try await apiClient.send(.planner(day: day))
        return response.data
    }

    func addExercise(day: DayOfWeek, exerciseId: String) async throws -> PlannerExercise {
        let endpoint = try Endpoint.addPlannerExercise(day: day, exerciseId: exerciseId)
        let response: APIResponse<PlannerExercise> = try await apiClient.send(endpoint)
        return response.data
    }

    func updateExercise(day: DayOfWeek, entryId: String, sets: Int, reps: Int, weight: Double?) async throws -> PlannerExercise {
        let endpoint = try Endpoint.updatePlannerExercise(day: day, entryId: entryId, sets: sets, reps: reps, weight: weight)
        let response: APIResponse<PlannerExercise> = try await apiClient.send(endpoint)
        return response.data
    }

    func deleteExercise(day: DayOfWeek, entryId: String) async throws {
        try await apiClient.sendNoContent(.deletePlannerExercise(day: day, entryId: entryId))
    }

    func cloneFrom(day: DayOfWeek, sourceDay: DayOfWeek) async throws -> CloneDayResult {
        let response: APIResponse<CloneDayResult> = try await apiClient.send(.clonePlannerDay(day: day, sourceDay: sourceDay))
        return response.data
    }
}
