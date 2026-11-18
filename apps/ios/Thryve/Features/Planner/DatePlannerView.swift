import SwiftUI

/// Story 17-02 — the date editor: the Planner's card layout for one calendar
/// date. Reached from the Dashboard's "PLAN" (today or a future day on the
/// week strip) and Today's list "EDIT TODAY'S PLAN". The first change to a
/// date without a one-time plan makes one (copied from the weekday plan).
/// Pushed with the system navigation bar, like `TodayExerciseListView`.
struct DatePlannerView: View {
    @State private var viewModel: DatePlannerViewModel
    private let exerciseRepository: ExerciseRepository

    @State private var isShowingLibrary = false
    @State private var isConfirmingReset = false
    @State private var isShowingMovePicker = false
    @State private var moveTarget = Date()
    @State private var deletingEntry: PlannerExercise?
    @State private var isShowingMakeRecurring = false
    @State private var recurringDay: DayOfWeek = .mon

    init(date: String, datedPlanRepository: DatedPlanRepository, exerciseRepository: ExerciseRepository) {
        _viewModel = State(initialValue: DatePlannerViewModel(date: date, repository: datedPlanRepository))
        self.exerciseRepository = exerciseRepository
    }

    var body: some View {
        ZStack(alignment: .bottomTrailing) {
            ScrollView {
                VStack(alignment: .leading, spacing: Spacing.lg) {
                    header
                    if let info = viewModel.infoMessage {
                        Text(info)
                            .font(.thryveBodyMedium)
                            .foregroundStyle(Color.thryvePrimaryFixedDim)
                    }
                    if let error = viewModel.errorMessage {
                        Text(error)
                            .font(.thryveBodyMedium)
                            .foregroundStyle(.red)
                    }
                    if viewModel.exercises.isEmpty && !viewModel.isLoading {
                        emptyState
                    } else {
                        ForEach(Array(viewModel.exercises.enumerated()), id: \.element.id) { offset, exercise in
                            PlannerExerciseCard(
                                exercise: exercise,
                                index: offset + 1,
                                onUpdate: { sets, reps, weight in
                                    Task { await viewModel.updateExercise(entryId: exercise.id, sets: sets, reps: reps, weight: weight) }
                                },
                                onDelete: { deletingEntry = exercise },
                                onSwap: {
                                    viewModel.beginSwap(entryId: exercise.id)
                                    isShowingLibrary = true
                                }
                            )
                        }
                    }
                }
                .padding(Spacing.containerMargin)
                .padding(.bottom, 96)
            }

            addButton
        }
        .background(Color.thryveSurface)
        .navigationBarTitleDisplayMode(.inline)
        .toolbar {
            ToolbarItem(placement: .principal) {
                Text("PLAN \(viewModel.planLabel)")
                    .font(.thryveHeadlineMedium)
                    .tracking(1.2)
                    .foregroundStyle(Color.thryveOnSurface)
            }
            ToolbarItem(placement: .topBarTrailing) {
                if viewModel.isOneTime {
                    Menu {
                        Button("Make it recurring…", systemImage: "repeat") {
                            recurringDay = viewModel.weekday ?? .mon
                            isShowingMakeRecurring = true
                        }
                        Button("Move to…", systemImage: "calendar") {
                            moveTarget = Date()
                            isShowingMovePicker = true
                        }
                        Button("Reset to weekly plan", systemImage: "arrow.uturn.backward", role: .destructive) {
                            isConfirmingReset = true
                        }
                    } label: {
                        Image(systemName: "ellipsis.circle")
                            .foregroundStyle(Color.thryvePrimaryFixedDim)
                    }
                    .accessibilityLabel("Plan options")
                }
            }
        }
        // Back from the Library without choosing: drop a pending swap.
        .onAppear { viewModel.cancelSwap() }
        .task { await viewModel.onAppear() }
        .navigationDestination(isPresented: $isShowingLibrary) {
            LibraryView(exerciseRepository: exerciseRepository, context: .plannerDay(viewModel))
        }
        .confirmationDialog("Reset to the weekly plan?", isPresented: $isConfirmingReset, titleVisibility: .visible) {
            Button("Reset", role: .destructive) {
                Task { await viewModel.resetToWeekly() }
            }
        } message: {
            Text("This day's own plan is removed and it shows the weekly plan again.")
        }
        .confirmationDialog("Delete \(deletingEntry?.name ?? "this exercise")?", isPresented: deletingBinding, titleVisibility: .visible) {
            Button("Delete", role: .destructive) {
                if let entry = deletingEntry {
                    Task { await viewModel.deleteExercise(entryId: entry.id) }
                }
                deletingEntry = nil
            }
        }
        .sheet(isPresented: $isShowingMovePicker) {
            moveSheet
        }
        .sheet(isPresented: $isShowingMakeRecurring) {
            makeRecurringSheet
        }
    }

    private var deletingBinding: Binding<Bool> {
        Binding(get: { deletingEntry != nil }, set: { if !$0 { deletingEntry = nil } })
    }

