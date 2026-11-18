import Foundation

/// Story 17-02 — the date editor: the workout for one calendar date (its
/// one-time plan, or its weekday's weekly plan until the first change).
/// Add / inline edit / delete / swap, Reset to weekly plan and Move to….
/// The server turns the first change into a one-time plan (copy-on-first-
/// write), so every successful write marks `isOneTime`.
@Observable
@MainActor
final class DatePlannerViewModel {
    private let repository: DatedPlanRepository

    /// "YYYY-MM-DD".
    let date: String
    private(set) var exercises: [PlannerExercise] = []
    private(set) var isOneTime = false
    private(set) var isLoading = false
    private(set) var errorMessage: String?
    /// Story 17-04 — the result of Make it recurring ("Copied 2 exercises …").
    private(set) var infoMessage: String?
    /// The date's own weekday (from the server) — Make it recurring's default target.
    private(set) var weekday: DayOfWeek?
    /// Set while the Library is open to swap one entry (Epic 15's swap).
    private(set) var swappingEntryId: String?

    init(date: String, repository: DatedPlanRepository) {
        self.date = date
        self.repository = repository
    }

    /// "MON 23 NOV" — the header title and the Library CTA's "ADD TO …".
    var planLabel: String {
        guard let parsed = Self.dateFormatter.date(from: date) else { return date }
        return Self.labelFormatter.string(from: parsed).uppercased()
    }

    var isSwapping: Bool { swappingEntryId != nil }

    func onAppear() async {
        await load()
    }

    func clearError() {
        errorMessage = nil
    }

    /// Story 17-04 — copies this date's one-time plan into `day`'s weekly
    /// plan. `true` on success, with `infoMessage` saying what was copied.
    func makeRecurring(day: DayOfWeek, mode: MakeRecurringMode) async -> Bool {
        infoMessage = nil
        do {
            let result = try await repository.makeRecurring(date: date, day: day, mode: mode)
            let noun = result.copied == 1 ? "exercise" : "exercises"
            var message = "Copied \(result.copied) \(noun) to \(result.day.fullName)'s plan"
            if result.skipped > 0 { message += " · skipped \(result.skipped) (already there or hidden)" }
            infoMessage = message
            errorMessage = nil
            return true
        } catch {
            errorMessage = "Couldn't make this plan recurring. Try again."
            return false
        }
    }

    func updateExercise(entryId: String, sets: Int, reps: Int, weight: Double?) async {
        do {
            let updated = try await repository.updateExercise(date: date, entryId: entryId, sets: sets, reps: reps, weight: weight)
            if let index = exercises.firstIndex(where: { $0.id == entryId }) { exercises[index] = updated }
            isOneTime = true
        } catch {
            errorMessage = "Couldn't save the change. Try again."
        }
    }

    func deleteExercise(entryId: String) async {
        do {
            try await repository.deleteExercise(date: date, entryId: entryId)
            exercises.removeAll { $0.id == entryId }
            isOneTime = true
        } catch {
            errorMessage = "Couldn't delete the exercise. Try again."
        }
    }

    func beginSwap(entryId: String) {
        swappingEntryId = entryId
    }

    func cancelSwap() {
        swappingEntryId = nil
    }

    /// Criterion 3 — back to the weekday's plan.
    func resetToWeekly() async {
        do {
            try await repository.resetToWeekly(date: date)
            await load()
        } catch {
            errorMessage = "Couldn't reset to the weekly plan. Try again."
        }
    }

    /// Criterion 4 — moves this date's one-time plan to `target`; this date
    /// goes back to its weekday plan. `true` on success.
    func move(to target: Date) async -> Bool {
        do {
            _ = try await repository.movePlan(from: date, to: Self.dateFormatter.string(from: target))
            await load()
            return true
        } catch {
            errorMessage = "Couldn't move the plan. Pick today or a later date."
            return false
        }
    }

    private func load() async {
        isLoading = true
        defer { isLoading = false }
        do {
            let plan = try await repository.fetchPlan(date: date)
            exercises = plan.exercises
            isOneTime = plan.isOneTime
            weekday = plan.day
            errorMessage = nil
        } catch {
            errorMessage = "Couldn't load this day's plan."
        }
    }

    static let dateFormatter: DateFormatter = {
        let formatter = DateFormatter()
        formatter.dateFormat = "yyyy-MM-dd"
        formatter.locale = Locale(identifier: "en_US_POSIX")
        formatter.timeZone = .current
        return formatter
    }()

    private static let labelFormatter: DateFormatter = {
        let formatter = DateFormatter()
        formatter.dateFormat = "EEE d MMM"
        formatter.locale = Locale(identifier: "en_US_POSIX")
        formatter.timeZone = .current
        return formatter
    }()
}

/// The Library's add CTA reaches this editor through `PlannerAddTarget`. In
/// swap mode the same CTA swaps the chosen exercise into the entry instead.
extension DatePlannerViewModel: PlannerAddTarget {
    func isExerciseInPlan(_ exerciseId: String) -> Bool {
        exercises.contains { $0.exerciseId == exerciseId }
    }

    func addExercise(_ exerciseId: String) async throws {
        if let entryId = swappingEntryId {
            let swapped = try await repository.swapExercise(date: date, entryId: entryId, exerciseId: exerciseId)
            if let index = exercises.firstIndex(where: { $0.id == entryId }) { exercises[index] = swapped }
            swappingEntryId = nil
        } else {
            exercises.append(try await repository.addExercise(date: date, exerciseId: exerciseId))
        }
        isOneTime = true
    }
}
