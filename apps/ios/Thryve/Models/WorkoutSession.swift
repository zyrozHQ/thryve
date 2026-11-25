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
    /// Story 19-04 — a timed cardio entry and its readable summary.
    var kind: String? = nil
    var summary: String? = nil

    var isTimed: Bool { kind == "timed" }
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
    /// Story 06-04 — today's selfie as a short-lived signed URL, `nil`
    /// until one is taken. Defaulted so existing call sites needn't pass it.
    var selfieUrl: String? = nil
    /// Story 17-01 — `true` when this date's workout is its one-time plan.
    /// Optional so a backend without Epic 17 (no key at all) still decodes;
    /// read it through `isOneTimePlan`.
    var isOneTime: Bool? = nil

    var isOneTimePlan: Bool { isOneTime ?? false }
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

/// Mirrors backend `WorkoutSessionSummaryResponseDto` — one Workout Ledger
/// row (Story 07-01). `name` is server-derived from the session's own
/// calendar-date weekday ("Monday Workout"), not a real per-workout name —
/// see the backend DTO's own doc comment. `date`/`time` are plain strings
/// (not `Date`), same reasoning as `WorkoutCompletionSummary` omitting
/// `completedAt` — this app's `JSONDecoder` has never needed ISO8601 decoding.
struct WorkoutSessionSummary: Decodable, Identifiable, Hashable {
    let id: String
    let name: String
    let category: String
    let date: String
    let time: String
    let exerciseCount: Int
}

/// Mirrors backend `WorkoutSessionDetailResponseDto` — the Session Detail
/// screen (Story 07-02). Same shape as `WorkoutSessionSummary` plus
/// `selfieUrl`; kept as its own type rather than reusing that one since
/// they're genuinely different API contracts (the Ledger list never
/// includes the selfie).
struct WorkoutSessionDetail: Decodable, Identifiable, Hashable {
    let id: String
    let name: String
    let category: String
    let date: String
    let time: String
    let exerciseCount: Int
    let selfieUrl: String?
}

/// Mirrors backend `WorkoutDaySummaryResponseDto` — one day in the
/// Dashboard's Weekly Calendar Strip (Story 08-02). `date` is "YYYY-MM-DD",
/// matching every other date string this app already passes around
/// (`HabitRepository.fetchDueHabits`, etc.) rather than a `Date` needing
/// ISO8601 decoding.
struct WorkoutDaySummary: Decodable, Hashable {
    let date: String
    let isRestDay: Bool
    let isLogged: Bool
}

/// Story 06-04 — mirrors backend `SelfieUploadUrlResponseDto`.
struct SelfieUploadUrlResponse: Decodable {
    let uploadUrl: String
    let key: String
}

/// Story 06-04 — mirrors backend `SelfieResponseDto`. `selfieUrl` is a
/// short-lived signed URL (the bucket is private).
struct SelfieResponse: Decodable {
    let selfieUrl: String
}
