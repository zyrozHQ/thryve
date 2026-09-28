import Foundation

/// The metrics Health Sync/the Dashboard mirror live (docs/spec/spec.md#05,
/// Story 08-01): Resting HR, Step Pace (today's step count), Burn Goal
/// (today's active energy), and Active Minutes (Story 08-01's third ring —
/// not part of Story 01-03's original three). Any field is `nil` when
/// Health is unavailable, permission was denied, or there's simply no data
/// yet — HealthKit deliberately never distinguishes those cases from
/// application code (privacy-by-design), so neither does this app.
struct HealthMetrics: Equatable {
    let restingHeartRateBPM: Double?
    let stepCount: Double?
    let activeEnergyBurnedKcal: Double?
    let activeMinutes: Double?

    var isEmpty: Bool {
        restingHeartRateBPM == nil && stepCount == nil && activeEnergyBurnedKcal == nil && activeMinutes == nil
    }
}

/// Story 08-01, Criterion 2 — fixed defaults, not user-configurable: no
/// goal-setting UI exists anywhere in this app yet (that would be a
/// Settings/Profile story). 10,000 steps matches Apple's own Activity app's
/// long-standing default; the other two are reasonable, ordinary fitness
/// baselines, not arbitrary numbers picked to make the rings look good.
enum DailyHealthGoals {
    static let steps: Double = 10_000
    static let activeEnergyKcal: Double = 500
    static let activeMinutes: Double = 30
}
