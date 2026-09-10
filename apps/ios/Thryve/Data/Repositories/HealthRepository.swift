import Foundation

protocol HealthRepository {
    func checkHealth() async throws -> HealthStatus
}

struct APIHealthRepository: HealthRepository {
    let apiClient: APIClient

    func checkHealth() async throws -> HealthStatus {
        let response: APIResponse<HealthStatus> = try await apiClient.send(.health)
        return response.data
    }
}
