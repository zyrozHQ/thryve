import Foundation

/// Onboarding Step 02/02 (docs/spec/spec.md#05) — the final onboarding step:
/// an Apple Health Auto-Sync toggle mirroring three live metrics. Per
/// Criterion 4, permission denial/unavailability must never block or alter
/// Continue — HealthKit itself makes this easy to guarantee correctly,
/// since it never reports read-permission grant/denial to application code
/// (privacy-by-design): the only observable signal is whether a fetch
/// actually returns data, so a "denied" toggle attempt just silently
/// reverts to off rather than erroring or blocking anything.
@Observable
@MainActor
final class HealthSyncViewModel {
    private let healthMetricsRepository: HealthMetricsRepository

    private(set) var isAutoSyncEnabled = false
    private(set) var isSyncing = false
    private(set) var metrics: HealthMetrics?

    init(healthMetricsRepository: HealthMetricsRepository) {
        self.healthMetricsRepository = healthMetricsRepository
    }

    /// Criterion 3: turning sync on plays a brief syncing transition, then
    /// settles to on with live values — or silently reverts if permission
    /// was denied/unavailable/there's no data yet (Criterion 4).
    func enableAutoSync() async {
        isSyncing = true
        await healthMetricsRepository.requestAuthorization()
        try? await Task.sleep(for: .milliseconds(900))
        let fetched = await healthMetricsRepository.fetchMetrics(for: Date())
        isSyncing = false
        if fetched.isEmpty {
            isAutoSyncEnabled = false
            metrics = nil
        } else {
            isAutoSyncEnabled = true
            metrics = fetched
        }
    }

    func disableAutoSync() {
        isAutoSyncEnabled = false
        metrics = nil
    }
}
