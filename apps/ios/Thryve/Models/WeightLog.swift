import Foundation

/// Story 11-01 — mirrors backend `WeightLogResponseDto`: one day's body
/// weight. `date` is "YYYY-MM-DD" (server-local), unique per entry.
struct WeightLog: Decodable, Equatable, Identifiable {
    let date: String
    let weightKg: Double
    /// Story 19-03 — absent when not logged.
    var waistCm: Double? = nil

    var id: String { date }
}

/// Mirrors backend `LogWeightDto` — the `PUT /weight-logs/today` body.
struct LogWeightRequest: Encodable {
    let weightKg: Double
    /// Story 19-03 — omitted keeps today's earlier waist.
    var waistCm: Double? = nil
}
