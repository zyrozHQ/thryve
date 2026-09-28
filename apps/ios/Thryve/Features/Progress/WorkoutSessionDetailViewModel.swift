import Foundation

/// Story 07-02 — a fixed, read-only recap of one logged session. No
/// edit/delete affordance exists anywhere in this screen's state (Criterion
/// 3) — there's simply nothing here that mutates.
@Observable
@MainActor
final class WorkoutSessionDetailViewModel {
    private let workoutSessionRepository: WorkoutSessionRepository
    let sessionId: String

    private(set) var detail: WorkoutSessionDetail?
    private(set) var isLoading = false
    private(set) var errorMessage: String?

    init(sessionId: String, workoutSessionRepository: WorkoutSessionRepository) {
        self.sessionId = sessionId
        self.workoutSessionRepository = workoutSessionRepository
    }

    func onAppear() async {
        isLoading = true
        errorMessage = nil
        do {
            detail = try await workoutSessionRepository.fetchSessionDetail(id: sessionId)
        } catch {
            errorMessage = (error as? LocalizedError)?.errorDescription ?? "Failed to load this workout."
        }
        isLoading = false
    }
}
