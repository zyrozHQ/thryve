import SwiftUI

/// The Dashboard — the Workout tab's home view, ported from
/// `docs/ui/dashboard.html`. Sections, top to bottom: Apple Health stat
/// cards with 7-day sparklines (Story 08-01, live HealthKit, gated by the
/// Settings sync toggle — Story 09-02), greeting, weekly calendar strip
/// (Story 08-02), Current Workout card (Story 06-01, static hero image),
/// Daily Habits preview (Stories 04-01/04-02).
///
/// Story 08-01's progress rings + KCAL/MINUTES tiles (the "progress bento"
/// below the calendar) were removed on 2026-09-29 by user decision, pending
/// a better design; `WorkoutViewModel` keeps the goal/fraction math for
/// when they return.
struct WorkoutView: View {
    @State private var viewModel: WorkoutViewModel
    let onNavigateToHabits: () -> Void
    private let workoutSessionRepository: WorkoutSessionRepository
    private let exerciseRepository: ExerciseRepository
    private let cameraPermissionRepository: CameraPermissionRepository
    private let weightLogRepository: WeightLogRepository
    private let goalServices: GoalServices?
    /// Story 17-02 — one-time plans by date.
    private let datedPlanRepository: DatedPlanRepository
    /// Story 11-02 — the Weight card's own state.
    @State private var weightTrendViewModel: WeightTrendViewModel

    /// Value-based push — `TodayExerciseListView` declares its own further
    /// `navigationDestination(item:)` calls one level deeper (Exercise
    /// Video Demo, Completion Summary), and SwiftUI requires one consistent
    /// navigation mechanism (classic `NavigationLink(destination:)` vs.
    /// value-based) all the way down a push chain from the stack's root —
    /// mixing styles across nesting levels causes the deeper
    /// `navigationDestination` to silently fail to register. Confirmed live
    /// via the identical bug in `PlannerView`'s Library push — see
    /// `ProgressTabView.Route`'s doc comment for the full story.
    private enum Route: Hashable {
        case todaysExerciseList
        /// Story 08-03 — a tapped calendar day other than today (read-only).
        case workoutDay(Date)
        /// Story 11-02 — tapping the Weight card.
        case weightLog
        /// Story 17-02 — the date editor for today or a future day.
        case planDay(Date)
    }

    init(
        healthMetricsRepository: HealthMetricsRepository,
        habitRepository: HabitRepository,
        workoutSessionRepository: WorkoutSessionRepository,
        exerciseRepository: ExerciseRepository,
        healthSyncSettingsStore: HealthSyncSettingsStore,
        cameraPermissionRepository: CameraPermissionRepository,
        weightLogRepository: WeightLogRepository,
        goalServices: GoalServices? = nil,
        datedPlanRepository: DatedPlanRepository,
        onNavigateToHabits: @escaping () -> Void
    ) {
        self.datedPlanRepository = datedPlanRepository
        _weightTrendViewModel = State(initialValue: WeightTrendViewModel(weightLogRepository: weightLogRepository, goalServices: goalServices))
        self.goalServices = goalServices
        self.weightLogRepository = weightLogRepository
        _viewModel = State(initialValue: WorkoutViewModel(healthMetricsRepository: healthMetricsRepository, habitRepository: habitRepository, workoutSessionRepository: workoutSessionRepository, healthSyncSettingsStore: healthSyncSettingsStore))
        self.workoutSessionRepository = workoutSessionRepository
        self.exerciseRepository = exerciseRepository
        self.cameraPermissionRepository = cameraPermissionRepository
        self.onNavigateToHabits = onNavigateToHabits
    }

