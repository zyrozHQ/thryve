import Foundation

/// Onboarding Step 02/02 (docs/spec/spec.md#05) — the final onboarding step:
/// an Apple Health Auto-Sync toggle mirroring three live metrics. Per
/// Criterion 4, permission denial/unavailability must never block or alter
/// Continue — HealthKit itself makes this easy to guarantee correctly,
/// since it never reports read-permission grant/denial to application code
/// (privacy-by-design): the only observable signal is whether a fetch
/// actually returns data, so a "denied" toggle attempt just silently
/// reverts to off rather than erroring or blocking anything.
///
/// Story 09-02 — also backs Settings' Data & Sync toggle. Each screen gets
/// its own instance, but both read and write the one persisted
/// `HealthSyncSettingsStore` flag, so they always converge on the same
/// state (and the Dashboard reads that same flag to decide whether to
/// touch HealthKit at all).
@Observable
@MainActor
final class HealthSyncViewModel {
    private let healthMetricsRepository: HealthMetricsRepository
    private let healthSyncSettingsStore: HealthSyncSettingsStore

    private(set) var isAutoSyncEnabled: Bool
    private(set) var isSyncing = false
    private(set) var metrics: HealthMetrics?

    init(healthMetricsRepository: HealthMetricsRepository, healthSyncSettingsStore: HealthSyncSettingsStore) {
        self.healthMetricsRepository = healthMetricsRepository
        self.healthSyncSettingsStore = healthSyncSettingsStore
        isAutoSyncEnabled = healthSyncSettingsStore.isHealthSyncEnabled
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
        healthSyncSettingsStore.isHealthSyncEnabled = isAutoSyncEnabled
    }

    func disableAutoSync() {
        isAutoSyncEnabled = false
        metrics = nil
        healthSyncSettingsStore.isHealthSyncEnabled = false
    }
}
