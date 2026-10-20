import Foundation

/// Mirrors backend `ExerciseResponseDto` — `relatedExercises` is
/// deliberately never sent by the backend (Story 02-02's Criterion 6), so
/// there's no field for it here either.
struct Exercise: Decodable, Identifiable, Hashable {
    let id: String
    let name: String
    let imageUrl: String?
    let videoUrl: String?
    let equipments: [String]
    let bodyParts: [String]
    let exerciseType: String
    let targetMuscles: [String]?
    let synergistMuscles: [String]?
    let sortPriority: Int
    /// Story 16-05 — only on `GET /exercises/:id`, never on list rows, so
    /// these are nil on an exercise that came from a list.
    var instructions: [String]? = nil
    var tips: [String]? = nil
    var overview: String? = nil
}