    var body: some View {
        NavigationStack {
            VStack(spacing: 0) {
                header

                ScrollView {
                    VStack(alignment: .leading, spacing: Spacing.xl) {
                        appleHealthSection
                        // Story 11-02 — full width, directly below the
                        // Apple Health cards; opens the Weight Log.
                        WeightTrendCard(viewModel: weightTrendViewModel, linkValue: Route.weightLog)
                        // Re-runs on returning from the Weight Log, so a
                        // new entry shows straight away.
                        .task { await weightTrendViewModel.load() }
                        greetingSection
                        weeklyCalendarSection
                        // Story 08-01's progress rings + KCAL/MINUTES tiles
                        // were removed from here (2026-09-29, user decision)
                        // until a better design is agreed. The Apple Health
                        // cards above stay.
                        workoutCTASection
                        dailyHabitsSection
                    }
                    .padding(.horizontal, Spacing.containerMargin)
                    .padding(.vertical, Spacing.lg)
                }
            }
            .background(Color.thryveSurface)
            .toolbar(.hidden, for: .navigationBar)
            .navigationDestination(for: Route.self) { route in
                switch route {
                case .todaysExerciseList:
                    TodayExerciseListView(workoutSessionRepository: workoutSessionRepository, exerciseRepository: exerciseRepository, cameraPermissionRepository: cameraPermissionRepository, datedPlanRepository: datedPlanRepository)
                case .planDay(let date):
                    DatePlannerView(date: Self.routeDateFormatter.string(from: date), datedPlanRepository: datedPlanRepository, exerciseRepository: exerciseRepository)
                case .weightLog:
                    WeightLogView(weightLogRepository: weightLogRepository, goalServices: goalServices)
                case .workoutDay(let date):
                    TodayExerciseListView(workoutSessionRepository: workoutSessionRepository, exerciseRepository: exerciseRepository, cameraPermissionRepository: cameraPermissionRepository, date: date)
                }
            }
        }
        .task {
            await viewModel.onAppear()
        }
    }

    // MARK: - Header — "ThryvE" wordmark only, matching `LibraryView`'s and
    // `HabitsView`'s plain-wordmark treatment exactly (no bell/border) for
    // cross-tab consistency across all four tab roots — despite
    // `docs/spec/idea.md`'s written spec and this screen's own mockup both
    // showing a bell, per an explicit user decision to standardize on the
    // bell-less look everywhere rather than leave Dashboard as the odd one
    // out.

    private var header: some View {
        Text("ThryvE")
            .font(.thryveDisplayLarge)
            .tracking(2)
            .foregroundStyle(Color.thryvePrimaryFixedDim)
            .frame(maxWidth: .infinity)
            .frame(height: 64)
            .background(Color.thryveSurface)
    }

    // MARK: - Apple Health Data — real current-day values; the 7-day
    // sparklines are static placeholders (no history fetch exists yet).

    private var appleHealthSection: some View {
        VStack(alignment: .leading, spacing: Spacing.sm) {
            Text("APPLE HEALTH DATA")
                .font(.thryveHeadlineMedium)
                .foregroundStyle(Color.thryveOnSurface)

            // Story 09-02, Criterion 3 — with sync off the widgets below
            // stay in their safe no-data state; this says why, so it isn't
            // mistaken for a real day with no activity.
            if !viewModel.isHealthSyncEnabled {
                Text("Apple Health Sync is off — turn it on in Settings → Data & Sync.")
                    .font(.thryveBodyMedium)
                    .foregroundStyle(Color.thryveOnSurfaceVariant)
            }

            // Dev/QA previous-day navigator — Debug builds only.
            #if DEBUG
            devDateNavigationRow
            #endif

            HStack(spacing: Spacing.md) {
                healthStatCard(
                    systemImage: "figure.walk",
                    value: formatted(viewModel.healthMetrics?.stepCount),
                    label: "STEPS TODAY",
                    sparkline: viewModel.sparkline(\.stepCount, goal: DailyHealthGoals.steps)
                )
                healthStatCard(
                    systemImage: "flame",
                    value: formatted(viewModel.healthMetrics?.activeEnergyBurnedKcal),
                    label: "CALORIES BURNED",
                    sparkline: viewModel.sparkline(\.activeEnergyBurnedKcal, goal: DailyHealthGoals.activeEnergyKcal)
                )
            }
        }
    }

    /// A previous-day/back-to-today navigator — not part of the mockup
    /// (dev/QA testing convenience carried over from Story 01-03), kept
    /// small and subordinate to the real design above it. Also drives
    /// which date the Daily Habits section below shows/toggles.
    private var devDateNavigationRow: some View {
        HStack {
            Button {
                Task { await viewModel.goToPreviousDay() }
            } label: {
                Image(systemName: "chevron.left")
                    .foregroundStyle(Color.thryveOnSurfaceVariant)
                    .frame(width: 28, height: 28)
            }
            .buttonStyle(.plain)

            Text(dateLabel)
                .font(.thryveLabelCaps)
                .foregroundStyle(Color.thryveOutline)

            if !viewModel.isViewingToday {
                Button {
                    Task { await viewModel.goToToday() }
                } label: {
                    Text("TODAY")
                        .font(.thryveLabelCaps)
                        .foregroundStyle(Color.thryvePrimaryContainer)
                }
                .buttonStyle(.plain)
            }

            Spacer()

            if viewModel.isLoadingHealthMetrics || viewModel.isLoadingDueHabits {
                ProgressView().tint(Color.thryvePrimaryContainer)
            }
        }
    }

