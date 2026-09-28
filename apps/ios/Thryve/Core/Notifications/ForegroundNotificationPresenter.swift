import UserNotifications

/// Story 10-01 — by default iOS drops a local notification that fires while
/// the app is open. A habit reminder is just as useful then, so show it as a
/// normal banner with sound.
final class ForegroundNotificationPresenter: NSObject, UNUserNotificationCenterDelegate {
    func userNotificationCenter(
        _ center: UNUserNotificationCenter,
        willPresent notification: UNNotification
    ) async -> UNNotificationPresentationOptions {
        [.banner, .list, .sound]
    }
}
