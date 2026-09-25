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
