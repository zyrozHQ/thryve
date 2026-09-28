import XCTest
@testable import Thryve

/// Story 09-03 — the Notifications screen reached from Settings' Account
/// section: shows the system notification-permission status, and offers the
/// one action that makes sense for it (ask, when iOS hasn't asked yet; open
/// iOS Settings, when denied — apps can't re-prompt after a denial).
final class NotificationsViewModelTests: XCTestCase {
    private final class FakeNotificationPermissionRepository: NotificationPermissionRepository {
        var status: NotificationPermissionStatus
        var statusAfterRequest: NotificationPermissionStatus
        private(set) var requestCount = 0

        init(status: NotificationPermissionStatus, statusAfterRequest: NotificationPermissionStatus = .allowed) {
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

    @MainActor
    func testStatusIsUnknownBeforeTheFirstRefresh() {
        let viewModel = NotificationsViewModel(notificationPermissionRepository: FakeNotificationPermissionRepository(status: .allowed))

        XCTAssertNil(viewModel.status)
        XCTAssertNil(viewModel.primaryAction)
    }

    // Criterion 2: system notification-permission status, for each state.
    @MainActor
    func testRefreshReflectsTheSystemPermissionStatus() async {
        for status in [NotificationPermissionStatus.notDetermined, .denied, .allowed] {
            let viewModel = NotificationsViewModel(notificationPermissionRepository: FakeNotificationPermissionRepository(status: status))

            await viewModel.refresh()

            XCTAssertEqual(viewModel.status, status)
        }
    }

    @MainActor
    func testPrimaryActionMatchesTheStatus() async {
        let expected: [(NotificationPermissionStatus, NotificationsViewModel.PrimaryAction?)] = [
            (.notDetermined, .requestPermission),
            (.denied, .openSystemSettings),
            (.allowed, nil),
        ]
        for (status, action) in expected {
            let viewModel = NotificationsViewModel(notificationPermissionRepository: FakeNotificationPermissionRepository(status: status))

            await viewModel.refresh()

            XCTAssertEqual(viewModel.primaryAction, action, "status \(status)")
        }
    }

    @MainActor
    func testRequestingPermissionUpdatesTheStatusToTheSystemsAnswer() async {
        let repository = FakeNotificationPermissionRepository(status: .notDetermined, statusAfterRequest: .denied)
        let viewModel = NotificationsViewModel(notificationPermissionRepository: repository)
        await viewModel.refresh()

        await viewModel.requestPermission()

        XCTAssertEqual(repository.requestCount, 1)
        XCTAssertEqual(viewModel.status, .denied)
        XCTAssertEqual(viewModel.primaryAction, .openSystemSettings)
        XCTAssertFalse(viewModel.isRequesting)
    }

    // iOS only ever shows its prompt once — asking again after an answer is
    // pointless, so the view model doesn't.
    @MainActor
    func testRequestingPermissionIsANoOpOnceIOSHasAnswered() async {
        let repository = FakeNotificationPermissionRepository(status: .denied)
        let viewModel = NotificationsViewModel(notificationPermissionRepository: repository)
        await viewModel.refresh()

        await viewModel.requestPermission()

        XCTAssertEqual(repository.requestCount, 0)
        XCTAssertEqual(viewModel.status, .denied)
    }

    // Returning from iOS Settings after changing the permission there must
    // show the new state, not the stale one.
    @MainActor
    func testRefreshPicksUpAChangeMadeInSystemSettings() async {
        let repository = FakeNotificationPermissionRepository(status: .denied)
        let viewModel = NotificationsViewModel(notificationPermissionRepository: repository)
        await viewModel.refresh()

        repository.status = .allowed
        await viewModel.refresh()

        XCTAssertEqual(viewModel.status, .allowed)
        XCTAssertNil(viewModel.primaryAction)
    }
}
