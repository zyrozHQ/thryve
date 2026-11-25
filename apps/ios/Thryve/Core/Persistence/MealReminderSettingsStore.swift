import Foundation

/// Story 18-04 — the Diet tab's meal-reminder toggle (default on).
protocol MealReminderSettingsStore: AnyObject {
    var areMealRemindersEnabled: Bool { get set }
}

final class UserDefaultsMealReminderSettingsStore: MealReminderSettingsStore {
    private static let key = "areMealRemindersEnabled"
    private let defaults: UserDefaults

    init(defaults: UserDefaults = .standard) {
        self.defaults = defaults
    }

    var areMealRemindersEnabled: Bool {
        get { defaults.object(forKey: Self.key) as? Bool ?? true }
        set { defaults.set(newValue, forKey: Self.key) }
    }
}
