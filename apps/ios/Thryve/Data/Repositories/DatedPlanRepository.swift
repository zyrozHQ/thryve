import Foundation

/// Story 17-01/17-02 — one calendar date's workout (`/planner/dates/:date`).
/// Every write to a date without a one-time plan creates one server side,
/// copied from the weekday's plan (entry ids kept), then applies the change.
/// Dates are "YYYY-MM-DD"; past dates are rejected by the server (400).
protocol DatedPlanRepository {
    func fetchPlan(date: String) async throws -> DatedPlan
    func addExercise(date: String, exerciseId: String) async throws -> PlannerExercise
    func updateExercise(date: String, entryId: String, sets: Int, reps: Int, weight: Double?) async throws -> PlannerExercise
    func deleteExercise(date: String, entryId: String) async throws
    /// Replaces the entry's exercise in place, keeping sets/reps/weight.
    func swapExercise(date: String, entryId: String, exerciseId: String) async throws -> PlannerExercise
    /// Removes the date's one-time plan; the date goes back to its weekday plan.
    func resetToWeekly(date: String) async throws
    /// Moves `from`'s one-time plan to `to`; returns `to`'s plan.
    func movePlan(from: String, to: String) async throws -> DatedPlan
    /// Story 17-04 — copies the date's one-time plan into `day`'s weekly plan.
    func makeRecurring(date: String, day: DayOfWeek, mode: MakeRecurringMode) async throws -> MakeRecurringResult
}

struct APIDatedPlanRepository: DatedPlanRepository {
    let apiClient: APIClient

    func fetchPlan(date: String) async throws -> DatedPlan {
        let response: APIResponse<DatedPlan> = try await apiClient.send(.datedPlan(date: date))
        return response.data
    }

    func addExercise(date: String, exerciseId: String) async throws -> PlannerExercise {
        let response: APIResponse<PlannerExercise> = try await apiClient.send(try Endpoint.addDatedExercise(date: date, exerciseId: exerciseId))
        return response.data
    }

    func updateExercise(date: String, entryId: String, sets: Int, reps: Int, weight: Double?) async throws -> PlannerExercise {
        let endpoint = try Endpoint.updateDatedExercise(date: date, entryId: entryId, sets: sets, reps: reps, weight: weight)
        let response: APIResponse<PlannerExercise> = try await apiClient.send(endpoint)
        return response.data
    }

    func deleteExercise(date: String, entryId: String) async throws {
        try await apiClient.sendNoContent(.deleteDatedExercise(date: date, entryId: entryId))
    }

    func swapExercise(date: String, entryId: String, exerciseId: String) async throws -> PlannerExercise {
        let endpoint = try Endpoint.swapDatedExercise(date: date, entryId: entryId, exerciseId: exerciseId)
        let response: APIResponse<PlannerExercise> = try await apiClient.send(endpoint)
        return response.data
    }

    func resetToWeekly(date: String) async throws {
        try await apiClient.sendNoContent(.resetDatedPlan(date: date))
    }

    func makeRecurring(date: String, day: DayOfWeek, mode: MakeRecurringMode) async throws -> MakeRecurringResult {
        let endpoint = try Endpoint.makeDatedPlanRecurring(date: date, day: day, mode: mode)
        let response: APIResponse<MakeRecurringResult> = try await apiClient.send(endpoint)
        return response.data
    }

    func movePlan(from: String, to: String) async throws -> DatedPlan {
        let response: APIResponse<DatedPlan> = try await apiClient.send(try Endpoint.moveDatedPlan(from: from, to: to))
        return response.data
    }
}
