import Foundation

protocol HabitRepository {
    func createHabit(_ request: CreateHabitRequest) async throws -> Habit

    /// Pulled forward from Story 03-04's scope — a habit list that doesn't
    /// survive an app relaunch isn't useful, so this landed alongside 03-01.
    func fetchHabits() async throws -> [Habit]

    /// Story 03-02 — always sends the full current form state (never a
    /// sparse patch), matching backend `UpdateHabitDto`'s doc comment on
    /// why that's required for `selectedDays` validation to hold.
    func updateHabit(id: String, _ request: CreateHabitRequest) async throws -> Habit

    /// Story 03-03 — irreversible; the confirmation step lives in
    /// `HabitFormView`, not here.
    func deleteHabit(id: String) async throws

    /// Story 04-01 — `date` must be "YYYY-MM-DD" (the caller's local
    /// calendar day, formatted via `WorkoutViewModel`'s formatter).
    func fetchDueHabits(date: String) async throws -> [Habit]
}

struct APIHabitRepository: HabitRepository {
    let apiClient: APIClient

    func createHabit(_ request: CreateHabitRequest) async throws -> Habit {
        let endpoint = try Endpoint.createHabit(request)
        let response: APIResponse<Habit> = try await apiClient.send(endpoint)
        return response.data
    }

    func fetchHabits() async throws -> [Habit] {
        let response: APIResponse<[Habit]> = try await apiClient.send(.habits)
        return response.data
    }

    func updateHabit(id: String, _ request: CreateHabitRequest) async throws -> Habit {
        let endpoint = try Endpoint.updateHabit(id: id, request)
        let response: APIResponse<Habit> = try await apiClient.send(endpoint)
        return response.data
    }

    func deleteHabit(id: String) async throws {
        try await apiClient.sendNoContent(.deleteHabit(id: id))
    }

    func fetchDueHabits(date: String) async throws -> [Habit] {
        let response: APIResponse<[Habit]> = try await apiClient.send(.dueHabits(date: date))
        return response.data
    }
}