    private var dateLabel: String {
        if viewModel.isViewingToday { return "TODAY" }
        if Calendar.current.isDateInYesterday(viewModel.selectedDate) { return "YESTERDAY" }
        let formatter = DateFormatter()
        formatter.dateStyle = .medium
        return formatter.string(from: viewModel.selectedDate).uppercased()
    }

    // Criterion 1 — real 7-day history (`WorkoutViewModel.sparkline`), goal-
    // relative like the rings below. A never-enabled/denied Health Sync
    // sends every value in as 0 (Criterion 3) — this still renders as a
    // flat row of faint minimum-height bars, never a crash or blank gap.
    private func healthStatCard(systemImage: String, value: String, label: String, sparkline: [Double]) -> some View {
        VStack(alignment: .leading, spacing: Spacing.sm) {
            HStack {
                Image(systemName: systemImage)
                    .foregroundStyle(Color.thryvePrimaryContainer)
                Spacer()
                Text("7D")
                    .font(.thryveLabelCaps)
                    .foregroundStyle(Color.thryveOnSurfaceVariant)
            }
            VStack(alignment: .leading, spacing: 0) {
                Text(value)
                    .font(.thryveStatValue)
                    .foregroundStyle(Color.thryvePrimaryContainer)
                Text(label)
                    .font(.thryveLabelCaps)
                    .foregroundStyle(Color.thryveOnSurfaceVariant)
            }
            HStack(alignment: .bottom, spacing: 3) {
                ForEach(Array(sparkline.enumerated()), id: \.offset) { index, height in
                    RoundedRectangle(cornerRadius: 2)
                        .fill(Color.thryvePrimaryContainer.opacity(index == sparkline.count - 1 ? 1 : 0.2))
                        // A floor of 2pt keeps a genuine 0 (no data / goal
                        // untouched) visible as a bar rather than vanishing
                        // entirely, which would look like a rendering bug.
                        .frame(height: CGFloat(max(48 * height, 2)))
                }
            }
            .frame(height: 48, alignment: .bottom)
            .frame(maxWidth: .infinity)
        }
        .padding(Spacing.md)
        .frame(maxWidth: .infinity, alignment: .leading)
        .background(Color(hex: 0x1E2126))
        .clipShape(RoundedRectangle(cornerRadius: 12))
    }

    private func formatted(_ value: Double?) -> String {
        guard let value else { return "--" }
        return String(format: "%.0f", value)
    }

    // MARK: - Greeting — static; a real one needs today's scheduled
    // workout (Epic 05's Exercise Planner), which doesn't exist yet.

    private var greetingSection: some View {
        VStack(alignment: .leading, spacing: Spacing.xs) {
            Text("READY FOR TODAY?")
                .font(.thryveHeadlineLarge)
                .foregroundStyle(Color.thryveOnSurface)
            Text("Crush your goals today.")
                .font(.thryveBodyMedium)
                .foregroundStyle(Color.thryveOnSurfaceVariant)
        }
    }

    // MARK: - Weekly calendar strip — Story 08-02: real per-day status now.
    // The mockup only designed two icon states ("workout logged" dot,
    // "rest day" moon) — it has no third icon for a scheduled day that just
    // hasn't been completed yet (today, a future day this week, or a past
    // day the user didn't finish). Rather than mislabel that state as
    // either of the two designed ones, it renders as its own third,
    // visually distinct neutral/outlined dot — a disclosed judgment call,
    // not a silently invented one; see this story's workflow log.

    private var weeklyCalendarSection: some View {
        VStack(alignment: .leading, spacing: Spacing.sm) {
            Text(weekLabel)
                .font(.thryveBodyMedium)
                .foregroundStyle(Color.thryveOnSurfaceVariant)
            ScrollView(.horizontal, showsIndicators: false) {
                HStack(spacing: Spacing.sm) {
                    // Story 08-03 — tapping a day selects it; only the
                    // Current Workout card switches to that day.
                    ForEach(currentWeekDates, id: \.self) { date in
                        Button {
                            Task { await viewModel.selectDay(date) }
                        } label: {
                            dayChip(date)
                        }
                        .buttonStyle(.plain)
                    }
                }
            }
        }
    }

