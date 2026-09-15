import Foundation

/// Still a placeholder ahead of Epic 05/06's real Workout tab/Dashboard —
/// the Apple Health metrics fetch (including the previous-day navigation)
/// is a dev/QA testing convenience (not part of the product spec; Epic 08
/// builds the real health stat cards), added ad hoc so live HealthKit
/// values — for today or any prior day — can be eyeballed without a
/// separate debug screen.
///
/// The Daily Habits preview (Story 04-01) IS part of the real product spec
/// (`docs/spec/spec.md#07`) — it lands on this placeholder screen now since
/// this is where the Dashboard's content actually lives today; it'll move
/// with the rest of this screen's content once Epic 06 builds the real one.
@Observable
@MainActor
final class WorkoutViewModel {
    let title = "Workout"

    private let healthMetricsRepository: HealthMetricsRepository
    private let habitRepository: HabitRepository
    private(set) var healthMetrics: HealthMetrics?
    private(set) var isLoadingHealthMetrics = false
    private(set) var selectedDate: Date = Calendar.current.startOfDay(for: Date())
    private(set) var dueHabits: [Habit] = []
    private(set) var isLoadingDueHabits = false

    init(healthMetricsRepository: HealthMetricsRepository, habitRepository: HabitRepository) {
        self.healthMetricsRepository = healthMetricsRepository
        self.habitRepository = habitRepository
    }

    private static let dueDateFormatter: DateFormatter = {
        let formatter = DateFormatter()
        formatter.dateFormat = "yyyy-MM-dd"
        formatter.locale = Locale(identifier: "en_US_POSIX")
        formatter.timeZone = .current
        return formatter
    }()

    var isViewingToday: Bool {
        Calendar.current.isDateInToday(selectedDate)
    }

    func onAppear() async {
        async let health: Void = loadHealthMetrics()
        async let due: Void = loadDueHabits()
        _ = await (health, due)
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

    // MARK: - Criteria 1-2/5 (04-01): today's due habits, computed fresh
    // on every load — never cached from a prior fetch.

    func loadDueHabits() async {
        isLoadingDueHabits = true
        let dateString = Self.dueDateFormatter.string(from: selectedDate)
        dueHabits = (try? await habitRepository.fetchDueHabits(date: dateString)) ?? []
        isLoadingDueHabits = false
    }

    // MARK: - Story 04-02, Criteria 1-2: check off / un-check, optimistic UI

    func toggleHabit(_ habit: Habit) async {
        guard let index = dueHabits.firstIndex(where: { $0.id == habit.id }) else { return }
        let wasDone = habit.isDone ?? false
        let dateString = Self.dueDateFormatter.string(from: selectedDate)

        // Optimistic — flips immediately, reverted below only if the
        // request actually fails.
        dueHabits[index] = habit.withIsDone(!wasDone)
        do {
            if wasDone {
                try await habitRepository.unmarkHabitDone(id: habit.id, date: dateString)
            } else {
                try await habitRepository.markHabitDone(id: habit.id, date: dateString)
            }
        } catch {
            dueHabits[index] = habit
        }
    }

    func goToPreviousDay() async {
        selectedDate = Calendar.current.date(byAdding: .day, value: -1, to: selectedDate) ?? selectedDate
        await onAppear()
    }

    func goToToday() async {
        selectedDate = Calendar.current.startOfDay(for: Date())
        await onAppear()
    }
}
