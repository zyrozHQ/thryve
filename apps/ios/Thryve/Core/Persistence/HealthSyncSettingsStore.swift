import Foundation

/// Story 09-02 — whether Apple Health sync is turned on: the one piece of
/// state behind onboarding's Health Sync toggle (Story 01-03), Settings'
/// Data & Sync toggle, and whether the Dashboard reads HealthKit at all
/// (Story 08-01). A local, single-device flag like `OnboardingStatusStore`
/// — HealthKit data itself never leaves the device, so there's nothing for
/// the backend to hold here. Protocol so tests can inject a fake instead of
/// touching real `UserDefaults`.
///
/// Defaults to `false` when never set: HealthKit gives apps no way to read
/// back whether read access was granted, so an app that has never seen the
/// user turn sync on can't honestly claim it's on.
protocol HealthSyncSettingsStore: AnyObject {
    var isHealthSyncEnabled: Bool { get set }
}

final class UserDefaultsHealthSyncSettingsStore: HealthSyncSettingsStore {
    private static let key = "isHealthSyncEnabled"
    private let defaults: UserDefaults

    init(defaults: UserDefaults = .standard) {
        self.defaults = defaults
    }

    var isHealthSyncEnabled: Bool {
        get { defaults.bool(forKey: Self.key) }
        set { defaults.set(newValue, forKey: Self.key) }
    }
}
