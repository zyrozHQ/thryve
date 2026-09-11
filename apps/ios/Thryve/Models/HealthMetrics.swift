import Foundation

/// The three metrics Health Sync mirrors live (docs/spec/spec.md#05):
/// Resting HR, Step Pace (today's step count), Burn Goal (today's active
/// energy). Any field is `nil` when Health is unavailable, permission was
/// denied, or there's simply no data yet — HealthKit deliberately never
/// distinguishes those cases from application code (privacy-by-design), so
/// neither does this app.
struct HealthMetrics: Equatable {
    let restingHeartRateBPM: Double?
    let stepCount: Double?
    let activeEnergyBurnedKcal: Double?

    var isEmpty: Bool {
        restingHeartRateBPM == nil && stepCount == nil && activeEnergyBurnedKcal == nil
    }
}