    private func dayChip(_ date: Date) -> some View {
        let isToday = Calendar.current.isDateInToday(date)
        let calendar = Calendar.current
        let dayLetter = DateFormatter().shortWeekdaySymbols[calendar.component(.weekday, from: date) - 1].prefix(3).uppercased()
        let dayNumber = calendar.component(.day, from: date)
        let summary = viewModel.daySummary(for: date)

        return VStack(spacing: Spacing.xs) {
            Text(dayLetter)
                .font(.thryveLabelCaps)
                .foregroundStyle(isToday ? Color.thryvePrimaryContainer : Color.thryveOnSurfaceVariant)
            Text("\(dayNumber)")
                .font(.thryveHeadlineMedium)
                .foregroundStyle(isToday ? Color.thryvePrimaryContainer : Color.thryveOnSurface)
            dayStatusIndicator(summary)
        }
        .frame(width: 64, height: 84)
        .background(isToday ? Color(hex: 0x2C3036) : Color.thryveSurfaceContainer)
        .clipShape(RoundedRectangle(cornerRadius: 12))
        // Story 08-03 — the selected day gets an outline (today keeps its
        // own cyan text either way).
        .overlay {
            if viewModel.isSelected(date) {
                RoundedRectangle(cornerRadius: 12).strokeBorder(Color.thryvePrimaryContainer, lineWidth: 1.5)
            }
        }
        .scaleEffect(isToday ? 1.05 : 1)
    }

    // Criterion 2: a moon for a rest day, a filled dot once logged. A
    // scheduled-but-not-yet-logged day (or a day whose status hasn't
    // loaded) gets a third, visually distinct outlined dot — see this
    // section's header comment for why.
    @ViewBuilder
    private func dayStatusIndicator(_ summary: WorkoutDaySummary?) -> some View {
        if summary?.isRestDay == true {
            Image(systemName: "moon.fill")
                .font(.system(size: 8))
                .foregroundStyle(Color.thryveOnSurfaceVariant)
        } else if summary?.isLogged == true {
            Circle()
                .fill(Color.thryvePrimaryContainer)
                .frame(width: 4, height: 4)
        } else {
            Circle()
                .strokeBorder(Color.thryveOutline.opacity(0.4), lineWidth: 1)
                .frame(width: 4, height: 4)
        }
    }

    private var currentWeekDates: [Date] {
        let calendar = Calendar.current
        guard let weekInterval = calendar.dateInterval(of: .weekOfYear, for: Date()) else { return [] }
        return (0 ..< 7).compactMap { calendar.date(byAdding: .day, value: $0, to: weekInterval.start) }
    }

    private var weekLabel: String {
        guard let first = currentWeekDates.first else { return "" }
        let formatter = DateFormatter()
        formatter.dateFormat = "'Week of' MMMM d"
        return formatter.string(from: first)
    }

    // MARK: - Story 06-01: Current Workout CTA card — real Planner-derived
    // data (`WorkoutViewModel.dayWorkoutSession`). No category tag/
    // per-day workout name ("STRENGTH"/"HEAVY PUSH DAY" in the mockup) —
    // neither has any real backing data anywhere in this app's model, so
    // both are dropped rather than fabricated (see `TodayWorkoutSession`'s
    // doc comment). VIEW WORKOUTS is hidden entirely on a rest day
    // (Criterion 4) — there's nothing to view.

