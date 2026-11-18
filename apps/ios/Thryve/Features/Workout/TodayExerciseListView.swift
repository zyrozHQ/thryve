import SwiftUI
import UIKit

/// Today's Exercise List (`docs/spec/idea.md`) — reached only via the
/// Dashboard's VIEW WORKOUTS (Story 06-01, Criterion 2). A pushed screen,
/// so it uses the standard system navigation bar/back button, same as
/// `PlannerView`.
struct TodayExerciseListView: View {
    @State private var viewModel: TodayExerciseListViewModel
    private let exerciseRepository: ExerciseRepository
    /// Story 17-02 — when set, today's list offers EDIT TODAY'S PLAN.
    private let datedPlanRepository: DatedPlanRepository?
    @State private var isShowingDateEditor = false

    /// `date`: Story 08-03 — `nil` (or today) is the interactive list; any
    /// other day opens it read-only.
    init(workoutSessionRepository: WorkoutSessionRepository, exerciseRepository: ExerciseRepository, cameraPermissionRepository: CameraPermissionRepository, datedPlanRepository: DatedPlanRepository? = nil, date: Date? = nil) {
        _viewModel = State(initialValue: TodayExerciseListViewModel(workoutSessionRepository: workoutSessionRepository, exerciseRepository: exerciseRepository, cameraPermissionRepository: cameraPermissionRepository, date: date))
        self.exerciseRepository = exerciseRepository
        self.datedPlanRepository = datedPlanRepository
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
                .padding(.bottom, viewModel.exercises.isEmpty || viewModel.isReadOnly ? 0 : 80)
            }

