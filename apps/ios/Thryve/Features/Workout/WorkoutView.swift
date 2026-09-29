import SwiftUI

/// The Dashboard — the Workout tab's home view. Port of a user-supplied
/// `docs/ui/dashboard.html` reference, which matches `docs/spec/idea.md`'s
/// confirmed Dashboard content exactly (Apple Health Data cards, greeting,
/// weekly calendar strip, progress bento, Current Workout CTA, Daily
/// Habits preview).
///
/// Per an explicit user decision, the full visual shell is built now, with
/// real data wherever it already exists and clearly-flagged static
/// placeholders everywhere else — most of this screen's content depends on
/// data models that don't exist until later epics:
///
/// - **Real:** Apple Health current-day steps/calories (`HealthMetrics`,
///   Story 01-03's live HealthKit integration), the day navigator, the
///   Daily Habits section (Stories 04-01/04-02's real due-habits + toggle),
///   and the Current Workout CTA card (Story 06-01's real Planner-derived
///   session — see `TodayWorkoutSession`'s doc comment for what's
///   deliberately *not* modeled, though).
/// - **Static placeholder:** the 7-day sparklines (no history fetch exists
///   yet), the greeting headline (still generic — Epic 06/08's scheduled-
///   workout-aware copy hasn't landed here), the weekly calendar's per-day
///   status dots (no workout-log data — Epic 06/07), and the progress
///   bento's ring percentages/stat tiles (no configured goals — Epic 08's
///   Story 08-01). Each is commented at its own definition below.
struct WorkoutView: View {
    @State private var viewModel: WorkoutViewModel
    let onNavigateToHabits: () -> Void
    private let workoutSessionRepository: WorkoutSessionRepository
    private let exerciseRepository: ExerciseRepository
    private let cameraPermissionRepository: CameraPermissionRepository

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
    }

    init(
        healthMetricsRepository: HealthMetricsRepository,
        habitRepository: HabitRepository,
        workoutSessionRepository: WorkoutSessionRepository,
        exerciseRepository: ExerciseRepository,
        healthSyncSettingsStore: HealthSyncSettingsStore,
        cameraPermissionRepository: CameraPermissionRepository,
        onNavigateToHabits: @escaping () -> Void
    ) {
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
                        greetingSection
                        weeklyCalendarSection
                        progressBentoSection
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
                    TodayExerciseListView(workoutSessionRepository: workoutSessionRepository, exerciseRepository: exerciseRepository, cameraPermissionRepository: cameraPermissionRepository)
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

            devDateNavigationRow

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
                    ForEach(currentWeekDates, id: \.self) { date in
                        dayChip(date)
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

    // MARK: - Progress bento — Criterion 2: real goal-relative ring
    // percentages/stat tiles now (`WorkoutViewModel`'s fractions, against
    // the fixed `DailyHealthGoals` — see that enum's doc comment for why
    // fixed, not user-configured). Ring mapping per
    // `docs/spec/spec.md#06`: cyan = Steps, volt-green = Calories, pink =
    // Active Minutes. Criterion 3: a never-enabled/denied Health Sync
    // yields 0-fraction rings and "--" tiles, never a crash.

    private var progressBentoSection: some View {
        HStack(spacing: Spacing.md) {
            progressRingsCard
            VStack(spacing: Spacing.md) {
                statTile(systemImage: "flame", value: formatted(viewModel.healthMetrics?.activeEnergyBurnedKcal), label: "KCAL BURNED", tint: Color.thryveSecondaryContainer)
                statTile(systemImage: "timer", value: formatted(viewModel.healthMetrics?.activeMinutes), label: "MINUTES", tint: Color.thryveTertiaryFixedDim)
            }
        }
    }

    private var progressRingsCard: some View {
        VStack(spacing: Spacing.sm) {
            ZStack {
                progressRing(fraction: viewModel.stepsFraction, color: Color.thryvePrimaryFixedDim, lineWidth: 8, diameter: 128)
                progressRing(fraction: viewModel.caloriesFraction, color: Color.thryveSecondaryContainer, lineWidth: 8, diameter: 96)
                progressRing(fraction: viewModel.activeMinutesFraction, color: Color.thryveTertiaryFixedDim, lineWidth: 8, diameter: 64)
                VStack(spacing: 0) {
                    // The outer (Steps) ring is this card's "primary" metric
                    // — same convention as the mockup's single centered
                    // percentage sitting inside the outermost ring.
                    Text("\(Int(viewModel.stepsFraction * 100))%")
                        .font(.thryveStatValue)
                        .foregroundStyle(Color.thryvePrimaryFixedDim)
                    Text("DAILY GOAL")
                        .font(.thryveLabelCaps)
                        .foregroundStyle(Color.thryveOnSurfaceVariant)
                }
            }
            .frame(width: 128, height: 128)
        }
        .frame(maxWidth: .infinity, maxHeight: .infinity)
        .padding(Spacing.md)
        .background(Color(hex: 0x2C3036))
        .clipShape(RoundedRectangle(cornerRadius: 12))
    }

    private func progressRing(fraction: Double, color: Color, lineWidth: CGFloat, diameter: CGFloat) -> some View {
        ZStack {
            Circle()
                .stroke(color.opacity(0.1), lineWidth: lineWidth)
            Circle()
                .trim(from: 0, to: CGFloat(fraction))
                .stroke(color, style: StrokeStyle(lineWidth: lineWidth, lineCap: .round))
                .rotationEffect(.degrees(-90))
        }
        .frame(width: diameter, height: diameter)
    }

    private func statTile(systemImage: String, value: String, label: String, tint: Color) -> some View {
        VStack(alignment: .leading, spacing: Spacing.sm) {
            Image(systemName: systemImage)
                .foregroundStyle(tint)
            Spacer()
            Text(value)
                .font(.thryveStatValue)
                .foregroundStyle(Color.thryveOnSurface)
            Text(label)
                .font(.thryveLabelCaps)
                .foregroundStyle(Color.thryveOnSurfaceVariant)
        }
        .padding(Spacing.md)
        .frame(maxWidth: .infinity, alignment: .leading)
        .background(Color(hex: 0x1E2126))
        .clipShape(RoundedRectangle(cornerRadius: 12))
    }

    // MARK: - Story 06-01: Current Workout CTA card — real Planner-derived
    // data (`WorkoutViewModel.todayWorkoutSession`). No category tag/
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

                Text(isRestDay ? "REST DAY" : "TODAY'S WORKOUT")
                    .font(.thryveHeadlineLarge)
                    .foregroundStyle(Color.thryveOnSurface)
                    .padding(Spacing.md)
            }

            HStack {
                VStack(alignment: .leading, spacing: 2) {
                    Text("EXERCISES TODAY")
                        .font(.thryveLabelCaps)
                        .foregroundStyle(Color.thryveOnSurfaceVariant)
                    Text("\(viewModel.todayWorkoutSession?.exercises.count ?? 0)")
                        .font(.thryveBodyLarge)
                        .foregroundStyle(Color.thryveOnSurface)
                }
                Spacer()
                // Criterion 2: the *only* way into Today's Exercise List —
                // and only present at all on a scheduled day (Criterion 4).
                if !isRestDay {
                    NavigationLink(value: Route.todaysExerciseList) {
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
    private var isRestDay: Bool {
        viewModel.todayWorkoutSession?.isRestDay ?? false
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
                VStack(spacing: Spacing.sm) {
                    ForEach(viewModel.dueHabits) { habit in
                        dailyHabitRow(habit)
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
            Text("\(habit.streak)")
                .font(.thryveStatValue)
                .foregroundStyle(Color.thryveTertiaryFixedDim)
                .frame(width: 48)

            VStack(alignment: .leading, spacing: 2) {
                Text(habit.name)
                    .font(.thryveBodyLarge)
                    .foregroundStyle(Color.thryveOnSurface)
                // Subtitle: the mockup shows a habit description we have
                // no field for — the real schedule line stands in for it,
                // real data rather than an invented description.
                Text(scheduleLine(for: habit))
                    .font(.thryveBodyMedium)
                    .foregroundStyle(Color.thryveOnSurfaceVariant)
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
        }
    }
}
