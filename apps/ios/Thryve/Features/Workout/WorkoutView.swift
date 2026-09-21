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
///   Story 01-03's live HealthKit integration), the day navigator, and the
///   Daily Habits section (Stories 04-01/04-02's real due-habits + toggle).
/// - **Static placeholder:** the 7-day sparklines (no history fetch exists
///   yet), the greeting headline (no scheduled-workout data — Epic 05), the
///   weekly calendar's per-day status dots (no workout-log data — Epic 06/
///   07), the progress bento's ring percentages/stat tiles (no configured
///   goals — Epic 08's Story 08-01), and the Current Workout CTA card (no
///   workout data model at all yet — Epic 06). Each is commented at its
///   own definition below.
struct WorkoutView: View {
    @State private var viewModel: WorkoutViewModel
    let onNavigateToHabits: () -> Void

    init(healthMetricsRepository: HealthMetricsRepository, habitRepository: HabitRepository, onNavigateToHabits: @escaping () -> Void) {
        _viewModel = State(initialValue: WorkoutViewModel(healthMetricsRepository: healthMetricsRepository, habitRepository: habitRepository))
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

            devDateNavigationRow

            HStack(spacing: Spacing.md) {
                healthStatCard(
                    systemImage: "figure.walk",
                    value: formatted(viewModel.healthMetrics?.stepCount),
                    label: "STEPS TODAY"
                )
                healthStatCard(
                    systemImage: "flame",
                    value: formatted(viewModel.healthMetrics?.activeEnergyBurnedKcal),
                    label: "CALORIES BURNED"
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

    private func healthStatCard(systemImage: String, value: String, label: String) -> some View {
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
            // Placeholder sparkline — no 7-day history fetch exists yet
            // (Epic 08). Static bar heights, last one highlighted as "today".
            HStack(alignment: .bottom, spacing: 3) {
                ForEach(Array(placeholderSparkline.enumerated()), id: \.offset) { index, height in
                    RoundedRectangle(cornerRadius: 2)
                        .fill(Color.thryvePrimaryContainer.opacity(index == placeholderSparkline.count - 1 ? 1 : 0.2))
                        .frame(height: 48 * height)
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

    private let placeholderSparkline: [CGFloat] = [0.4, 0.6, 0.3, 0.8, 0.5, 0.9, 0.7]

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

    // MARK: - Weekly calendar strip — real dates/today-highlight (cheap and
    // honest to compute); the per-day status dot is a neutral placeholder
    // for every day, since there's no workout-log/rest-day data yet
    // (Epic 06/07) to say what actually happened on any of them.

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

        return VStack(spacing: Spacing.xs) {
            Text(dayLetter)
                .font(.thryveLabelCaps)
                .foregroundStyle(isToday ? Color.thryvePrimaryContainer : Color.thryveOnSurfaceVariant)
            Text("\(dayNumber)")
                .font(.thryveHeadlineMedium)
                .foregroundStyle(isToday ? Color.thryvePrimaryContainer : Color.thryveOnSurface)
            // Placeholder — every day shows the same neutral dot until
            // real workout-log/rest-day data exists (Epic 06/07).
            Circle()
                .fill(Color.thryveOutline.opacity(0.4))
                .frame(width: 4, height: 4)
        }
        .frame(width: 64, height: 84)
        .background(isToday ? Color(hex: 0x2C3036) : Color.thryveSurfaceContainer)
        .clipShape(RoundedRectangle(cornerRadius: 12))
        .scaleEffect(isToday ? 1.05 : 1)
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

    // MARK: - Progress bento — fully static; ring percentages/stat tiles
    // need configured daily goals that don't exist yet (Epic 08's Story
    // 08-01), even though the underlying HealthKit metrics themselves are
    // real (fetched above). Ring mapping per `docs/spec/spec.md#06`: cyan
    // = Steps, volt-green = Calories, pink = Active Minutes.

    private var progressBentoSection: some View {
        HStack(spacing: Spacing.md) {
            progressRingsCard
            VStack(spacing: Spacing.md) {
                statTile(systemImage: "flame", value: "450", label: "KCAL BURNED", tint: Color.thryveSecondaryContainer)
                statTile(systemImage: "timer", value: "45", label: "MINUTES", tint: Color.thryveTertiaryFixedDim)
            }
        }
    }

    private var progressRingsCard: some View {
        VStack(spacing: Spacing.sm) {
            ZStack {
                progressRing(fraction: 0.75, color: Color.thryvePrimaryFixedDim, lineWidth: 8, diameter: 128)
                progressRing(fraction: 0.5, color: Color.thryveSecondaryContainer, lineWidth: 8, diameter: 96)
                progressRing(fraction: 0.8, color: Color.thryveTertiaryFixedDim, lineWidth: 8, diameter: 64)
                VStack(spacing: 0) {
                    Text("75%")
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

    private func progressRing(fraction: CGFloat, color: Color, lineWidth: CGFloat, diameter: CGFloat) -> some View {
        ZStack {
            Circle()
                .stroke(color.opacity(0.1), lineWidth: lineWidth)
            Circle()
                .trim(from: 0, to: fraction)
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

    // MARK: - Current Workout CTA — fully static; no workout/exercise-
    // session data model exists at all yet (Epic 06). The banner uses a
    // plain gradient rather than hotlinking the mockup's external image
    // URL — a real hero photo is Epic 06's job. VIEW WORKOUTS is a no-op
    // for the same reason (Today's Exercise List doesn't exist yet).

    private var workoutCTASection: some View {
        VStack(spacing: 0) {
            ZStack(alignment: .bottomLeading) {
                LinearGradient(
                    colors: [Color.thryveSurfaceContainerHigh, Color(hex: 0x2C3036)],
                    startPoint: .topLeading,
                    endPoint: .bottomTrailing
                )
                .frame(height: 180)

                VStack(alignment: .leading, spacing: Spacing.xs) {
                    Text("STRENGTH")
                        .font(.thryveLabelCaps)
                        .tracking(1)
                        .foregroundStyle(Color.thryvePrimaryFixedDim)
                        .padding(.horizontal, Spacing.sm)
                        .padding(.vertical, 4)
                        .background(Color.thryveSurfaceContainer)
                        .clipShape(Capsule())
                        .overlay {
                            Capsule().strokeBorder(Color.thryvePrimaryFixedDim.opacity(0.3), lineWidth: 1)
                        }
                    Text("HEAVY PUSH DAY")
                        .font(.thryveHeadlineLarge)
                        .foregroundStyle(Color.thryveOnSurface)
                }
                .padding(Spacing.md)
            }

            HStack {
                VStack(alignment: .leading, spacing: 2) {
                    Text("EXERCISES TODAY")
                        .font(.thryveLabelCaps)
                        .foregroundStyle(Color.thryveOnSurfaceVariant)
                    Text("24")
                        .font(.thryveBodyLarge)
                        .foregroundStyle(Color.thryveOnSurface)
                }
                Spacer()
                Button {
                    // Intentional no-op — Today's Exercise List is Epic 06's scope.
                } label: {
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
            .padding(Spacing.md)
            .background(Color(hex: 0x1E2126))
        }
        .clipShape(RoundedRectangle(cornerRadius: 12))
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
