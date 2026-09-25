import SwiftUI

/// Today's Exercise List (`docs/spec/idea.md`) — reached only via the
/// Dashboard's VIEW WORKOUTS (Story 06-01, Criterion 2). A pushed screen,
/// so it uses the standard system navigation bar/back button, same as
/// `PlannerView`.
struct TodayExerciseListView: View {
    @State private var viewModel: TodayExerciseListViewModel
    private let exerciseRepository: ExerciseRepository

    init(workoutSessionRepository: WorkoutSessionRepository, exerciseRepository: ExerciseRepository) {
        _viewModel = State(initialValue: TodayExerciseListViewModel(workoutSessionRepository: workoutSessionRepository, exerciseRepository: exerciseRepository))
        self.exerciseRepository = exerciseRepository
    }

    var body: some View {
        ZStack(alignment: .bottom) {
            ScrollView {
                VStack(alignment: .leading, spacing: Spacing.lg) {
                    hero

                    if viewModel.exercises.isEmpty {
                        restDayState
                    } else {
                        exerciseList
                    }
                }
                .padding(Spacing.containerMargin)
                // Room for the floating COMPLETE WORKOUT button so the
                // last card is never hidden behind it.
                .padding(.bottom, viewModel.exercises.isEmpty ? 0 : 80)
            }

            if !viewModel.exercises.isEmpty {
                completeWorkoutButton
            }
        }
        .background(Color.thryveSurface)
        .navigationTitle("TODAY'S WORKOUTS")
        .navigationBarTitleDisplayMode(.inline)
        .task { await viewModel.onAppear() }
        // Story 06-03, Criterion 1: the non-DONE-pill tap zone opens
        // Exercise Video Demo, CTA suppressed (`.todaysList` context).
        .navigationDestination(item: selectedExerciseBinding) { exercise in
            ExerciseDetailView(exercise: exercise, exerciseRepository: exerciseRepository, context: .todaysList)
        }
        // Story 06-05, Criterion 3.
        .navigationDestination(item: completionSummaryBinding) { summary in
            CompletionSummaryView(summary: summary)
        }
    }

    // MARK: - Criterion 1/2 (06-05): COMPLETE WORKOUT gate

    private var completeWorkoutButton: some View {
        VStack(spacing: Spacing.xs) {
            if let error = viewModel.completionErrorMessage {
                Text(error)
                    .font(.thryveBodyMedium)
                    .foregroundStyle(.red)
            }

            Button {
                Task { await viewModel.completeWorkout() }
            } label: {
                Group {
                    if viewModel.isCompleting {
                        ProgressView().tint(Color.thryveOnPrimary)
                    } else {
                        Text("COMPLETE WORKOUT")
                    }
                }
                .font(.thryveHeadlineMedium)
                .tracking(1)
                .foregroundStyle(viewModel.canComplete ? Color.thryveOnPrimary : Color.thryveOnSurfaceVariant)
                .frame(maxWidth: .infinity, minHeight: 52)
                .background(viewModel.canComplete ? Color.thryvePrimaryContainer : Color.thryveSurfaceContainerHigh)
                .clipShape(RoundedRectangle(cornerRadius: 8))
            }
            .buttonStyle(.plain)
            .disabled(!viewModel.canComplete || viewModel.isCompleting)
        }
        .padding(Spacing.containerMargin)
        .background(Color.thryveSurface.opacity(0.95))
    }

    /// `navigationDestination(item:)` needs a `Binding`, but `viewModel`
    /// owns `selectedExercise` — SwiftUI calls this binding's setter with
    /// `nil` when the pushed screen is popped, which is how
    /// `clearSelectedExercise()` gets called (Criterion 3: returning here
    /// leaves the list's own DONE/pending state untouched, since nothing
    /// about dismissal re-fetches it).
    private var selectedExerciseBinding: Binding<Exercise?> {
        Binding(
            get: { viewModel.selectedExercise },
            set: { newValue in
                if newValue == nil { viewModel.clearSelectedExercise() }
            }
        )
    }

    /// Same pattern as `selectedExerciseBinding`, for the Completion
    /// Summary push. `CompletionSummaryView`'s own Done button dismisses
    /// itself, which is what drives this back to `nil`.
    private var completionSummaryBinding: Binding<WorkoutCompletionSummary?> {
        Binding(
            get: { viewModel.completionSummary },
            set: { newValue in
                if newValue == nil { viewModel.clearCompletionSummary() }
            }
        )
    }

    // MARK: - Criterion 3: workout name + a dynamic, day-aware subtitle.
    // "Workout name" here is a fixed, honest label rather than fabricated
    // per-day flavor text (`docs/spec/idea.md`'s "HEAVY PUSH DAY" has no
    // real backing data — see `TodayWorkoutSession`'s doc comment); the
    // subtitle is where the real day-awareness lives.

    private var hero: some View {
        VStack(alignment: .leading, spacing: Spacing.xs) {
            Text("TODAY'S WORKOUT")
                .font(.thryveHeadlineLarge)
                .foregroundStyle(Color.thryveOnSurface)
            Text(subtitle)
                .font(.thryveBodyMedium)
                .foregroundStyle(Color.thryveOnSurfaceVariant)
        }
    }

    private var subtitle: String {
        let count = viewModel.exercises.count
        let exerciseWord = count == 1 ? "exercise" : "exercises"
        return "It's \(viewModel.day.fullName.capitalized) — \(count) \(exerciseWord) on deck."
    }

    // MARK: - Criterion 4 (would-be list access on a rest day)

    private var restDayState: some View {
        VStack(spacing: Spacing.sm) {
            Image(systemName: "moon.zzz")
                .font(.system(size: 40))
                .foregroundStyle(Color.thryveOutline)
            Text("Rest day — nothing scheduled")
                .font(.thryveHeadlineMedium)
                .foregroundStyle(Color.thryveOnSurface)
        }
        .frame(maxWidth: .infinity)
        .padding(.top, Spacing.xl)
    }

    private var exerciseList: some View {
        LazyVStack(spacing: Spacing.md) {
            ForEach(viewModel.exercises) { exercise in
                TodayExerciseRow(
                    exercise: exercise,
                    isToggling: viewModel.togglingExerciseIds.contains(exercise.exerciseId),
                    isLoadingDetail: viewModel.loadingDetailExerciseId == exercise.exerciseId,
                    onToggleDone: {
                        Task { await viewModel.toggleDone(exercise) }
                    },
                    onSelect: {
                        Task { await viewModel.selectExercise(exercise) }
                    }
                )
            }
        }
    }
}
