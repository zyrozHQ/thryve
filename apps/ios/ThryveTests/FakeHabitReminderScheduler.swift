@testable import Thryve

/// Story 10-01 — records what would have been scheduled, shared by every
/// test whose view model keeps local habit reminders in sync.
final class FakeHabitReminderScheduler: HabitReminderScheduler {
    private(set) var scheduledHabits: [Habit] = []
    private(set) var removedHabitIds: [String] = []
    private(set) var resyncedHabitLists: [[Habit]] = []

    func schedule(for habit: Habit) async {
        scheduledHabits.append(habit)
    }

    func removeReminders(forHabitId id: String) async {
        removedHabitIds.append(id)
    }

    func resync(_ habits: [Habit]) async {
        resyncedHabitLists.append(habits)
    }
}

/// Story 10-01 — a controllable notification permission, shared by tests
/// outside `NotificationsViewModelTests` (which keeps its own).
final class StubNotificationPermissionRepository: NotificationPermissionRepository {
    var status: NotificationPermissionStatus
    var statusAfterRequest: NotificationPermissionStatus
    private(set) var requestCount = 0

    init(status: NotificationPermissionStatus = .allowed, statusAfterRequest: NotificationPermissionStatus = .allowed) {
        self.status = status
        self.statusAfterRequest = statusAfterRequest
    }

    func currentStatus() async -> NotificationPermissionStatus {
        status
    }

    func requestPermission() async -> NotificationPermissionStatus {
        requestCount += 1
        status = statusAfterRequest
        return status
    }
}
