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
        let viewModel = HealthSyncViewModel(healthMetricsRepository: repository, healthSyncSettingsStore: FakeHealthSyncSettingsStore())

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
        let viewModel = HealthSyncViewModel(healthMetricsRepository: repository, healthSyncSettingsStore: FakeHealthSyncSettingsStore())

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
        let viewModel = HealthSyncViewModel(healthMetricsRepository: repository, healthSyncSettingsStore: FakeHealthSyncSettingsStore())
        await viewModel.enableAutoSync()

        viewModel.disableAutoSync()

        XCTAssertFalse(viewModel.isAutoSyncEnabled)
        XCTAssertNil(viewModel.metrics)
    }

    // MARK: - Story 09-02 — persisted sync state, shared with Settings

    private static let liveMetrics = HealthMetrics(restingHeartRateBPM: 58, stepCount: 4200, activeEnergyBurnedKcal: 310, activeMinutes: 20)
    private static let emptyMetrics = HealthMetrics(restingHeartRateBPM: nil, stepCount: nil, activeEnergyBurnedKcal: nil, activeMinutes: nil)

    // Criterion 1: the toggle reflects the current (persisted) state as
    // soon as the screen appears — not a hardcoded "off".
    @MainActor
    func testInitialStateReflectsThePersistedSyncFlag() {
        let repository = FakeHealthMetricsRepository(metricsToReturn: Self.liveMetrics)

        let enabled = HealthSyncViewModel(healthMetricsRepository: repository, healthSyncSettingsStore: FakeHealthSyncSettingsStore(isHealthSyncEnabled: true))
        let disabled = HealthSyncViewModel(healthMetricsRepository: repository, healthSyncSettingsStore: FakeHealthSyncSettingsStore(isHealthSyncEnabled: false))

        XCTAssertTrue(enabled.isAutoSyncEnabled)
        XCTAssertFalse(disabled.isAutoSyncEnabled)
    }

    @MainActor
    func testEnablingWithDataPersistsTheFlagOn() async {
        let store = FakeHealthSyncSettingsStore(isHealthSyncEnabled: false)
        let viewModel = HealthSyncViewModel(healthMetricsRepository: FakeHealthMetricsRepository(metricsToReturn: Self.liveMetrics), healthSyncSettingsStore: store)

        await viewModel.enableAutoSync()

        XCTAssertTrue(store.isHealthSyncEnabled)
    }

    // Denied/unavailable permission must never leave a persisted "on" that
    // the Dashboard would then act on.
    @MainActor
    func testEnablingWithDeniedPermissionPersistsTheFlagOff() async {
        let store = FakeHealthSyncSettingsStore(isHealthSyncEnabled: false)
        let viewModel = HealthSyncViewModel(healthMetricsRepository: FakeHealthMetricsRepository(metricsToReturn: Self.emptyMetrics), healthSyncSettingsStore: store)

        await viewModel.enableAutoSync()

        XCTAssertFalse(store.isHealthSyncEnabled)
    }

    @MainActor
    func testDisablingPersistsTheFlagOff() {
        let store = FakeHealthSyncSettingsStore(isHealthSyncEnabled: true)
        let viewModel = HealthSyncViewModel(healthMetricsRepository: FakeHealthMetricsRepository(metricsToReturn: Self.liveMetrics), healthSyncSettingsStore: store)

        viewModel.disableAutoSync()

        XCTAssertFalse(store.isHealthSyncEnabled)
    }

    // Story 09-02's Testing Task / Criterion 2: toggling during onboarding
    // and toggling from Settings converge on the same underlying state —
    // each screen gets its own view model instance, backed by one store.
    @MainActor
    func testOnboardingAndSettingsTogglesConvergeOnTheSameState() async {
        let store = FakeHealthSyncSettingsStore(isHealthSyncEnabled: false)
        let repository = FakeHealthMetricsRepository(metricsToReturn: Self.liveMetrics)

        let onboarding = HealthSyncViewModel(healthMetricsRepository: repository, healthSyncSettingsStore: store)
        await onboarding.enableAutoSync()

        let settings = HealthSyncViewModel(healthMetricsRepository: repository, healthSyncSettingsStore: store)
        XCTAssertTrue(settings.isAutoSyncEnabled)

        settings.disableAutoSync()

        let onboardingAgain = HealthSyncViewModel(healthMetricsRepository: repository, healthSyncSettingsStore: store)
        XCTAssertFalse(onboardingAgain.isAutoSyncEnabled)
    }
}
