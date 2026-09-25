import Foundation

/// Mirrors backend `TodayWorkoutExerciseResponseDto`. Story 06-02 added
/// `isDone`; everything else mirrors `PlannerExercise` (same underlying
/// Planner entry, just resolved alongside today's completion state).
struct TodayWorkoutExercise: Decodable, Identifiable, Hashable {
    let id: String
    let exerciseId: String
    let name: String
    let imageUrl: String?
    let sets: Int
    let reps: Int
    let weight: Double?
    let isDone: Bool
}

/// Mirrors backend `TodayWorkoutSessionResponseDto`. No "workout name"/
/// "category" fields — `docs/spec/idea.md`'s "HEAVY PUSH DAY"/"STRENGTH"
/// mockup copy has no real backing data anywhere in this app's model (the
/// Planner has no name/category concept for a day's plan, only an ordered
/// exercise list), so neither is fabricated here. See the backend DTO's
/// own doc comment and Story 06-01's workflow log for the full reasoning
/// and the flag for product to weigh in on.
struct TodayWorkoutSession: Decodable, Equatable {
    let day: DayOfWeek
    let isRestDay: Bool
    let exercises: [TodayWorkoutExercise]
}

/// Mirrors backend `UpdateWorkoutSessionExerciseDto` — the
/// `PATCH /workout-sessions/today/exercises/:exerciseId` body (Story 06-02).
struct SetWorkoutExerciseDoneRequest: Encodable {
    let isDone: Bool
}

/// Mirrors backend `CompletionSummaryResponseDto` — the
/// `POST /workout-sessions/today/complete` response (Story 06-05).
/// `selfieUrl` is always `nil` until Story 06-04 unblocks (no Cloudflare R2
/// credentials configured yet) — modeled now so the Completion Summary
/// screen's "omit if none" branch is already correct and won't need
/// revisiting once a real selfie can exist.
struct WorkoutCompletionSummary: Decodable, Hashable {
    let exerciseCount: Int
    let selfieUrl: String?
}
