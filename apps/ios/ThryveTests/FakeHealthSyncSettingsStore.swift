@testable import Thryve

/// Story 09-02 — in-memory stand-in for `UserDefaultsHealthSyncSettingsStore`,
/// shared by every test file whose view model reads the persisted sync flag
/// (onboarding's Health Sync step, Settings' Data & Sync toggle, and the
/// Dashboard's HealthKit widgets).
final class FakeHealthSyncSettingsStore: HealthSyncSettingsStore {
    var isHealthSyncEnabled: Bool

    init(isHealthSyncEnabled: Bool = false) {
        self.isHealthSyncEnabled = isHealthSyncEnabled
    }
}
