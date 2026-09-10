import Foundation

protocol ProfileRepository {
    func updatePhysicalBaseline(_ request: UpdatePhysicalBaselineRequest) async throws -> Profile
}

struct APIProfileRepository: ProfileRepository {
    let apiClient: APIClient

    func updatePhysicalBaseline(_ request: UpdatePhysicalBaselineRequest) async throws -> Profile {
        let endpoint = try Endpoint.physicalBaseline(request)
        let response: APIResponse<Profile> = try await apiClient.send(endpoint)
        return response.data
    }
}
