import Foundation
import UserNotifications

/// Story 09-03 — the system notification permission, collapsed to the three
/// states this app acts on differently.
enum NotificationPermissionStatus: Equatable {
    /// iOS hasn't asked yet — the app can still show the system prompt.
    case notDetermined
    /// The user said no — only iOS Settings can change it now.
    case denied
    /// Notifications can be delivered (including iOS's provisional and
    /// ephemeral grants).
    case allowed
}

/// Protocol so view models can be tested without the real
/// `UNUserNotificationCenter`. Also what Story 10-01's local habit reminders
/// will check before scheduling anything.
protocol NotificationPermissionRepository {
    func currentStatus() async -> NotificationPermissionStatus
    /// Shows the system prompt if iOS hasn't asked yet; returns the
    /// resulting status either way.
    func requestPermission() async -> NotificationPermissionStatus
}

final class UserNotificationsPermissionRepository: NotificationPermissionRepository {
    private let center: UNUserNotificationCenter

    init(center: UNUserNotificationCenter = .current()) {
        self.center = center
    }

    func currentStatus() async -> NotificationPermissionStatus {
        let settings = await center.notificationSettings()
        return Self.map(settings.authorizationStatus)
    }

    func requestPermission() async -> NotificationPermissionStatus {
        // A thrown error means iOS couldn't show the prompt at all — report
        // whatever the real status is rather than guessing.
        _ = try? await center.requestAuthorization(options: [.alert, .sound, .badge])
        return await currentStatus()
    }

    private static func map(_ status: UNAuthorizationStatus) -> NotificationPermissionStatus {
        switch status {
        case .notDetermined: .notDetermined
        case .denied: .denied
        case .authorized, .provisional, .ephemeral: .allowed
        @unknown default: .denied
        }
    }
}
