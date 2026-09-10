import Foundation

/// Mirrors backend `UpdatePhysicalBaselineDto` — the write body for
/// `POST /profile/physical-baseline`. All values are canonical metric units
/// (kg/cm); unit display/toggling is purely a view-layer concern.
struct UpdatePhysicalBaselineRequest: Encodable {
    let currentWeightKg: Double
    let goalWeightKg: Double
    let heightCm: Double
    let bodyFatPercent: Double
}

/// Mirrors backend `ProfileResponseDto`.
struct Profile: Decodable {
    let id: String
    let currentWeightKg: Double
    let goalWeightKg: Double
    let heightCm: Double
    let bodyFatPercent: Double
}
