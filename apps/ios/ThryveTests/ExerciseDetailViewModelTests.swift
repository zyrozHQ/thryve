import XCTest
@testable import Thryve

/// Story 02-03's Testing Task: all 4 content-presence permutations
/// (video+muscles, video-only, muscles-only, neither), plus the related-
/// exercises section (user follow-up).
final class ExerciseDetailViewModelTests: XCTestCase {
    private final class FakeExerciseRepository: ExerciseRepository {
        var relatedExercisesToReturn: [Exercise] = []
        var shouldThrow = false

        func fetchExercises(bodyPart: String?, search: String?, page: Int, limit: Int) async throws -> (items: [Exercise], pagination: APIPaginationMeta) {
            (items: [], pagination: APIPaginationMeta(totalItems: 0, itemsPerPage: limit, totalPages: 0, currentPage: page))
        }

        func fetchRelatedExercises(id: String) async throws -> [Exercise] {
            if shouldThrow { throw APIClientError.invalidResponse }
            return relatedExercisesToReturn
        }
    }

    private func makeExercise(id: String = "1", imageUrl: String? = nil, videoUrl: String?, targetMuscles: [String]?) -> Exercise {
        Exercise(
            id: id,
            name: "Test Exercise",
            imageUrl: imageUrl,
            videoUrl: videoUrl,
            equipments: ["Body weight"],
            bodyParts: ["Chest"],
            exerciseType: "weight_reps",
            targetMuscles: targetMuscles,
            synergistMuscles: nil,
            sortPriority: 0
        )
    }

    @MainActor
    func testVideoAndTargetMusclesBothPresent() {
        let viewModel = ExerciseDetailViewModel(
            exercise: makeExercise(videoUrl: "https://example.com/v.mp4", targetMuscles: ["Pectoralis Major"]),
            exerciseRepository: FakeExerciseRepository()
        )

        XCTAssertTrue(viewModel.hasVideo)
        XCTAssertTrue(viewModel.hasTargetMuscles)
        XCTAssertNotNil(viewModel.videoURL)
    }

    @MainActor
    func testVideoOnlyNoTargetMuscles() {
        let viewModel = ExerciseDetailViewModel(
            exercise: makeExercise(videoUrl: "https://example.com/v.mp4", targetMuscles: nil),
            exerciseRepository: FakeExerciseRepository()
        )

        XCTAssertTrue(viewModel.hasVideo)
        XCTAssertFalse(viewModel.hasTargetMuscles)
    }

    @MainActor
    func testTargetMusclesOnlyNoVideo() {
        let viewModel = ExerciseDetailViewModel(
            exercise: makeExercise(videoUrl: nil, targetMuscles: ["Pectoralis Major"]),
            exerciseRepository: FakeExerciseRepository()
        )

        XCTAssertFalse(viewModel.hasVideo)
        XCTAssertNil(viewModel.videoURL)
        XCTAssertTrue(viewModel.hasTargetMuscles)
    }

    @MainActor
    func testNeitherVideoNorTargetMuscles() {
        let viewModel = ExerciseDetailViewModel(
            exercise: makeExercise(videoUrl: nil, targetMuscles: nil),
            exerciseRepository: FakeExerciseRepository()
        )

        XCTAssertFalse(viewModel.hasVideo)
        XCTAssertFalse(viewModel.hasTargetMuscles)
    }

    @MainActor
    func testEmptyTargetMusclesArrayCountsAsAbsent() {
        let viewModel = ExerciseDetailViewModel(
            exercise: makeExercise(videoUrl: nil, targetMuscles: []),
            exerciseRepository: FakeExerciseRepository()
        )

        XCTAssertFalse(viewModel.hasTargetMuscles)
    }

    @MainActor
    func testLoadRelatedExercisesPopulatesFromRepository() async {
        let repository = FakeExerciseRepository()
        repository.relatedExercisesToReturn = [makeExercise(id: "2", videoUrl: nil, targetMuscles: nil)]
        let viewModel = ExerciseDetailViewModel(exercise: makeExercise(videoUrl: nil, targetMuscles: nil), exerciseRepository: repository)

        await viewModel.loadRelatedExercises()

        XCTAssertEqual(viewModel.relatedExercises.map(\.id), ["2"])
        XCTAssertFalse(viewModel.isLoadingRelated)
    }

    // MARK: - User follow-up: video -> image -> "no media" fallback chain

    @MainActor
    func testFallsBackToImageWhenNoVideo() {
        let viewModel = ExerciseDetailViewModel(
            exercise: makeExercise(imageUrl: "https://example.com/i.png", videoUrl: nil, targetMuscles: nil),
            exerciseRepository: FakeExerciseRepository()
        )

        XCTAssertFalse(viewModel.hasVideo)
        XCTAssertTrue(viewModel.hasImage)
        XCTAssertFalse(viewModel.hasNoMedia)
    }

    @MainActor
    func testVideoTakesPriorityOverImageWhenBothPresent() {
        let viewModel = ExerciseDetailViewModel(
            exercise: makeExercise(imageUrl: "https://example.com/i.png", videoUrl: "https://example.com/v.mp4", targetMuscles: nil),
            exerciseRepository: FakeExerciseRepository()
        )

        XCTAssertTrue(viewModel.hasVideo)
        XCTAssertFalse(viewModel.hasNoMedia)
    }

    @MainActor
    func testHasNoMediaWhenNeitherVideoNorImagePresent() {
        let viewModel = ExerciseDetailViewModel(
            exercise: makeExercise(imageUrl: nil, videoUrl: nil, targetMuscles: nil),
            exerciseRepository: FakeExerciseRepository()
        )

        XCTAssertFalse(viewModel.hasVideo)
        XCTAssertFalse(viewModel.hasImage)
        XCTAssertTrue(viewModel.hasNoMedia)
    }

    @MainActor
    func testLoadRelatedExercisesFailsSilentlyToAnEmptyList() async {
        let repository = FakeExerciseRepository()
        repository.shouldThrow = true
        let viewModel = ExerciseDetailViewModel(exercise: makeExercise(videoUrl: nil, targetMuscles: nil), exerciseRepository: repository)

        await viewModel.loadRelatedExercises()

        XCTAssertTrue(viewModel.relatedExercises.isEmpty)
    }
}
