import SwiftUI

/// The Refined Monolith Planner — redesigned against a user-supplied
/// `docs/ui/excercise-planner.html` reference (superseding the original
/// Stitch node `fce981bfff4548168f8e3c320a230ecf` approximation this
/// screen first shipped with). Reached from the Progress tab's "Exercise
/// Planner" row as a pushed (not tab-switch) screen — like `LibraryView`/
/// `HabitsView`, it rolls its own custom header rather than using the
/// system navigation bar.
///
/// The header's wordmark is "ThryvE" — matching `WorkoutView`/`HabitsView`/
/// `LibraryView`'s identical header exactly (same font/size/tracking/color,
/// no bottom border), per explicit user direction for cross-screen
/// consistency — **not** the reference HTML's own "KINETIC PULSE" text,
/// which this screen used at first before that correction. `docs/spec/idea.md`
/// already documents this app's wordmark as inconsistent across screens
/// with no locked kit; this app's own established convention (three tab
/// roots already agree on "ThryvE") wins over one more one-off mockup
/// string. The back button and trailing PLAN_MODE badge are this screen's
/// own additions on top of that shared base — `LibraryView`'s own
/// `.plannerDay` context already does the same "back chevron overlaid on
/// the shared header" pattern.
///
/// Viewing/selecting a day (Story 05-01), adding an exercise (05-02),
/// inline-editing Sets/Reps/Weight (05-03), and deleting an entry (05-04)
/// are all implemented here.
struct PlannerView: View {
    @State private var viewModel: PlannerViewModel
    private let exerciseRepository: ExerciseRepository
    @Environment(\.dismiss) private var dismiss
    @State private var isShowingClone = false

    /// Value-based push, matching every ancestor in this chain
    /// (`ProgressTabView` → here → `LibraryView`) — see
    /// `ProgressTabView.Route`'s doc comment for why a consistent style is
    /// required all the way down, not just at this one level.
    private enum Route: Hashable {
        case library
    }

    init(plannerRepository: PlannerRepository, exerciseRepository: ExerciseRepository) {
        _viewModel = State(initialValue: PlannerViewModel(plannerRepository: plannerRepository))
        self.exerciseRepository = exerciseRepository
    }

    var body: some View {
        ZStack(alignment: .bottomTrailing) {
            VStack(spacing: 0) {
                header
                dayChipRow
                    .padding(.top, Spacing.lg)
                cloneBar
                    .padding(.vertical, Spacing.sm)

                if viewModel.exercises.isEmpty {
                    emptyState
                } else {
                    exerciseList
                }
            }
            .background(Color.thryveSurface)

            floatingAddButton
        }
        .toolbar(.hidden, for: .navigationBar)
        .task { await viewModel.onAppear() }
        .sheet(isPresented: $isShowingClone) { cloneSheet }
        // Criterion 1 (05-02): pushes the Library over the Planner — a
        // stacked screen on the same (Progress tab) `NavigationStack`, not
        // a tab switch, so Progress stays highlighted underneath.
        .navigationDestination(for: Route.self) { route in
            switch route {
            case .library:
                LibraryView(exerciseRepository: exerciseRepository, context: .plannerDay(viewModel))
            }
        }
    }

    // MARK: - Header: same "ThryvE" wordmark as every other tab, plus this
    // screen's own back button + trailing PLAN_MODE badge overlaid on top.

    private var header: some View {
        ZStack {
            Text("ThryvE")
                .font(.thryveDisplayLarge)
                .tracking(2)
                .foregroundStyle(Color.thryvePrimaryFixedDim)

            HStack {
                Button {
                    dismiss()
                } label: {
                    Image(systemName: "chevron.left")
                        .font(.system(size: 18, weight: .semibold))
                        .foregroundStyle(Color.thryvePrimaryFixedDim)
                }
                .buttonStyle(.plain)
                .padding(.leading, Spacing.containerMargin)

                Spacer()

                planModeBadge
                    .padding(.trailing, Spacing.containerMargin)
            }
        }
        .frame(maxWidth: .infinity)
        .frame(height: 64)
        .background(Color.thryveSurface)
    }

    private var planModeBadge: some View {
        Text("PLAN_MODE")
            .font(.thryveLabelCaps)
            .foregroundStyle(Color.thryvePrimaryFixedDim)
            .padding(.horizontal, Spacing.sm)
            .padding(.vertical, Spacing.xs)
            .background(Color.thryveSurfaceContainer)
            .clipShape(Capsule())
            .overlay {
                Capsule().strokeBorder(Color.thryvePrimaryFixedDim.opacity(0.3), lineWidth: 1)
            }
    }

    // MARK: - Criterion 1 (05-02): the + that starts the add-exercise flow

    private var floatingAddButton: some View {
        NavigationLink(value: Route.library) {
            Image(systemName: "plus")
                .font(.system(size: 26, weight: .semibold))
                .foregroundStyle(Color.thryveOnPrimary)
                .frame(width: 64, height: 64)
                .background(Color.thryvePrimaryContainer)
                .clipShape(Circle())
                .shadow(color: Color.thryvePrimaryContainer.opacity(0.5), radius: 16, y: 8)
        }
        .buttonStyle(.plain)
        .padding(.trailing, Spacing.lg)
        .padding(.bottom, Spacing.xl)
    }

    // MARK: - Criterion 1: 7-day selector — large scrollable chips, matching
    // the reference's `nav` day-strip (72×80pt, not a small circle row).

