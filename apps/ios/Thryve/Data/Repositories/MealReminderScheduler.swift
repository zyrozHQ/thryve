import Foundation
import UserNotifications

/// Story 18-04 — keeps the phone's pending meal reminders matching the
/// next days' diet plan. Protocol so the Diet tab is testable without
/// `UNUserNotificationCenter`.
protocol MealReminderScheduler {
    /// Replaces every meal reminder with these days' (future meals only).
    func resync(_ days: [DietDay]) async
    func removeAll() async
}

/// One-shot `UNCalendarNotificationTrigger`s, identifiers prefixed "diet-"
/// so habit reminders (`habit-`) are untouched. Nothing is scheduled unless
/// notifications are allowed.
final class LocalMealReminderScheduler: MealReminderScheduler {
    /// Habits share iOS's 64-pending limit; meals take at most this many.
    static let limit = 40

    private let center: UNUserNotificationCenter
    private let notificationPermissionRepository: NotificationPermissionRepository

    init(center: UNUserNotificationCenter = .current(), notificationPermissionRepository: NotificationPermissionRepository) {
        self.center = center
        self.notificationPermissionRepository = notificationPermissionRepository
    }

    func resync(_ days: [DietDay]) async {
        await removeAll()
        guard await notificationPermissionRepository.currentStatus() == .allowed else {
            debugLog("[MealReminders] Notifications not allowed — no meal reminders scheduled")
            return
        }
        let reminders = MealReminderSchedule.reminders(for: days, now: Date()).prefix(Self.limit)
        for reminder in reminders {
            let content = UNMutableNotificationContent()
            content.title = reminder.title
            content.body = reminder.body
            content.sound = .default
            let request = UNNotificationRequest(
                identifier: reminder.identifier,
                content: content,
                trigger: UNCalendarNotificationTrigger(dateMatching: reminder.components, repeats: false)
            )
            do {
                try await center.add(request)
            } catch {
                debugLog("[MealReminders] Failed to schedule \(reminder.identifier): \(error)")
            }
        }
        debugLog("[MealReminders] Scheduled \(reminders.count) meal reminder(s) for \(days.count) day(s)")
    }

    func removeAll() async {
        let identifiers = await center.pendingNotificationRequests()
            .map(\.identifier)
            .filter { $0.hasPrefix(MealReminderSchedule.identifierPrefix) }
        center.removePendingNotificationRequests(withIdentifiers: identifiers)
    }
}