            if !viewModel.exercises.isEmpty && !viewModel.isReadOnly {
                completeWorkoutButton
            }
        }
        .background(Color.thryveSurface)
        .navigationTitle(viewModel.isReadOnly ? "WORKOUT" : "TODAY'S WORKOUTS")
        .navigationBarTitleDisplayMode(.inline)
        .task { await viewModel.onAppear() }
        // Story 06-04, Criterion 1: header Selfie action (camera icon +
        // label), available at any point — never gated on exercise state.
        .toolbar {
            // `docs/ui/excercise-list.html`'s header: centered Bebas title.
            ToolbarItem(placement: .principal) {
                Text(viewModel.isReadOnly ? "WORKOUT" : "TODAY'S WORKOUTS")
                    .font(.thryveHeadlineMedium)
                    .tracking(1.2)
                    .foregroundStyle(Color.thryveOnSurface)
            }
            ToolbarItem(placement: .topBarTrailing) {
                // Story 08-03 — no Selfie on any other day.
                if !viewModel.isReadOnly {
                    Button {
                        Task { await viewModel.selfieTapped() }
                    } label: {
                        // The mockup's stacked camera icon over a tiny label.
                        VStack(spacing: 0) {
                            Image(systemName: "camera")
                                .font(.system(size: 16))
                            Text("SELFIE")
                                .font(.custom("JetBrainsMono-Bold", size: 8))
                        }
                        .foregroundStyle(Color.thryvePrimaryFixedDim)
                    }
                    .disabled(viewModel.isUploadingSelfie)
                    .accessibilityLabel("Take a selfie")
                }
            }
        }
        .fullScreenCover(isPresented: $viewModel.isShowingCamera) {
            SelfieCameraView(
                onCapture: { image in
                    guard let jpeg = SelfieImageProcessor.jpegData(from: image) else {
                        viewModel.cameraCancelled()
                        return
                    }
                    Task { await viewModel.confirmSelfie(jpeg) }
                },
                onCancel: { viewModel.cameraCancelled() }
            )
            .ignoresSafeArea()
        }
        .alert("Camera Access Off", isPresented: $viewModel.isShowingCameraDeniedAlert) {
            Button("Open iOS Settings") {
                if let url = URL(string: UIApplication.openSettingsURLString) {
                    UIApplication.shared.open(url)
                }
            }
            Button("Cancel", role: .cancel) {}
        } message: {
            Text("Allow Thryve to use the camera in iOS Settings to take a workout selfie.")
        }
        // Story 06-03, Criterion 1: the non-DONE-pill tap zone opens
        // Exercise Video Demo, CTA suppressed (`.todaysList` context).
        .navigationDestination(item: selectedExerciseBinding) { exercise in
            ExerciseDetailView(exercise: exercise, exerciseRepository: exerciseRepository, context: .todaysList)
        }
        // Story 06-05, Criterion 3.
        .navigationDestination(item: completionSummaryBinding) { summary in
            CompletionSummaryView(summary: summary)
        }
        // Story 17-02 — today's add / delete / edit / swap happen in the
        // date editor; this list reloads on coming back (`.task`).
        .navigationDestination(isPresented: $isShowingDateEditor) {
            if let datedPlanRepository {
                DatePlannerView(date: viewModel.dateString, datedPlanRepository: datedPlanRepository, exerciseRepository: exerciseRepository)
            }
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
            // The mockup's large cyan day title ("HEAVY PUSH DAY" there —
            // no per-day workout name exists, so it names the day instead).
            Text(heroTitle)
                .font(.thryveDisplayLarge)
                .tracking(0.96)
                .foregroundStyle(Color.thryvePrimaryFixedDim)
                .lineLimit(2)
                .minimumScaleFactor(0.7)
            Text(subtitle)
                .font(.thryveBodyMedium)
                .foregroundStyle(Color.thryveOnSurfaceVariant)

            if viewModel.isOneTime || (!viewModel.isReadOnly && datedPlanRepository != nil) {
                HStack(spacing: Spacing.sm) {
                    if viewModel.isOneTime { OneTimePlanBadge() }
                    Spacer()
                    if !viewModel.isReadOnly, datedPlanRepository != nil {
                        Button {
                            isShowingDateEditor = true
                        } label: {
                            Label("EDIT TODAY'S PLAN", systemImage: "square.and.pencil")
                                .font(.thryveLabelCaps)
                                .foregroundStyle(Color.thryvePrimaryFixedDim)
                        }
                        .buttonStyle(.plain)
                    }
                }
                .padding(.top, Spacing.xs)
            }

            selfieStatus
        }
    }

    // MARK: - Story 06-04: selfie status — nothing shown until one is taken
    // (Criterion 5).

    @ViewBuilder
    private var selfieStatus: some View {
        if viewModel.isUploadingSelfie {
            HStack(spacing: Spacing.xs) {
                ProgressView().tint(Color.thryvePrimaryContainer)
                Text("Saving selfie…")
                    .font(.thryveBodyMedium)
                    .foregroundStyle(Color.thryveOnSurfaceVariant)
            }
        } else if let error = viewModel.selfieErrorMessage {
            Text(error)
                .font(.thryveBodyMedium)
                .foregroundStyle(.red)
        } else if let urlString = viewModel.selfieUrl, let url = URL(string: urlString) {
            HStack(spacing: Spacing.sm) {
                AsyncImage(url: url) { image in
                    image.resizable().scaledToFill()
                } placeholder: {
                    Color.thryveSurfaceContainerHigh
                }
                .frame(width: 44, height: 44)
                .clipShape(RoundedRectangle(cornerRadius: 8))

                Text(viewModel.isReadOnly ? "Selfie from this day" : "Selfie saved — tap Selfie to replace it")
                    .font(.thryveBodyMedium)
                    .foregroundStyle(Color.thryveOnSurfaceVariant)
            }
        }
    }

    private var subtitle: String {
        let count = viewModel.exercises.count
        let exerciseWord = count == 1 ? "exercise" : "exercises"
        guard viewModel.isReadOnly, let date = viewModel.date else {
            return "It's \(viewModel.day.fullName.capitalized) — \(count) \(exerciseWord) on deck."
        }
        let dateText = date.formatted(.dateTime.weekday(.wide).month(.abbreviated).day())
        return viewModel.showsDoneStatus
            ? "\(dateText) — \(count) \(exerciseWord) planned. View only."
            : "\(dateText) — \(count) \(exerciseWord) coming up. View only."
    }

    /// Story 08-03 — which day this is, at a glance.
    private var heroTitle: String {
        guard viewModel.isReadOnly else { return "TODAY'S WORKOUT" }
        return viewModel.showsDoneStatus ? "PAST WORKOUT" : "UPCOMING WORKOUT"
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
                    },
                    isReadOnly: viewModel.isReadOnly,
                    showsDoneStatus: viewModel.showsDoneStatus
                )
            }
        }
    }
}
