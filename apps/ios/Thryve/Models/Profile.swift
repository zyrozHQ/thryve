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

/// Mirrors backend `ProfileResponseDto`. `name`/`avatarUrl` are genuinely
/// `nil` until the user sets either from Settings (Story 09-01) — no
/// onboarding step ever captures a name, and no avatar exists until one is
/// uploaded.
struct Profile: Decodable {
    let id: String
    let currentWeightKg: Double
    let goalWeightKg: Double
    let heightCm: Double
    let bodyFatPercent: Double
    let name: String?
    let avatarUrl: String?
}

/// Mirrors backend `UpdateProfileDto` — `PATCH /profile` (Story 09-01). Every
/// field optional; `Encodable`'s synthesized `encode(to:)` omits a `nil`
/// property entirely (`encodeIfPresent`), so only the fields actually being
/// changed are sent — matching the backend's own partial-update contract.
struct UpdateProfileRequest: Encodable {
    var name: String?
    var currentWeightKg: Double?
    var goalWeightKg: Double?
    var heightCm: Double?
    var bodyFatPercent: Double?
}

/// Mirrors backend `AvatarUploadUrlResponseDto`.
struct AvatarUploadUrlResponse: Decodable {
    let uploadUrl: String
    let key: String
}

/// Mirrors backend `AvatarResponseDto`.
struct AvatarResponse: Decodable {
    let avatarUrl: String
}
