import Foundation

/// The Refined Monolith Planner (`docs/spec/idea.md`). Viewing/selecting a
/// day (Story 05-01), adding an exercise (05-02), inline-editing its
/// Sets/Reps/Weight (05-03), and deleting an entry (05-04) are all
/// implemented here.
@Observable
@MainActor
final class PlannerViewModel {
    private let plannerRepository: PlannerRepository

    private(set) var selectedDay: DayOfWeek
    private(set) var exercises: [PlannerExercise] = []
    private(set) var isLoading = false

    // Story 14-01 — "Clone from…"
    private(set) var cloneSources: [CloneSource] = []
    private(set) var isLoadingCloneSources = false
    private(set) var cloneSourcesError: String?
    private(set) var isCloning = false
    private(set) var cloneMessage: String?
    private(set) var cloneError: String?

    init(plannerRepository: PlannerRepository, initialDay: DayOfWeek = .today) {
        self.plannerRepository = plannerRepository
        selectedDay = initialDay
    }

    func onAppear() async {
        await load(day: selectedDay)
    }

    /// Criterion 1: tapping a day highlights it and shows that day's
    /// exercises. A tap on the already-selected day is a no-op — nothing
    /// else in this story changes a day's plan out from under the user
    /// mid-visit, so there's nothing new to fetch.
    func selectDay(_ day: DayOfWeek) async {
        guard day != selectedDay else { return }
        selectedDay = day
        cloneMessage = nil
        cloneError = nil
        await load(day: day)
    }

    /// Story 05-03, Criterion 1/2: commits the inline editor's Sets/Reps/
    /// Weight for one card — replaces just that entry in place, leaving
    /// every other card's values untouched (Criterion 3). Fails silently
    /// (the card's own editor is responsible for its own error/retry UX,
    /// not this view model) — leaving the prior value visible on failure is
    /// preferable to a confusing partial update.
    func updateExercise(entryId: String, sets: Int, reps: Int, weight: Double?) async {
        guard let updated = try? await plannerRepository.updateExercise(day: selectedDay, entryId: entryId, sets: sets, reps: reps, weight: weight) else {
            return
        }
        guard let index = exercises.firstIndex(where: { $0.id == entryId }) else { return }
        exercises[index] = updated
    }

    /// Story 05-04, Criterion 1/2: removes the card immediately on success
    /// — a plain array removal, so the remaining entries keep their
    /// relative order for free. Fails silently, same reasoning as
    /// `updateExercise`: leaving the card in place on failure is less
    /// confusing than a UI that claims a delete succeeded when it didn't.
    func deleteExercise(entryId: String) async {
        do {
            try await plannerRepository.deleteExercise(day: selectedDay, entryId: entryId)
            exercises.removeAll { $0.id == entryId }
        } catch {
            // Fails silently — see doc comment above.
        }
    }

    /// Story 14-01, Criterion 1: the other six days with their exercise
    /// counts; days with none can't be picked.
    func loadCloneSources() async {
        isLoadingCloneSources = true
        cloneSourcesError = nil
        defer { isLoadingCloneSources = false }
        let others = DayOfWeek.allCases.filter { $0 != selectedDay }
        do {
            var sources: [CloneSource] = []
            for day in others {
                let plan = try await plannerRepository.fetchPlanner(day: day)
                sources.append(CloneSource(day: day, exerciseCount: plan.exercises.count))
            }
            cloneSources = sources
        } catch {
            cloneSources = []
            cloneSourcesError = "Couldn't load the other days."
            debugLog("Planner clone sources failed: \(error)")
        }
    }

    /// Story 14-01, Criteria 2/3: appends `source`'s exercises (server-side,
    /// skipping duplicates and hidden ones), shows the new list and the
    /// result line. On failure the day is unchanged.
    func cloneFrom(_ source: DayOfWeek) async {
        isCloning = true
        cloneMessage = nil
        cloneError = nil
        defer { isCloning = false }
        do {
            let result = try await plannerRepository.cloneFrom(day: selectedDay, sourceDay: source)
            exercises = result.exercises
            cloneMessage = result.message(source: source)
        } catch {
            cloneError = "Couldn't clone \(source.fullName.capitalized). The day is unchanged."
            debugLog("Planner clone failed: \(error)")
        }
    }

    private func load(day: DayOfWeek) async {
        isLoading = true
        defer { isLoading = false }
        exercises = (try? await plannerRepository.fetchPlanner(day: day))?.exercises ?? []
    }
}

/// Story 05-02: lets `ExerciseDetailView` (reached via the Planner's **+**)
/// check for/append a duplicate-free add without depending on this whole
/// view model's concrete type.
extension PlannerViewModel: PlannerAddTarget {
    var planLabel: String { selectedDay.fullName }
    var isSwapping: Bool { false }

    func isExerciseInPlan(_ exerciseId: String) -> Bool {
        exercises.contains { $0.exerciseId == exerciseId }
    }

    /// Appends locally on success — mirrors the backend's own append-at-end
    /// behavior, so re-fetching the day isn't needed for this to show up
    /// once the user navigates back to the Planner.
    func addExercise(_ exerciseId: String) async throws {
        let added = try await plannerRepository.addExercise(day: selectedDay, exerciseId: exerciseId)
        exercises.append(added)
    }
}
