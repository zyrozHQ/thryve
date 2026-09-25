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
    private let workoutSessionRepository: WorkoutSessionRepository
    private(set) var healthMetrics: HealthMetrics?
    private(set) var isLoadingHealthMetrics = false
    private(set) var selectedDate: Date = Calendar.current.startOfDay(for: Date())
    private(set) var dueHabits: [Habit] = []
    private(set) var isLoadingDueHabits = false
    /// Habit ids with a mark/unmark request currently in flight — drives
    /// `WorkoutView`'s per-row loading state so a tap while one is already
    /// pending is a no-op rather than firing a second, racing request
    /// (the kind of thing a user double-tapping or monkey-testing would
    /// otherwise trigger).
    private(set) var togglingHabitIds: Set<String> = []
    /// Story 06-01: today's real Planner-derived scheduled workout for the
    /// Dashboard's Current Workout CTA card. `nil` only on a fetch failure
    /// — not the same as a rest day, which is `isRestDay == true`.
    private(set) var todayWorkoutSession: TodayWorkoutSession?

    init(healthMetricsRepository: HealthMetricsRepository, habitRepository: HabitRepository, workoutSessionRepository: WorkoutSessionRepository) {
        self.healthMetricsRepository = healthMetricsRepository
        self.habitRepository = habitRepository
        self.workoutSessionRepository = workoutSessionRepository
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
        async let workout: Void = loadTodayWorkoutSession()
        _ = await (health, due, workout)
    }

    // MARK: - Story 06-01: Current Workout CTA card

    func loadTodayWorkoutSession() async {
        todayWorkoutSession = try? await workoutSessionRepository.fetchToday()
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
        // Ignore a tap while this exact habit already has a request in
        // flight — a double-tap or monkey-testing shouldn't fire a second,
        // racing mark/unmark call. Other habits' rows stay fully
        // independent, so this never blocks toggling a different one.
        guard !togglingHabitIds.contains(habit.id) else { return }
        guard dueHabits.firstIndex(where: { $0.id == habit.id }) != nil else { return }
        togglingHabitIds.insert(habit.id)
        defer { togglingHabitIds.remove(habit.id) }

        guard let index = dueHabits.firstIndex(where: { $0.id == habit.id }) else { return }
        let wasDone = habit.isDone ?? false
        let dateString = Self.dueDateFormatter.string(from: selectedDate)

        // Optimistic — flips the ring and nudges the streak by ±1
        // immediately, so the tap feels instant rather than waiting on a
        // round trip. This is a best-effort guess, not the source of
        // truth: it's exactly right for a Daily habit, and close enough
        // for a Specific Days habit until the follow-up refresh below
        // replaces it with the server's real minimum-of-per-day-streaks
        // value a moment later.
        dueHabits[index] = habit.withIsDone(!wasDone).withStreak(habit.streak + (wasDone ? -1 : 1))
        do {
            if wasDone {
                try await habitRepository.unmarkHabitDone(id: habit.id, date: dateString)
            } else {
                try await habitRepository.markHabitDone(id: habit.id, date: dateString)
            }
            // Refresh from the server so the real streak (and any other
            // habit's state) is correct within one round trip, instead of
            // only updating on the next time this tab is opened.
            await loadDueHabits()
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
