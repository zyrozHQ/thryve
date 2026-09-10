import Foundation

/// Mirrors the backend's `GET /health` response data (Story 00-02) — used
/// only for this story's launch-time smoke test, not a real feature model.
struct HealthStatus: Decodable {
    let status: String
    let db: String
}
