import Foundation

/// Still a placeholder ahead of Epic 05/06's real Workout tab/Dashboard —
/// the Apple Health metrics fetch (including the previous-day navigation)
/// is a dev/QA testing convenience (not part of the product spec; Epic 08
/// builds the real health stat cards), added ad hoc so live HealthKit
/// values — for today or any prior day — can be eyeballed without a
/// separate debug screen.
@Observable
@MainActor
final class WorkoutViewModel {
    let title = "Workout"

    private let healthMetricsRepository: HealthMetricsRepository
    private(set) var healthMetrics: HealthMetrics?
    private(set) var isLoadingHealthMetrics = false
    private(set) var selectedDate: Date = Calendar.current.startOfDay(for: Date())

    init(healthMetricsRepository: HealthMetricsRepository) {
        self.healthMetricsRepository = healthMetricsRepository
    }

    var isViewingToday: Bool {
        Calendar.current.isDateInToday(selectedDate)
    }

    /// Requesting authorization again here is a harmless no-op if it was
    /// already granted/denied during onboarding's Health Sync step —
    /// HealthKit only ever shows its permission dialog once per type.
    func loadHealthMetrics() async {
        isLoadingHealthMetrics = true
        await healthMetricsRepository.requestAuthorization()
        healthMetrics = await healthMetricsRepository.fetchMetrics(for: selectedDate)
        isLoadingHealthMetrics = false
    }

    func goToPreviousDay() async {
        selectedDate = Calendar.current.date(byAdding: .day, value: -1, to: selectedDate) ?? selectedDate
        await loadHealthMetrics()
    }

    func goToToday() async {
        selectedDate = Calendar.current.startOfDay(for: Date())
        await loadHealthMetrics()
    }
}