    private var workoutCTASection: some View {
        VStack(spacing: 0) {
            ZStack(alignment: .bottomLeading) {
                // Static hero image from `docs/ui/dashboard.html`'s Current
                // Workout card, bundled rather than hotlinked (the mockup's
                // generated-image URL isn't guaranteed to last). Same for
                // every day for now — no per-workout imagery exists.
                Image("WorkoutCardHero")
                    .resizable()
                    .scaledToFill()
                    .frame(height: 180)
                    .frame(maxWidth: .infinity)
                    .clipped()
                    .accessibilityHidden(true)

                // The mockup's `bg-gradient-to-t from-background
                // to-transparent` — keeps the title readable over the photo.
                LinearGradient(
                    colors: [Color.thryveSurface, .clear],
                    startPoint: .bottom,
                    endPoint: .top
                )
                .frame(height: 180)

                VStack(alignment: .leading, spacing: Spacing.xs) {
                    // Story 17-02 — this date runs its own one-time plan.
                    if viewModel.dayWorkoutSession?.isOneTimePlan == true {
                        OneTimePlanBadge()
                    }
                    Text(workoutCardTitle)
                        .font(.thryveHeadlineLarge)
                        .foregroundStyle(Color.thryveOnSurface)
                }
                .padding(Spacing.md)
            }

            HStack {
                VStack(alignment: .leading, spacing: 2) {
                    Text(viewModel.isWorkoutDayToday ? "EXERCISES TODAY" : "EXERCISES")
                        .font(.thryveLabelCaps)
                        .foregroundStyle(Color.thryveOnSurfaceVariant)
                    Text("\(viewModel.dayWorkoutSession?.exercises.count ?? 0)")
                        .font(.thryveBodyLarge)
                        .foregroundStyle(Color.thryveOnSurface)
                }
                Spacer()
                // Story 17-02 — plan today or a future day (any day, even a rest day).
                if canPlanSelectedDay {
                    NavigationLink(value: Route.planDay(viewModel.selectedWorkoutDate)) {
                        Text("PLAN")
                            .font(.thryveHeadlineMedium)
                            .tracking(0.5)
                            .foregroundStyle(Color.thryvePrimaryFixedDim)
                            .padding(.horizontal, Spacing.md)
                            .frame(height: 48)
                            .overlay {
                                RoundedRectangle(cornerRadius: 8).strokeBorder(Color.thryvePrimaryFixedDim, lineWidth: 1)
                            }
                    }
                    .buttonStyle(.plain)
                    .accessibilityLabel("Plan this day")
                }
                // Criterion 2: the *only* way into Today's Exercise List —
                // and only present at all on a scheduled day (Criterion 4).
                if !isRestDay {
                    // Story 08-03 — opens the selected day's list: today's
                    // is interactive, any other day's read-only.
                    NavigationLink(value: viewModel.isWorkoutDayToday ? Route.todaysExerciseList : Route.workoutDay(viewModel.selectedWorkoutDate)) {
                        Text("VIEW WORKOUTS")
                            .font(.thryveHeadlineMedium)
                            .tracking(0.5)
                            .foregroundStyle(Color.thryveOnPrimary)
                            .padding(.horizontal, Spacing.md)
                            .frame(height: 48)
                            .background(Color.thryvePrimaryFixedDim)
                            .clipShape(RoundedRectangle(cornerRadius: 8))
                    }
                    .buttonStyle(.plain)
                }
            }
            .padding(Spacing.md)
            .background(Color(hex: 0x1E2126))
        }
        .clipShape(RoundedRectangle(cornerRadius: 12))
    }

    /// `false` (not resting) while the session hasn't loaded yet — VIEW
    /// WORKOUTS can briefly show during that initial fetch on a day that
    /// turns out to be a rest day; tapping it in that narrow window still
    /// lands safely on Today's Exercise List's own correct rest-day empty
    /// state (it re-fetches independently), not a broken screen.
    /// Story 08-03 — says which day the card is showing.
    private var workoutCardTitle: String {
        if isRestDay { return "REST DAY" }
        if viewModel.isWorkoutDayToday { return "TODAY'S WORKOUT" }
        return viewModel.selectedWorkoutDate < Calendar.current.startOfDay(for: Date()) ? "PAST WORKOUT" : "UPCOMING WORKOUT"
    }

    /// Story 17-02 — past days stay read-only.
    private var canPlanSelectedDay: Bool {
        viewModel.selectedWorkoutDate >= Calendar.current.startOfDay(for: Date())
    }

    private static let routeDateFormatter: DateFormatter = {
        let formatter = DateFormatter()
        formatter.dateFormat = "yyyy-MM-dd"
        formatter.locale = Locale(identifier: "en_US_POSIX")
        formatter.timeZone = .current
        return formatter
    }()

    private var isRestDay: Bool {
        viewModel.dayWorkoutSession?.isRestDay ?? false
    }

    // MARK: - Story 04-01/04-02: Daily Habits preview — real due-habits +
    // toggle. Row style matches `docs/ui/dashboard.html` exactly (streak
    // number left, name + schedule-line subtitle middle, an icon-in-ring
    // toggle right — the habit's own icon when not done, a filled check
    // when done) rather than the Habits-list page's full-bleed
    // `HabitRowCard` style, which is a deliberately different look for a
    // different screen.

