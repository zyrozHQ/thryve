import Foundation

/// The backend's catch-up habit sweep (`POST /habits/sweep`) — marks every
/// unchecked due habit `Missed` for each day since the last sweep. Called
/// from the splash screen: on Render's free plan the server sleeps, so its
/// own midnight job can't be relied on, and a launch also wakes it.
protocol HabitSweepRepository {
    /// The days swept ("YYYY-MM-DD"), oldest first; empty if nothing was due.
    func sweep() async throws -> [String]
}

struct APIHabitSweepRepository: HabitSweepRepository {
    let apiClient: APIClient

    func sweep() async throws -> [String] {
        let response: APIResponse<SweepResponse> = try await apiClient.send(.sweepHabits)
        return response.data.sweptDates
    }
}

/// Mirrors backend `SweepResponseDto`.
struct SweepResponse: Decodable {
    let sweptDates: [String]
}
