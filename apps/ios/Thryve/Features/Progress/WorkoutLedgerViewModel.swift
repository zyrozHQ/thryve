import Foundation

/// Story 07-01 — Workout Ledger / History. Explicit "LOAD PREVIOUS LOGS"
/// pagination (Criterion 4), not infinite scroll — `loadMore()` is only
/// ever called from a button tap, never from a row's `.task`/`.onAppear`
/// the way `LibraryViewModel.loadNextPageIfNeeded` is.
@Observable
@MainActor
final class WorkoutLedgerViewModel {
    private let workoutSessionRepository: WorkoutSessionRepository
    private let pageSize: Int

    private(set) var searchText = ""
    private(set) var selectedRange: WorkoutLedgerDateRange = .last30Days
    private(set) var sessions: [WorkoutSessionSummary] = []
    private(set) var isLoading = false
    private(set) var errorMessage: String?
    private(set) var pagination: APIPaginationMeta?

    private var currentPage = 1

    init(workoutSessionRepository: WorkoutSessionRepository, pageSize: Int = 20) {
        self.workoutSessionRepository = workoutSessionRepository
        self.pageSize = pageSize
    }

    var hasMorePages: Bool {
        guard let pagination else { return false }
        return currentPage < pagination.totalPages
    }

    func onAppear() async {
        await reload()
    }

    func search(_ text: String) async {
        searchText = text
        await reload()
    }

    func selectRange(_ range: WorkoutLedgerDateRange) async {
        selectedRange = range
        await reload()
    }

    func loadMore() async {
        guard hasMorePages, !isLoading else { return }
        currentPage += 1
        await loadPage(reset: false)
    }

    private func reload() async {
        currentPage = 1
        await loadPage(reset: true)
    }

    private func loadPage(reset: Bool) async {
        isLoading = true
        errorMessage = nil
        do {
            let result = try await workoutSessionRepository.fetchLedger(
                search: searchText.isEmpty ? nil : searchText,
                from: selectedRange.fromDateString(),
                to: nil,
                page: currentPage,
                limit: pageSize
            )
            sessions = reset ? result.items : sessions + result.items
            pagination = result.pagination
        } catch {
            errorMessage = (error as? LocalizedError)?.errorDescription ?? "Failed to load workout history."
        }
        isLoading = false
    }
}
