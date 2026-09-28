import XCTest
@testable import Thryve

/// Story 01-03's Testing Task: the permission-granted and permission-denied
/// paths must behave identically from the caller's perspective (Criterion 4
/// — HealthKit itself never reports read-permission grant/denial, so this
/// view model can't distinguish "denied" from "no data yet"; both just
/// silently leave Auto-Sync off, never throwing/blocking).
final class HealthSyncViewModelTests: XCTestCase {
    private final class FakeHealthMetricsRepository: HealthMetricsRepository {
        var metricsToReturn: HealthMetrics
        private(set) var authorizationRequested = false

        init(metricsToReturn: HealthMetrics) {
            self.metricsToReturn = metricsToReturn
        }

        func requestAuthorization() async {
            authorizationRequested = true
        }

        func fetchMetrics(for date: Date) async -> HealthMetrics {
            metricsToReturn
        }

        func fetchHistory(days: Int, endingOn date: Date) async -> [HealthMetrics] {
            fatalError("not used")
        }
    }

    @MainActor
    func testEnablingAutoSyncWithDataShowsLiveMetrics() async {
        let repository = FakeHealthMetricsRepository(
            metricsToReturn: HealthMetrics(restingHeartRateBPM: 58, stepCount: 4200, activeEnergyBurnedKcal: 310, activeMinutes: 20)
        )
        let viewModel = HealthSyncViewModel(healthMetricsRepository: repository)

        await viewModel.enableAutoSync()

        XCTAssertTrue(repository.authorizationRequested)
        XCTAssertTrue(viewModel.isAutoSyncEnabled)
        XCTAssertFalse(viewModel.isSyncing)
        XCTAssertEqual(viewModel.metrics?.restingHeartRateBPM, 58)
        XCTAssertEqual(viewModel.metrics?.stepCount, 4200)
        XCTAssertEqual(viewModel.metrics?.activeEnergyBurnedKcal, 310)
    }

    @MainActor
    func testEnablingAutoSyncWithDeniedOrUnavailablePermissionRevertsSilently() async {
        let repository = FakeHealthMetricsRepository(
            metricsToReturn: HealthMetrics(restingHeartRateBPM: nil, stepCount: nil, activeEnergyBurnedKcal: nil, activeMinutes: nil)
        )
        let viewModel = HealthSyncViewModel(healthMetricsRepository: repository)

        await viewModel.enableAutoSync()

        // No error surfaced anywhere — the toggle just silently stays off.
        XCTAssertTrue(repository.authorizationRequested)
        XCTAssertFalse(viewModel.isAutoSyncEnabled)
        XCTAssertFalse(viewModel.isSyncing)
        XCTAssertNil(viewModel.metrics)
    }

    @MainActor
    func testDisablingAutoSyncClearsMetrics() async {
        let repository = FakeHealthMetricsRepository(
            metricsToReturn: HealthMetrics(restingHeartRateBPM: 60, stepCount: 1000, activeEnergyBurnedKcal: 100, activeMinutes: 15)
        )
        let viewModel = HealthSyncViewModel(healthMetricsRepository: repository)
        await viewModel.enableAutoSync()

        viewModel.disableAutoSync()

        XCTAssertFalse(viewModel.isAutoSyncEnabled)
        XCTAssertNil(viewModel.metrics)
    }
}