    private var header: some View {
        HStack(spacing: Spacing.sm) {
            if viewModel.isOneTime {
                OneTimePlanBadge()
            } else {
                Text("WEEKLY PLAN")
                    .font(.thryveLabelCaps)
                    .foregroundStyle(Color.thryveOnSurfaceVariant)
            }
            Spacer()
        }
    }

    private var emptyState: some View {
        VStack(spacing: Spacing.sm) {
            Image(systemName: "moon.zzz")
                .font(.system(size: 36))
                .foregroundStyle(Color.thryveOutline)
            Text("Rest day")
                .font(.thryveHeadlineMedium)
                .foregroundStyle(Color.thryveOnSurface)
            Text("Add an exercise to train on this day.")
                .font(.thryveBodyMedium)
                .foregroundStyle(Color.thryveOnSurfaceVariant)
        }
        .frame(maxWidth: .infinity)
        .padding(.vertical, Spacing.xl)
    }

    private var addButton: some View {
        Button {
            viewModel.cancelSwap()
            isShowingLibrary = true
        } label: {
            Image(systemName: "plus")
                .font(.system(size: 26, weight: .semibold))
                .foregroundStyle(Color.thryveOnPrimary)
                .frame(width: 64, height: 64)
                .background(Color.thryvePrimaryContainer)
                .clipShape(Circle())
                .shadow(color: Color.thryvePrimaryContainer.opacity(0.5), radius: 16, y: 8)
        }
        .buttonStyle(.plain)
        .accessibilityLabel("Add exercise")
        .padding(.trailing, Spacing.lg)
        .padding(.bottom, Spacing.xl)
    }

    // Story 17-04 — Make it recurring: pick a weekday, then Replace or Add.
    private var makeRecurringSheet: some View {
        NavigationStack {
            VStack(alignment: .leading, spacing: Spacing.lg) {
                Text("Copy this day's exercises into a weekday's weekly plan. This day keeps its own plan.")
                    .font(.thryveBodyMedium)
                    .foregroundStyle(Color.thryveOnSurfaceVariant)

                Picker("Weekday", selection: $recurringDay) {
                    ForEach(DayOfWeek.allCases) { day in
                        Text(day.abbreviation).tag(day)
                    }
                }
                .pickerStyle(.segmented)

                recurringButton(title: "ADD TO \(recurringDay.fullName)", detail: "Append to its plan, skipping exercises it already has.", mode: .add)
                recurringButton(title: "REPLACE \(recurringDay.fullName)", detail: "Its plan becomes a copy of this list. Every \(recurringDay.fullName.capitalized) without its own one-time plan changes, today included if it's a \(recurringDay.fullName.capitalized).", mode: .replace)

                Spacer()
            }
            .padding(Spacing.containerMargin)
            .background(Color.thryveSurface)
            .navigationTitle("Make it recurring")
            .navigationBarTitleDisplayMode(.inline)
            .toolbar {
                ToolbarItem(placement: .cancellationAction) {
                    Button("Cancel") { isShowingMakeRecurring = false }
                }
            }
        }
        .presentationDetents([.medium, .large])
    }

    private func recurringButton(title: String, detail: String, mode: MakeRecurringMode) -> some View {
        Button {
            Task {
                if await viewModel.makeRecurring(day: recurringDay, mode: mode) { isShowingMakeRecurring = false }
            }
        } label: {
            VStack(alignment: .leading, spacing: Spacing.xs) {
                Text(title)
                    .font(.thryveHeadlineMedium)
                    .foregroundStyle(mode == .replace ? Color.thryveOnSurface : Color.thryveOnPrimary)
                Text(detail)
                    .font(.thryveBodyMedium)
                    .foregroundStyle(mode == .replace ? Color.thryveOnSurfaceVariant : Color.thryveOnPrimary.opacity(0.8))
                    .multilineTextAlignment(.leading)
            }
            .frame(maxWidth: .infinity, alignment: .leading)
            .padding(Spacing.md)
            .background(mode == .replace ? Color.thryveSurfaceContainer : Color.thryvePrimaryContainer)
            .clipShape(RoundedRectangle(cornerRadius: 8))
        }
        .buttonStyle(.plain)
    }

    // Criterion 4 — Move to…: today or a later date.
    private var moveSheet: some View {
        NavigationStack {
            VStack(spacing: Spacing.lg) {
                DatePicker("Move to", selection: $moveTarget, in: Calendar.current.startOfDay(for: Date())..., displayedComponents: .date)
                    .datePickerStyle(.graphical)
                    .tint(Color.thryvePrimaryFixedDim)
                Text("If that day already has its own plan, it's replaced. \(viewModel.planLabel) goes back to its weekly plan.")
                    .font(.thryveBodyMedium)
                    .foregroundStyle(Color.thryveOnSurfaceVariant)
                Spacer()
            }
            .padding(Spacing.containerMargin)
            .background(Color.thryveSurface)
            .toolbar {
                ToolbarItem(placement: .cancellationAction) {
                    Button("Cancel") { isShowingMovePicker = false }
                }
                ToolbarItem(placement: .confirmationAction) {
                    Button("Move") {
                        Task {
                            if await viewModel.move(to: moveTarget) { isShowingMovePicker = false }
                        }
                    }
                }
            }
        }
        .presentationDetents([.large])
    }
}
