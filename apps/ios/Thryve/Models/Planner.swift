import Foundation

/// Mirrors backend `PlannerEntryResponseDto`. The "Ex 01"/"Ex 02" index
/// badge (`docs/spec/idea.md`) is the entry's 1-based position in the
/// array, computed by the view — never stored/sent by the backend.
///
/// `id` (Story 05-03) is this specific planner row's own id — distinct from
/// `exerciseId`, which identifies the exercise catalog item it points at.
/// Needed once entries became individually addressable for inline-edit/
/// delete (`PATCH`/`DELETE /planner/:day/exercises/:entryId`).
struct PlannerExercise: Decodable, Identifiable, Hashable {
    let id: String
    let exerciseId: String
    let name: String
    let imageUrl: String?
    let sets: Int
    let reps: Int
    let weight: Double?
    /// Story 19-04 — "timed" for cardio; nil from an older backend (= sets).
    var kind: String? = nil
    /// Story 19-04 — "40 min · 5.5 km/h · 6% incline · Zone 2".
    var summary: String? = nil

    var isTimed: Bool { kind == "timed" }
}

/// Mirrors backend `PlannerDayResponseDto`.
struct PlannerDay: Decodable {
    let day: DayOfWeek
    let exercises: [PlannerExercise]
}

/// Mirrors backend `AddPlannerExerciseDto` — the `POST /planner/:day/exercises`
/// body (Story 05-02).
struct AddPlannerExerciseRequest: Encodable {
    let exerciseId: String
}

/// Mirrors backend `UpdatePlannerExerciseDto` — the
/// `PATCH /planner/:day/exercises/:entryId` body (Story 05-03). `weight`
/// omits itself from the encoded JSON entirely when `nil` (Swift's default
/// `Encodable` synthesis for an `Optional` property), matching the
/// backend's partial-update ("only patches fields present") semantics.
struct UpdatePlannerExerciseRequest: Encodable {
    let sets: Int
    let reps: Int
    let weight: Double?
}

/// Story 17-01/17-02 — mirrors backend `DatedPlanResponseDto`: the plan that
/// applies to one calendar date. `isOneTime` is `true` for the date's own
/// one-time plan, `false` when it's the weekday's weekly plan. `date` is
/// "YYYY-MM-DD".
struct DatedPlan: Decodable, Equatable {
    let date: String
    let day: DayOfWeek
    let isOneTime: Bool
    let exercises: [PlannerExercise]
}

/// Story 17-02 — `POST /planner/dates/:date/move` body.
struct MoveDatedPlanRequest: Encodable {
    let to: String
}

/// Story 17-04 — how a one-time plan goes into a weekday's plan.
enum MakeRecurringMode: String, Encodable {
    /// The weekday's plan becomes a copy of the date's list.
    case replace
    /// Appended, skipping exercises the weekday already has.
    case add
}

/// Story 17-04 — `POST /planner/dates/:date/make-recurring` body.
struct MakeRecurringRequest: Encodable {
    let day: DayOfWeek
    let mode: MakeRecurringMode
}

/// Story 17-04 — mirrors backend `MakeRecurringResponseDto`.
struct MakeRecurringResult: Decodable, Equatable {
    let day: DayOfWeek
    let copied: Int
    let skipped: Int
}

/// Story 14-01 — `POST /planner/:day/clone-from/:sourceDay`: the target day
/// after the clone, plus what was copied and what was skipped.
struct CloneDayResult: Decodable, Equatable {
    let day: DayOfWeek
    let exercises: [PlannerExercise]
    let copied: Int
    let skippedDuplicates: Int
    let skippedHidden: Int

    /// The result line from `docs/spec/spec.md#14-01` (same wording as the
    /// admin's `cloneResultMessage`).
    func message(source: DayOfWeek) -> String {
        let sourceName = source.fullName.capitalized
        let targetName = day.fullName.capitalized
        if copied == 0 && skippedHidden == 0 {
            return skippedDuplicates > 0
                ? "Nothing to copy — \(targetName) already has all of \(sourceName)'s exercises."
                : "Nothing to copy — \(sourceName) has no exercises."
        }
        var parts = [copied > 0 ? "Copied \(Self.plural(copied, "exercise")) from \(sourceName)" : "Nothing to copy from \(sourceName)"]
        if skippedDuplicates > 0 { parts.append("\(skippedDuplicates) already in \(targetName) \(Self.was(skippedDuplicates)) skipped") }
        if skippedHidden > 0 { parts.append("\(Self.plural(skippedHidden, "hidden exercise")) \(Self.was(skippedHidden)) skipped") }
        return parts.joined(separator: " · ")
    }

    private static func plural(_ n: Int, _ word: String) -> String { "\(n) \(word)\(n == 1 ? "" : "s")" }
    private static func was(_ n: Int) -> String { n == 1 ? "was" : "were" }
}

/// Story 14-01 — one row of the "Clone from…" picker.
struct CloneSource: Equatable, Identifiable {
    let day: DayOfWeek
    let exerciseCount: Int
    var id: DayOfWeek { day }
    var canClone: Bool { exerciseCount > 0 }
}
