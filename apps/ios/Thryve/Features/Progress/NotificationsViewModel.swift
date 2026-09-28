import Foundation

/// Story 09-03 — the Notifications screen reached from Settings' Account
/// section. Shows the system notification-permission status and the one
/// action that fits it. Per-habit reminders stay on each habit's own Edit
/// Existing form (Epic 03) — this screen doesn't duplicate them.
@Observable
@MainActor
final class NotificationsViewModel {
    enum PrimaryAction: Equatable {
        /// iOS hasn't asked yet — show the system prompt.
        case requestPermission
        /// Denied — iOS never re-prompts, so the only fix is iOS Settings.
        case openSystemSettings
    }

    private let notificationPermissionRepository: NotificationPermissionRepository

    /// `nil` until the first `refresh()` — unknown, not "off".
    private(set) var status: NotificationPermissionStatus?
    private(set) var isRequesting = false

    init(notificationPermissionRepository: NotificationPermissionRepository) {
        self.notificationPermissionRepository = notificationPermissionRepository
    }

    var primaryAction: PrimaryAction? {
        switch status {
        case .notDetermined: .requestPermission
        case .denied: .openSystemSettings
        case .allowed, nil: nil
        }
    }

    /// Called on appear and whenever the app becomes active again, so a
    /// change made in iOS Settings shows up on return.
    func refresh() async {
        status = await notificationPermissionRepository.currentStatus()
    }

    func requestPermission() async {
        guard status == .notDetermined, !isRequesting else { return }
        isRequesting = true
        status = await notificationPermissionRepository.requestPermission()
        isRequesting = false
    }
}
