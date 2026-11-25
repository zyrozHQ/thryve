import Foundation

/// Story 11-01 — the daily weight log. There's deliberately no way to
/// write a specific date: the only write is today's entry, created or
/// updated in place by the backend.
protocol WeightLogRepository {
    /// Every entry, newest first.
    func fetchWeightLogs() async throws -> [WeightLog]
    /// Story 11-02 — entries on or after `date` ("YYYY-MM-DD"), newest
    /// first; the Dashboard trend's range.
    func fetchWeightLogs(from date: String) async throws -> [WeightLog]
    /// Logs or corrects today's weight (kg); also updates the profile's
    /// current weight server-side.
    func logTodayWeight(_ weightKg: Double) async throws -> WeightLog
    /// Story 19-03 — with today's waist (cm), when given.
    func logTodayWeight(_ weightKg: Double, waistCm: Double?) async throws -> WeightLog
}

extension WeightLogRepository {
    func logTodayWeight(_ weightKg: Double, waistCm: Double?) async throws -> WeightLog {
        try await logTodayWeight(weightKg)
    }
}

struct APIWeightLogRepository: WeightLogRepository {
    let apiClient: APIClient

    func fetchWeightLogs() async throws -> [WeightLog] {
        let response: APIResponse<[WeightLog]> = try await apiClient.send(.weightLogs)
        return response.data
    }

    func fetchWeightLogs(from date: String) async throws -> [WeightLog] {
        let response: APIResponse<[WeightLog]> = try await apiClient.send(.weightLogs(from: date))
        return response.data
    }

    func logTodayWeight(_ weightKg: Double) async throws -> WeightLog {
        try await logTodayWeight(weightKg, waistCm: nil)
    }

    func logTodayWeight(_ weightKg: Double, waistCm: Double?) async throws -> WeightLog {
        let response: APIResponse<WeightLog> = try await apiClient.send(try Endpoint.logTodayWeight(LogWeightRequest(weightKg: weightKg, waistCm: waistCm)))
        return response.data
    }
}