    private var dailyHabitsSection: some View {
        VStack(alignment: .leading, spacing: Spacing.sm) {
            Text("DAILY HABITS")
                .font(.thryveHeadlineMedium)
                .foregroundStyle(Color.thryveOnSurface)

            if viewModel.dueHabits.isEmpty {
                dailyHabitsEmptyState
            } else {
                // Story 19-01 — grouped, with one-time habits on their own.
                VStack(alignment: .leading, spacing: Spacing.sm) {
                    ForEach(HabitGrouping.groups(viewModel.dueHabits), id: \.title) { group in
                        Text(group.title)
                            .font(.thryveLabelCaps)
                            .tracking(1)
                            .foregroundStyle(Color.thryveOutline)
                            .padding(.top, Spacing.xs)
                        ForEach(group.habits) { habit in
                            dailyHabitRow(habit)
                        }
                    }
                }
            }
        }
    }

    private var dailyHabitsEmptyState: some View {
        Button(action: onNavigateToHabits) {
            HStack {
                Text("No habits due today — view your habits")
                    .font(.thryveBodyMedium)
                    .foregroundStyle(Color.thryveOnSurfaceVariant)
                Spacer()
                Image(systemName: "chevron.right")
                    .foregroundStyle(Color.thryveOutline)
            }
            .padding(Spacing.md)
            .background(Color(hex: 0x1E2126))
            .clipShape(RoundedRectangle(cornerRadius: 12))
        }
        .buttonStyle(.plain)
    }

    private func dailyHabitRow(_ habit: Habit) -> some View {
        let isDone = habit.isDone ?? false
        let isToggling = viewModel.togglingHabitIds.contains(habit.id)
        return HStack(spacing: Spacing.md) {
            // Story 17-03 — a one-time habit has no streak: a calendar mark instead.
            Group {
                if habit.repeat == .once {
                    Image(systemName: "calendar")
                        .font(.system(size: 22))
                        .accessibilityLabel("One time")
                } else {
                    Text("\(habit.streak)")
                        .font(.thryveStatValue)
                }
            }
            .foregroundStyle(Color.thryveTertiaryFixedDim)
            .frame(width: 48)

            VStack(alignment: .leading, spacing: 2) {
                Text(habit.titleWithNote)
                    .font(.thryveBodyLarge)
                    .foregroundStyle(Color.thryveOnSurface)
                // Subtitle: the mockup shows a habit description we have
                // no field for — the real schedule line stands in for it,
                // real data rather than an invented description.
                Text(scheduleLine(for: habit))
                    .font(.thryveBodyMedium)
                    .foregroundStyle(Color.thryveOnSurfaceVariant)
                // Story 19-06 — Apple Health steps against the target.
                if let progress = viewModel.stepsProgress(for: habit) {
                    Text(progress)
                        .font(.thryveLabelCaps)
                        .foregroundStyle(Color.thryveAccent)
                }
            }

            Spacer()

            Button {
                Task { await viewModel.toggleHabit(habit) }
            } label: {
                Group {
                    // A request for this exact habit is in flight — show a
                    // spinner in place of the icon and block further taps,
                    // rather than letting a double-tap or monkey-testing
                    // fire a second, racing mark/unmark call.
                    if isToggling {
                        ProgressView().tint(Color.thryveOnSurfaceVariant)
                    } else {
                        Image(systemName: isDone ? "checkmark" : habit.icon.systemImageName)
                            .font(.system(size: 20))
                            .foregroundStyle(isDone ? Color.thryveTertiaryFixedDim : Color.thryveOnSurfaceVariant)
                    }
                }
                .frame(width: 56, height: 56)
                .background(isDone ? Color.thryveTertiaryFixedDim.opacity(0.2) : Color.clear)
                .clipShape(Circle())
                .overlay {
                    Circle().strokeBorder(isDone ? Color.thryveTertiaryFixedDim : Color.thryveOutline.opacity(0.5), lineWidth: 2)
                }
            }
            .buttonStyle(.plain)
            .disabled(!viewModel.isViewingToday || isToggling)
        }
        .padding(Spacing.md)
        .background(Color(hex: 0x1E2126))
        .clipShape(RoundedRectangle(cornerRadius: 12))
    }

    private func scheduleLine(for habit: Habit) -> String {
        switch habit.repeat {
        case .daily:
            "Daily @ \(habit.timeOfDay)"
        case .specificDays:
            "\((habit.selectedDays ?? []).map(\.abbreviation).joined(separator: ", ")) @ \(habit.timeOfDay)"
        case .once:
            "One time @ \(habit.timeOfDay)"
        }
    }
}
