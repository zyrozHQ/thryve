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
    private let healthSyncSettingsStore: HealthSyncSettingsStore
    private(set) var healthMetrics: HealthMetrics?
    /// Story 09-02 — the persisted sync flag as of the last
    /// `loadHealthMetrics()`, so the view can say "sync is off" instead of
    /// showing zeros that look like a real day with no activity.
    private(set) var isHealthSyncEnabled = false
    /// Story 08-01 — 7 consecutive days ending on `selectedDate`, oldest
    /// first, backing the Dashboard's sparklines. Empty (not nil) before the
    /// first load and on a fetch failure — `sparkline(for:)` already treats
    /// "nothing to show" the same as "every day was nil" (Criterion 3).
    private(set) var healthHistory: [HealthMetrics] = []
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
    /// Story 08-02 — keyed by "YYYY-MM-DD", one entry per day of the
    /// current calendar week (`WorkoutView.currentWeekDates`, computed the
    /// same way independently here since the backend call needs the exact
    /// same dates the strip renders). Empty (not nil) before the first load
    /// and on a fetch failure — `daySummary(for:)` already treats a missing
    /// entry as "nothing known yet," never a crash.
    private(set) var weekSummaryByDate: [String: WorkoutDaySummary] = [:]
    /// Story 08-03 — the day picked on the week strip. Only the Current
    /// Workout card follows it; the Apple Health cards and Daily Habits keep
    /// using `selectedDate` (today), per user decision.
    private(set) var selectedWorkoutDate: Date = Calendar.current.startOfDay(for: Date())
    /// Story 06-01: the Planner-derived workout behind the Dashboard's
    /// Current Workout card — for `selectedWorkoutDate` (today unless
    /// another day was tapped on the week strip, Story 08-03). `nil` only on a fetch
    /// failure — not the same as a rest day, which is `isRestDay == true`.
    private(set) var dayWorkoutSession: TodayWorkoutSession?

    init(healthMetricsRepository: HealthMetricsRepository, habitRepository: HabitRepository, workoutSessionRepository: WorkoutSessionRepository, healthSyncSettingsStore: HealthSyncSettingsStore) {
        self.healthMetricsRepository = healthMetricsRepository
        self.habitRepository = habitRepository
        self.workoutSessionRepository = workoutSessionRepository
        self.healthSyncSettingsStore = healthSyncSettingsStore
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
        async let workout: Void = loadDayWorkoutSession()
        async let week: Void = loadWeekSummary()
        _ = await (health, due, workout, week)
        await tickStepHabits()
    }

    // MARK: - Story 19-06: step habits tick themselves from Apple Health

    /// Today only, with Apple Health sync on: marks linked habits done once
    /// today's steps reach their target. Never unticks.
    func tickStepHabits() async {
        guard isViewingToday, isHealthSyncEnabled else { return }
        let toTick = StepHabits.habitsToTick(dueHabits, steps: healthMetrics?.stepCount)
        guard !toTick.isEmpty else { return }
        let dateString = Self.dueDateFormatter.string(from: selectedDate)
        for habit in toTick {
            try? await habitRepository.markHabitDone(id: habit.id, date: dateString)
        }
        await loadDueHabits()
    }

    /// "7,420 / 10,000 steps" for a step-linked habit.
    func stepsProgress(for habit: Habit) -> String? {
        guard isViewingToday, isHealthSyncEnabled else { return nil }
        return StepHabits.progress(habit, steps: healthMetrics?.stepCount)
    }

    // MARK: - Story 08-02: Weekly Calendar Strip status

    func loadWeekSummary() async {
        let calendar = Calendar.current
        guard let weekInterval = calendar.dateInterval(of: .weekOfYear, for: Date()) else { return }
        let weekDates = (0 ..< 7).compactMap { calendar.date(byAdding: .day, value: $0, to: weekInterval.start) }
        guard let first = weekDates.first, let last = weekDates.last else { return }

        let summaries = (try? await workoutSessionRepository.fetchWeekSummary(
            from: Self.dueDateFormatter.string(from: first),
            to: Self.dueDateFormatter.string(from: last)
        )) ?? []
        weekSummaryByDate = Dictionary(uniqueKeysWithValues: summaries.map { ($0.date, $0) })
    }

    func daySummary(for date: Date) -> WorkoutDaySummary? {
        weekSummaryByDate[Self.dueDateFormatter.string(from: date)]
    }

    // MARK: - Story 06-01: Current Workout CTA card

    var isWorkoutDayToday: Bool {
        Calendar.current.isDateInToday(selectedWorkoutDate)
    }

    func loadDayWorkoutSession() async {
        if isWorkoutDayToday {
            dayWorkoutSession = try? await workoutSessionRepository.fetchToday()
        } else {
            dayWorkoutSession = try? await workoutSessionRepository.fetchDay(date: Self.dueDateFormatter.string(from: selectedWorkoutDate))
        }
    }

    // MARK: - Story 08-03: tap a day on the week strip

    /// Selects a day on the week strip: only the Current Workout card
    /// switches to it (user decision — the Apple Health cards and Daily
    /// Habits stay on today). The card's workout list opens read-only for
    /// any day other than today.
    func selectDay(_ date: Date) async {
        selectedWorkoutDate = Calendar.current.startOfDay(for: date)
        await loadDayWorkoutSession()
    }

    func isSelected(_ date: Date) -> Bool {
        Calendar.current.isDate(date, inSameDayAs: selectedWorkoutDate)
    }

    /// Requesting authorization again here is a harmless no-op if it was
    /// already granted/denied during onboarding's Health Sync step —
    /// HealthKit only ever shows its permission dialog once per type.
    ///
    /// Story 09-02, Criterion 3 — with sync turned off (onboarding or
    /// Settings), HealthKit isn't touched at all: no authorization request,
    /// no fetch, and any previously-loaded values are cleared so the
    /// widgets fall back to their existing safe no-data state.
    func loadHealthMetrics() async {
        isHealthSyncEnabled = healthSyncSettingsStore.isHealthSyncEnabled
        guard isHealthSyncEnabled else {
            healthMetrics = nil
            healthHistory = []
            return
        }
        isLoadingHealthMetrics = true
        await healthMetricsRepository.requestAuthorization()
        async let metrics = healthMetricsRepository.fetchMetrics(for: selectedDate)
        async let history = healthMetricsRepository.fetchHistory(days: 7, endingOn: selectedDate)
        (healthMetrics, healthHistory) = await (metrics, history)
        isLoadingHealthMetrics = false
    }

    // MARK: - Story 08-01: goal-relative sparkline fractions — `nil` (no
    // data, Health Sync never enabled/denied) reads as 0, the same value a
    // real 0-progress day would show (Criterion 3), never a crash or a
    // division by a missing value. (The progress rings that also used this
    // were removed from the Dashboard — post-MVP, 2026-09-29.)

    private static func fraction(_ value: Double?, goal: Double) -> Double {
        guard let value, goal > 0 else { return 0 }
        return min(value / goal, 1)
    }

    /// One bar height per day in `healthHistory` (oldest first), goal-
    /// relative and clamped to 0...1.
    func sparkline(_ metric: KeyPath<HealthMetrics, Double?>, goal: Double) -> [Double] {
        healthHistory.map { Self.fraction($0[keyPath: metric], goal: goal) }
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
