import Foundation

/// What `ExerciseDetailView`'s add CTA needs from whichever Planner day
/// screen pushed the Library that led here (Story 05-02) — narrower than
/// depending on the concrete `PlannerViewModel` type, and easy to fake in
/// tests. `PlannerViewModel` conforms to this directly.
@MainActor
protocol PlannerAddTarget: AnyObject {
    var selectedDay: DayOfWeek { get }
    func isExerciseInPlan(_ exerciseId: String) -> Bool
    /// Performs the actual `POST` and appends the result locally on
    /// success — the one call this flow needs from whichever Planner
    /// screen initiated the add.
    func addExercise(_ exerciseId: String) async throws
}

/// What screen pushed the shared Exercise Library / Exercise Video Demo
/// pair — drives the add CTA's context-sensitive copy (`docs/spec/idea.md`).
enum ExerciseDetailContext {
    case libraryTab
    case plannerDay(PlannerAddTarget)
    /// Story 06-03 — the exercise is already part of today's workout, so
    /// the add CTA is suppressed entirely (not just disabled).
    case todaysList
}
