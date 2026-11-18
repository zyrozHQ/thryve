import Foundation
import UserNotifications

/// Story 10-01 — keeps the phone's pending local reminders matching the
/// habits. Protocol so view models can be tested without the real
/// `UNUserNotificationCenter`.
protocol HabitReminderScheduler {
    /// Replaces this habit's reminders with what it currently needs —
    /// which is none if its reminders are off.
    func schedule(for habit: Habit) async
    func removeReminders(forHabitId id: String) async
    /// Replaces every habit reminder on the phone with these habits'.
    func resync(_ habits: [Habit]) async
}

/// Repeating `UNCalendarNotificationTrigger`s, one per `HabitReminder`
/// (simple repeating reminders — they still fire on a day the habit is
/// already done; an accepted trade-off, see Story 10-01). Nothing is
/// scheduled unless notifications are allowed.
final class LocalHabitReminderScheduler: HabitReminderScheduler {
    /// iOS keeps at most 64 pending notifications per app; anything past
    /// that is silently dropped, so stop there and say so.
    static let pendingLimit = 64

    private let center: UNUserNotificationCenter
    private let notificationPermissionRepository: NotificationPermissionRepository

    init(center: UNUserNotificationCenter = .current(), notificationPermissionRepository: NotificationPermissionRepository) {
        self.center = center
        self.notificationPermissionRepository = notificationPermissionRepository
    }

    func schedule(for habit: Habit) async {
        await removeReminders(forHabitId: habit.id)
        guard await notificationPermissionRepository.currentStatus() == .allowed else { return }
        for reminder in HabitReminderSchedule.reminders(for: habit) {
            await add(reminder)
        }
    }

    func removeReminders(forHabitId id: String) async {
        let identifiers = await center.pendingNotificationRequests()
            .map(\.identifier)
            .filter { HabitReminderSchedule.identifier($0, belongsToHabitId: id) }
        center.removePendingNotificationRequests(withIdentifiers: identifiers)
    }

    func resync(_ habits: [Habit]) async {
        let existing = await center.pendingNotificationRequests()
            .map(\.identifier)
            .filter { $0.hasPrefix(HabitReminderSchedule.identifierPrefix) }
        center.removePendingNotificationRequests(withIdentifiers: existing)

        guard await notificationPermissionRepository.currentStatus() == .allowed else {
            debugLog("[HabitReminders] Notifications not allowed — no reminders scheduled")
            return
        }
        let reminders = habits.flatMap { HabitReminderSchedule.reminders(for: $0) }
        if reminders.count > Self.pendingLimit {
            debugLog("[HabitReminders] \(reminders.count) reminders exceed iOS's limit of \(Self.pendingLimit) — scheduling the first \(Self.pendingLimit)")
        }
        for reminder in reminders.prefix(Self.pendingLimit) {
            await add(reminder)
        }
        debugLog("[HabitReminders] Resynced \(min(reminders.count, Self.pendingLimit)) reminder(s) for \(habits.count) habit(s)")
    }

    private func add(_ reminder: HabitReminder) async {
        let content = UNMutableNotificationContent()
        content.title = reminder.title
        content.body = reminder.body
        content.sound = .default

        var components = reminder.onDate ?? DateComponents()
        components.hour = reminder.hour
        components.minute = reminder.minute
        components.weekday = reminder.weekday

        // Story 17-03 — a one-time habit's reminder fires once on its date.
        let request = UNNotificationRequest(
            identifier: reminder.identifier,
            content: content,
            trigger: UNCalendarNotificationTrigger(dateMatching: components, repeats: reminder.onDate == nil)
        )
        do {
            try await center.add(request)
            debugLog("[HabitReminders] Scheduled \(reminder.identifier) at \(String(format: "%02d:%02d", reminder.hour, reminder.minute))\(reminder.weekday.map { " weekday \($0)" } ?? " daily")")
        } catch {
            debugLog("[HabitReminders] Failed to schedule \(reminder.identifier): \(error)")
        }
    }
}

/// Story 10-01, Criterion 4 — on launch, rebuild the phone's reminders from
/// the server's habit list so they can't drift from it. A fetch failure
/// (offline, backend down) leaves the existing reminders alone rather than
/// wiping them.
final class HabitReminderSync {
    private let habitRepository: HabitRepository
    private let reminderScheduler: HabitReminderScheduler

    init(habitRepository: HabitRepository, reminderScheduler: HabitReminderScheduler) {
        self.habitRepository = habitRepository
        self.reminderScheduler = reminderScheduler
    }

    func resync() async {
        guard let habits = try? await habitRepository.fetchHabits() else {
            debugLog("[HabitReminders] Couldn't fetch habits — keeping existing reminders")
            return
        }
        await reminderScheduler.resync(habits)
    }
}
