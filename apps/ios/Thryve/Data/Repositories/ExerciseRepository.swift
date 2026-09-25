import Foundation

protocol ExerciseRepository {
    /// `bodyPart: nil` means "All" (no filter); `search: nil`/empty means no
    /// name filter. Throws `APIClientError.invalidResponse` if the backend
    /// ever omits pagination metadata — a paginated collection endpoint
    /// always includes it (see `docs/standards/api.md`).
    func fetchExercises(bodyPart: String?, search: String?, page: Int, limit: Int) async throws -> (items: [Exercise], pagination: APIPaginationMeta)

    /// Resolves an exercise's `relatedExercises` ids to full summaries —
    /// user follow-up on Story 02-03 (see `ExerciseDetailViewModel`).
    func fetchRelatedExercises(id: String) async throws -> [Exercise]

    /// Story 06-03 — Today's Exercise List only has the sparse
    /// Planner-derived shape (id/name/photo/sets/reps/weight) in hand, not
    /// the full catalog `Exercise` `ExerciseDetailView` needs, so it fetches
    /// this by id rather than reusing an already-loaded value the way the
    /// Library/Planner entry points do.
    func fetchExercise(id: String) async throws -> Exercise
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

    func fetchRelatedExercises(id: String) async throws -> [Exercise] {
        let response: APIResponse<[Exercise]> = try await apiClient.send(.relatedExercises(id: id))
        return response.data
    }

    func fetchExercise(id: String) async throws -> Exercise {
        let response: APIResponse<Exercise> = try await apiClient.send(.exercise(id: id))
        return response.data
    }
}
