import Foundation

/// Story 18-04 — the diet plan, read-only on the phone (it's written by the
/// admin app and the coach skill).
protocol DietRepository {
    /// The effective plan for a date ("YYYY-MM-DD") — past, today or future.
    func fetchDay(date: String) async throws -> DietDay
    func fetchRules() async throws -> [String]
}

struct APIDietRepository: DietRepository {
    let apiClient: APIClient

    func fetchDay(date: String) async throws -> DietDay {
        let response: APIResponse<DietDay> = try await apiClient.send(.dietDay(date: date))
        return response.data
    }

    func fetchRules() async throws -> [String] {
        let response: APIResponse<DietRulesResponse> = try await apiClient.send(.dietRules)
        return response.data.rules
    }
}
