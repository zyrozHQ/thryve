import Foundation

protocol ExerciseRepository {
    /// `bodyPart: nil` means "All" (no filter); `search: nil`/empty means no
    /// name filter. Throws `APIClientError.invalidResponse` if the backend
    /// ever omits pagination metadata — a paginated collection endpoint
    /// always includes it (see `docs/standards/api.md`).
    func fetchExercises(bodyPart: String?, search: String?, page: Int, limit: Int) async throws -> (items: [Exercise], pagination: APIPaginationMeta)
}

struct APIExerciseRepository: ExerciseRepository {
    let apiClient: APIClient

    func fetchExercises(bodyPart: String?, search: String?, page: Int, limit: Int) async throws -> (items: [Exercise], pagination: APIPaginationMeta) {
        let endpoint = Endpoint.exercises(bodyPart: bodyPart, search: search, page: page, limit: limit)
        let response: APIResponse<[Exercise]> = try await apiClient.send(endpoint)
        guard let pagination = response.meta?.pagination else {
            throw APIClientError.invalidResponse
        }
        return (response.data, pagination)
    }
}
