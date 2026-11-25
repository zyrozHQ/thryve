import Foundation
import UserNotifications

/// Story 19-03 — the goal is set from the admin app or the coach skill; the
/// phone only reads it.
protocol GoalRepository {
    func fetchGoal() async throws -> WeightGoal?
}

struct APIGoalRepository: GoalRepository {
    let apiClient: APIClient

    func fetchGoal() async throws -> WeightGoal? {
        let response: APIResponse<WeightGoal?> = try await apiClient.send(.goal)
        return response.data
    }
}

/// Story 19-03 — the weekly "weigh in" reminder on the goal's weigh-in day.
protocol WeighInReminderScheduler {
    func schedule(weekday: DayOfWeek) async
    func remove() async
}

protocol WeighInReminderSettingsStore: AnyObject {
    var areWeighInRemindersEnabled: Bool { get set }
}

final class UserDefaultsWeighInReminderSettingsStore: WeighInReminderSettingsStore {
    private static let key = "areWeighInRemindersEnabled"
    private let defaults: UserDefaults

    init(defaults: UserDefaults = .standard) { self.defaults = defaults }

    var areWeighInRemindersEnabled: Bool {
        get { defaults.object(forKey: Self.key) as? Bool ?? true }
        set { defaults.set(newValue, forKey: Self.key) }
    }
}

/// One repeating notification at 06:30 on the weigh-in weekday.
final class LocalWeighInReminderScheduler: WeighInReminderScheduler {
    static let identifier = "weighin-weekly"
    private let center: UNUserNotificationCenter
    private let notificationPermissionRepository: NotificationPermissionRepository

    init(center: UNUserNotificationCenter = .current(), notificationPermissionRepository: NotificationPermissionRepository) {
        self.center = center
        self.notificationPermissionRepository = notificationPermissionRepository
    }

    func schedule(weekday: DayOfWeek) async {
        await remove()
        guard await notificationPermissionRepository.currentStatus() == .allowed else { return }
        let content = UNMutableNotificationContent()
        content.title = "Weigh in"
        content.body = "Before food or water, after the toilet, on the same scale."
        content.sound = .default
        var components = DateComponents()
        components.hour = 6
        components.minute = 30
        components.weekday = weekday.calendarWeekday
        let request = UNNotificationRequest(identifier: Self.identifier, content: content, trigger: UNCalendarNotificationTrigger(dateMatching: components, repeats: true))
        do {
            try await center.add(request)
        } catch {
            debugLog("[WeighIn] Failed to schedule: \(error)")
        }
    }

    func remove() async {
        center.removePendingNotificationRequests(withIdentifiers: [Self.identifier])
    }
}

/// Story 19-03 — what the weight card and the Weight Log need for the goal.
struct GoalServices {
    let goalRepository: GoalRepository
    let weighInReminders: WeighInReminderScheduler
    let weighInSettings: WeighInReminderSettingsStore

    /// Schedules the weigh-in reminder when there's a goal and it's on; removes it otherwise.
    func syncReminder(for goal: WeightGoal?) async {
        if let goal, weighInSettings.areWeighInRemindersEnabled {
            await weighInReminders.schedule(weekday: goal.weighInDay)
        } else {
            await weighInReminders.remove()
        }
    }
}
