import Foundation

/// The Icon-Anchored List (`docs/spec/idea.md`). Fetching/persisting the
/// list (`GET /habits`) was pulled forward from Story 03-04 into 03-01
/// itself — see `HabitRepository.fetchHabits`'s doc comment. The full row
/// styling (icon-bleed, `STREAK: N DAYS`, empty state) also landed early,
/// in `HabitsView`/`HabitRowCard`, per a user-supplied `docs/ui/HabbitList.html`
/// redesign. Only Criterion 5 (row tap → Edit Existing pre-filled) remains
/// Story 03-02's job.
@Observable
@MainActor
final class HabitsViewModel {
    private let habitRepository: HabitRepository

    private(set) var habits: [Habit] = []
    var isShowingCreateForm = false

    init(habitRepository: HabitRepository) {
        self.habitRepository = habitRepository
    }

    func onAppear() async {
        habits = (try? await habitRepository.fetchHabits()) ?? []
    }

    // MARK: - Story 17-03: recurring habits first, then the "One time" group

    var recurringHabits: [Habit] {
        habits.filter { $0.repeat != .once }
    }

    /// Soonest first. The server already leaves out one-time habits that
    /// are done or whose date has passed (Story 17-03, changed 2026-11-18).
    var oneTimeHabits: [Habit] {
        habits.filter { $0.repeat == .once }.sorted { ($0.date ?? "") < ($1.date ?? "") }
    }

    /// Story 19-01 — the list's groups: Daily, Supplements, Health, Other,
    /// then One time (soonest first).
    var groups: [HabitGrouping.Group] {
        HabitGrouping.groups(recurringHabits + oneTimeHabits)
    }

    func startCreatingHabit() {
        isShowingCreateForm = true
    }

    /// Appends immediately rather than re-fetching — the habit is already
    /// persisted server-side by the time `HabitFormViewModel.save()`
    /// returns, so a full re-fetch would just be a slower way to get the
    /// same result.
    func habitCreated(_ habit: Habit) {
        habits.append(habit)
        isShowingCreateForm = false
    }

    /// Story 03-02, Criterion 3: replaces in place (by id) — no need to
    /// dismiss anything here since edit mode is reached via
    /// `navigationDestination(for: Habit.self)`, which pops on its own via
    /// `HabitFormView`'s `dismiss()` call after a successful save.
    func habitUpdated(_ habit: Habit) {
        guard let index = habits.firstIndex(where: { $0.id == habit.id }) else { return }
        habits[index] = habit
    }

    /// Story 03-03, Criterion 3: the habit disappears from the list
    /// immediately after a confirmed delete.
    func habitDeleted(id: String) {
        habits.removeAll { $0.id == id }
    }
}
