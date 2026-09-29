import Foundation

protocol WorkoutSessionRepository {
    /// Story 06-01 — always 200; `isRestDay` (derived from a zero-exercise
    /// list) is the rest-day signal, never a 404.
    func fetchToday() async throws -> TodayWorkoutSession

    /// Story 08-03 — any calendar day's workout, same shape as `fetchToday`
    /// (read-only use); `date` already "YYYY-MM-DD".
    func fetchDay(date: String) async throws -> TodayWorkoutSession

    /// Story 06-02 — idempotent; scoped to the literal current date, so
    /// there's no way to address a past day's session through this call at
    /// all (Criterion 4 falls out of that structurally).
    func setExerciseDone(exerciseId: String, isDone: Bool) async throws -> TodayWorkoutExercise

    /// Story 06-05 — throws (surfaced as an `APIClientError`, a 409 from
    /// the server) if not every exercise is currently done; the server
    /// re-checks this fresh against its own stored state, never trusting
    /// whatever the client last fetched.
    func completeToday() async throws -> WorkoutCompletionSummary

    /// Story 07-01 — the Workout Ledger; `from`/`to` already "YYYY-MM-DD"
    /// when present. Throws `APIClientError.invalidResponse` if the backend
    /// ever omits pagination metadata, same contract as
    /// `ExerciseRepository.fetchExercises`.
    func fetchLedger(search: String?, from: String?, to: String?, page: Int, limit: Int) async throws -> (items: [WorkoutSessionSummary], pagination: APIPaginationMeta)

    /// Story 07-02 — the Session Detail screen. Throws (a 404
    /// `APIClientError`) for an unknown id or one that was never completed.
    func fetchSessionDetail(id: String) async throws -> WorkoutSessionDetail

    /// Story 08-02 — the Dashboard's Weekly Calendar Strip; `from`/`to`
    /// already "YYYY-MM-DD".
    func fetchWeekSummary(from: String, to: String) async throws -> [WorkoutDaySummary]

    /// Story 06-04 — the full presigned-URL round trip, same as the avatar:
    /// mint a URL, PUT the image straight to R2, then confirm (which
    /// attaches it to today's session and deletes any previous selfie).
    /// Returns the selfie's short-lived signed URL.
    func uploadTodaySelfie(_ imageData: Data, contentType: String) async throws -> String
}

struct APIWorkoutSessionRepository: WorkoutSessionRepository {
    let apiClient: APIClient

    func fetchToday() async throws -> TodayWorkoutSession {
        let response: APIResponse<TodayWorkoutSession> = try await apiClient.send(.todayWorkoutSession)
        return response.data
    }

    func setExerciseDone(exerciseId: String, isDone: Bool) async throws -> TodayWorkoutExercise {
        let endpoint = try Endpoint.setWorkoutExerciseDone(exerciseId: exerciseId, isDone: isDone)
        let response: APIResponse<TodayWorkoutExercise> = try await apiClient.send(endpoint)
        return response.data
    }

    func uploadTodaySelfie(_ imageData: Data, contentType: String) async throws -> String {
        let urlResponse: APIResponse<SelfieUploadUrlResponse> = try await apiClient.send(try Endpoint.createSelfieUploadUrl(contentType: contentType))
        guard let uploadUrl = URL(string: urlResponse.data.uploadUrl) else {
            throw APIClientError.invalidResponse
        }

        try await PresignedUploader.upload(imageData, to: uploadUrl, contentType: contentType)

        let confirmResponse: APIResponse<SelfieResponse> = try await apiClient.send(try Endpoint.confirmSelfieUpload(key: urlResponse.data.key))
        return confirmResponse.data.selfieUrl
    }

    func fetchDay(date: String) async throws -> TodayWorkoutSession {
        let response: APIResponse<TodayWorkoutSession> = try await apiClient.send(.workoutDay(date: date))
        return response.data
    }

    func completeToday() async throws -> WorkoutCompletionSummary {
        let response: APIResponse<WorkoutCompletionSummary> = try await apiClient.send(.completeTodayWorkoutSession)
        return response.data
    }

    func fetchLedger(search: String?, from: String?, to: String?, page: Int, limit: Int) async throws -> (items: [WorkoutSessionSummary], pagination: APIPaginationMeta) {
        let endpoint = Endpoint.workoutSessions(search: search, from: from, to: to, page: page, limit: limit)
        let response: APIResponse<[WorkoutSessionSummary]> = try await apiClient.send(endpoint)
        guard let pagination = response.meta?.pagination else {
            throw APIClientError.invalidResponse
        }
        return (response.data, pagination)
    }

    func fetchSessionDetail(id: String) async throws -> WorkoutSessionDetail {
        let response: APIResponse<WorkoutSessionDetail> = try await apiClient.send(.workoutSession(id: id))
        return response.data
    }

    func fetchWeekSummary(from: String, to: String) async throws -> [WorkoutDaySummary] {
        let response: APIResponse<[WorkoutDaySummary]> = try await apiClient.send(.weekSummary(from: from, to: to))
        return response.data
    }
}
