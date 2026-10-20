import Foundation

/// Library tab home screen (Story 02-02) — search bar + 20 `body_parts`
/// filter chips + a paginated list. `selectedBodyPart == nil` means "All"
/// (the default, per docs/spec/spec.md#09) — the backend contract has no
/// literal "All" value, just an omitted filter.
@Observable
@MainActor
final class LibraryViewModel {
    /// The 20 `body_parts` categories with actual exercises — matches
    /// `apps/backend/src/modules/exercises/dto/list-exercises-query.dto.ts`'s
    /// `BODY_PART_CATEGORIES` exactly (order matters: this is the chip row's
    /// display order).
    static let bodyPartCategories = [
        "Chest", "Back", "Shoulders", "Upper Arms", "Forearms", "Biceps", "Triceps",
        "Thighs", "Quadriceps", "Hamstrings", "Calves", "Hips", "Waist", "Cardio", "Neck",
        // Story 16-03 — added with Lyfta's library.
        "Plyometrics", "Weightlifting", "Yoga", "Full body", "Stretching",
    ]

    private let exerciseRepository: ExerciseRepository
    private let pageSize: Int

    private(set) var selectedBodyPart: String?
    private(set) var searchText = ""
    private(set) var exercises: [Exercise] = []
    private(set) var isLoading = false
    private(set) var errorMessage: String?
    private(set) var pagination: APIPaginationMeta?

    private var currentPage = 1

    init(exerciseRepository: ExerciseRepository, pageSize: Int = 20) {
        self.exerciseRepository = exerciseRepository
        self.pageSize = pageSize
    }

    func onAppear() async {
        await reload()
    }

    /// Pass `nil` to select "All".
    func selectBodyPart(_ bodyPart: String?) async {
        selectedBodyPart = bodyPart
        await reload()
    }

    func search(_ text: String) async {
        searchText = text
        await reload()
    }

    /// Called from the list row's `.task`/`.onAppear` — advances to the
    /// next page only when `currentItem` is the last loaded row and more
    /// pages actually remain (Criterion 4: paginated, not a full-list load).
    func loadNextPageIfNeeded(currentItem: Exercise) async {
        guard let pagination, currentPage < pagination.totalPages else { return }
        guard exercises.last?.id == currentItem.id else { return }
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
            let result = try await exerciseRepository.fetchExercises(
                bodyPart: selectedBodyPart,
                search: searchText.isEmpty ? nil : searchText,
                page: currentPage,
                limit: pageSize
            )
            exercises = reset ? result.items : exercises + result.items
            pagination = result.pagination
        } catch {
            errorMessage = (error as? LocalizedError)?.errorDescription ?? "Failed to load exercises."
        }
        isLoading = false
    }
}
