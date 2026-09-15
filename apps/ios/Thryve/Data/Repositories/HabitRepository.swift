import Foundation

protocol HabitRepository {
    func createHabit(_ request: CreateHabitRequest) async throws -> Habit

    /// Pulled forward from Story 03-04's scope — a habit list that doesn't
    /// survive an app relaunch isn't useful, so this landed alongside 03-01.
    func fetchHabits() async throws -> [Habit]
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
}