    private var dayChipRow: some View {
        ScrollView(.horizontal, showsIndicators: false) {
            HStack(spacing: Spacing.sm) {
                ForEach(DayOfWeek.allCases) { day in
                    dayChip(day)
                }
            }
            .padding(.horizontal, Spacing.containerMargin)
        }
    }

    private func dayChip(_ day: DayOfWeek) -> some View {
        let isSelected = day == viewModel.selectedDay
        return Button {
            Task { await viewModel.selectDay(day) }
        } label: {
            Text(day.shortLabel)
                .font(.thryveLabelCaps)
                .foregroundStyle(isSelected ? Color.thryveOnPrimaryContainer : Color.thryveOnSurfaceVariant)
                .frame(width: 72, height: 80)
                .background(isSelected ? Color.thryvePrimaryContainer : Color.thryveSurfaceContainer.opacity(0.6))
                .clipShape(RoundedRectangle(cornerRadius: 12))
                .innerStroke(cornerRadius: 12)
        }
        .buttonStyle(.plain)
    }

    // MARK: - Story 14-01: "Clone from…" and its result line

    private var cloneBar: some View {
        VStack(alignment: .leading, spacing: Spacing.xs) {
            Button {
                isShowingClone = true
            } label: {
                Label("CLONE FROM…", systemImage: "doc.on.doc")
                    .font(.thryveLabelCaps)
                    .foregroundStyle(Color.thryvePrimaryFixedDim)
            }
            .buttonStyle(.plain)
            .disabled(viewModel.isCloning)
            .accessibilityLabel("Clone into \(viewModel.selectedDay.fullName.capitalized) from another day")

            if let message = viewModel.cloneMessage {
                Text(message)
                    .font(.thryveBodyMedium)
                    .foregroundStyle(Color.thryveOnSurfaceVariant)
            }
            if let error = viewModel.cloneError {
                Text(error)
                    .font(.thryveBodyMedium)
                    .foregroundStyle(.red)
            }
        }
        .frame(maxWidth: .infinity, alignment: .leading)
        .padding(.horizontal, Spacing.containerMargin)
    }

    private var cloneSheet: some View {
        NavigationStack {
            List {
                Section {
                    if viewModel.isLoadingCloneSources {
                        ProgressView()
                    } else if let error = viewModel.cloneSourcesError {
                        VStack(alignment: .leading, spacing: Spacing.sm) {
                            Text(error).foregroundStyle(.red)
                            Button("Retry") { Task { await viewModel.loadCloneSources() } }
                        }
                    } else {
                        ForEach(viewModel.cloneSources) { source in
                            Button {
                                isShowingClone = false
                                Task { await viewModel.cloneFrom(source.day) }
                            } label: {
                                HStack {
                                    Text(source.day.fullName.capitalized)
                                    Spacer()
                                    Text("\(source.exerciseCount) exercise\(source.exerciseCount == 1 ? "" : "s")")
                                        .foregroundStyle(Color.thryveOnSurfaceVariant)
                                }
                            }
                            .disabled(!source.canClone)
                        }
                    }
                } footer: {
                    Text("Adds that day's exercises to the end of \(viewModel.selectedDay.fullName.capitalized), with their sets, reps and weight. Exercises it already has are skipped; nothing is removed.")
                }
            }
            .navigationTitle("Clone into \(viewModel.selectedDay.fullName.capitalized)")
            .navigationBarTitleDisplayMode(.inline)
            .toolbar {
                ToolbarItem(placement: .cancellationAction) {
                    Button("Cancel") { isShowingClone = false }
                }
            }
            .task { await viewModel.loadCloneSources() }
        }
        .presentationDetents([.medium, .large])
    }

    // MARK: - Criterion 2: exercise cards for the selected day

    private var exerciseList: some View {
        ScrollView {
            LazyVStack(spacing: Spacing.lg) {
                ForEach(Array(viewModel.exercises.enumerated()), id: \.element.id) { offset, exercise in
                    PlannerExerciseCard(
                        exercise: exercise,
                        index: offset + 1,
                        onUpdate: { sets, reps, weight in
                            Task { await viewModel.updateExercise(entryId: exercise.id, sets: sets, reps: reps, weight: weight) }
                        },
                        onDelete: {
                            Task { await viewModel.deleteExercise(entryId: exercise.id) }
                        }
                    )
                }

                // Atmospheric flourish, ported as-is from the reference
                // (its own comment calls it "optional, kept for content
                // parity") — purely decorative, no functional meaning.
                Text("ZERO_FAILURE")
                    .font(.thryveHeadlineLarge)
                    .foregroundStyle(Color.thryveOnSurfaceVariant)
                    .opacity(0.4)
                    .padding(.vertical, Spacing.lg)
            }
            .padding(Spacing.containerMargin)
        }
    }

    // MARK: - Criterion 3: empty-day state (not covered by the reference,
    // which only shows a populated day — this app's own real functional
    // need, not fabricated mockup content).

    private var emptyState: some View {
        VStack(spacing: Spacing.sm) {
            Spacer()
            Image(systemName: "calendar.badge.plus")
                .font(.system(size: 40))
                .foregroundStyle(Color.thryveOutline)
            Text("No exercises planned for \(viewModel.selectedDay.fullName.capitalized)")
                .font(.thryveHeadlineMedium)
                .foregroundStyle(Color.thryveOnSurface)
                .multilineTextAlignment(.center)
            Spacer()
        }
        .frame(maxWidth: .infinity, maxHeight: .infinity)
        .padding(.horizontal, Spacing.containerMargin)
    }
}
