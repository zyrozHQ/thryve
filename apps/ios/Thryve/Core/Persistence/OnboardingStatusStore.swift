import Foundation

/// Whether the user has ever completed onboarding — a local, single-device
/// flag (Out of Scope: no backend-tracked "user has onboarded" state, this
/// app has no accounts). Protocol so tests can inject a fake instead of
/// touching real `UserDefaults`.
protocol OnboardingStatusStore: AnyObject {
    var hasCompletedOnboarding: Bool { get set }
}

final class UserDefaultsOnboardingStatusStore: OnboardingStatusStore {
    private static let key = "hasCompletedOnboarding"
    private let defaults: UserDefaults

    init(defaults: UserDefaults = .standard) {
        self.defaults = defaults
    }

    var hasCompletedOnboarding: Bool {
        get { defaults.bool(forKey: Self.key) }
        set { defaults.set(newValue, forKey: Self.key) }
    }
}
