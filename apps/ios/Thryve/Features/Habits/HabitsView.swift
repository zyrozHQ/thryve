import SwiftUI

/// Habits tab home screen — the Icon-Anchored List. Port of
/// `docs/ui/HabbitList.html`'s full-bleed 180pt rows (`HabitRowCard`) and
/// bottom-right floating **+** button — except the mockup's colored
/// underline bar per row, deliberately dropped per
/// `docs/spec/spec.md#08--habits-tab-gap-closing` (see `HabitRowCard`'s doc
/// comment), and its header, which uses `LibraryView`'s plain wordmark-only
/// treatment instead (no bell/border) for cross-tab consistency. Adds an
/// empty state the mockup itself doesn't show, per that same spec
/// section's Flow D.1.
///
/// Row tap → Edit Existing (pre-filled) — Story 03-02.
struct HabitsView: View {
    let habitRepository: HabitRepository
    /// Story 10-01 — handed to each Edit Existing form so saves/deletes keep
    /// the phone's local reminders in sync.
    let reminderScheduler: HabitReminderScheduler
    let notificationPermissionRepository: NotificationPermissionRepository
    @State private var viewModel: HabitsViewModel

    init(habitRepository: HabitRepository, reminderScheduler: HabitReminderScheduler, notificationPermissionRepository: NotificationPermissionRepository) {
        self.habitRepository = habitRepository
        self.reminderScheduler = reminderScheduler
        self.notificationPermissionRepository = notificationPermissionRepository
        _viewModel = State(initialValue: HabitsViewModel(habitRepository: habitRepository))
    }

    var body: some View {
        NavigationStack {
            ZStack(alignment: .bottomTrailing) {
                VStack(spacing: 0) {
                    header

                    if viewModel.habits.isEmpty {
                        emptyState
                    } else {
                        ScrollView {
                            LazyVStack(spacing: 0) {
                                ForEach(Array(viewModel.recurringHabits.enumerated()), id: \.element.id) { index, habit in
                                    // Criterion 1: tapping a row opens Edit
                                    // Existing pre-filled.
                                    NavigationLink(value: habit) {
                                        HabitRowCard(habit: habit, alternate: index.isMultiple(of: 2))
                                    }
                                    .buttonStyle(.plain)
                                }

                                // Story 17-03 — upcoming one-time habits in
                                // their own group (done or past ones aren't sent).
                                if !viewModel.oneTimeHabits.isEmpty {
                                    Text("ONE TIME")
                                        .font(.thryveLabelCaps)
                                        .tracking(2)
                                        .foregroundStyle(Color.thryveOnSurfaceVariant)
                                        .frame(maxWidth: .infinity, alignment: .leading)
                                        .padding(.horizontal, Spacing.containerMargin)
                                        .padding(.top, Spacing.lg)
                                        .padding(.bottom, Spacing.sm)
                                    ForEach(Array(viewModel.oneTimeHabits.enumerated()), id: \.element.id) { index, habit in
                                        NavigationLink(value: habit) {
                                            HabitRowCard(habit: habit, alternate: index.isMultiple(of: 2))
                                        }
                                        .buttonStyle(.plain)
                                    }
                                }
                            }
                        }
                    }
                }
                .background(Color.thryveSurface)

                floatingAddButton
            }
            .toolbar(.hidden, for: .navigationBar)
            .task { await viewModel.onAppear() }
            .navigationDestination(isPresented: $viewModel.isShowingCreateForm) {
                HabitFormView(
                    viewModel: HabitFormViewModel(habitRepository: habitRepository, reminderScheduler: reminderScheduler, notificationPermissionRepository: notificationPermissionRepository),
                    onSaved: { habit in viewModel.habitCreated(habit) }
                )
            }
            .navigationDestination(for: Habit.self) { habit in
                HabitFormView(
                    viewModel: HabitFormViewModel(habitRepository: habitRepository, reminderScheduler: reminderScheduler, notificationPermissionRepository: notificationPermissionRepository, existingHabit: habit),
                    onSaved: { updated in viewModel.habitUpdated(updated) },
                    onDeleted: { viewModel.habitDeleted(id: habit.id) }
                )
            }
        }
    }

    // MARK: - Sticky header — matches `LibraryView`'s `topBar` exactly for
    // cross-tab consistency (no bell icon/border — despite both
    // `docs/ui/HabbitList.html` and `docs/ui/library.html` showing one,
    // `LibraryView` is this app's established header pattern and there's
    // no notifications feature yet to back a bell either way).

    private var header: some View {
        Text("ThryvE")
            .font(.thryveDisplayLarge)
            .tracking(2)
            .foregroundStyle(Color.thryvePrimaryFixedDim)
            .frame(maxWidth: .infinity)
            .frame(height: 64)
            .background(Color.thryveSurface)
    }

    // MARK: - Criterion 4 (Story 03-04): empty state pointing at +

    private var emptyState: some View {
        VStack(spacing: Spacing.sm) {
            Spacer()
            Image(systemName: "checkmark.circle")
                .font(.system(size: 40))
                .foregroundStyle(Color.thryveOutline)
            Text("No habits yet")
                .font(.thryveHeadlineMedium)
                .foregroundStyle(Color.thryveOnSurface)
            Text("Tap + to create your first one")
                .font(.thryveBodyMedium)
                .foregroundStyle(Color.thryveOnSurfaceVariant)
            Spacer()
        }
        .frame(maxWidth: .infinity, maxHeight: .infinity)
    }

    // MARK: - Criterion 1: the list's + button opens a blank create-mode form

    private var floatingAddButton: some View {
        Button {
            viewModel.startCreatingHabit()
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
        .padding(.trailing, Spacing.lg)
        .padding(.bottom, Spacing.xl)
    }
}
