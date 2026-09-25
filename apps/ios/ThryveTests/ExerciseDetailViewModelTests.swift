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

        func fetchExercise(id: String) async throws -> Exercise { fatalError("not used") }
    }

    /// Story 05-02's Testing Task: `.plannerDay` context CTA copy/disabled
    /// state and the actual add call.
    private final class FakePlannerAddTarget: PlannerAddTarget {
        let selectedDay: DayOfWeek
        private(set) var plannedExerciseIds: Set<String>
        var shouldThrow = false
        private(set) var addCallCount = 0

        init(selectedDay: DayOfWeek, plannedExerciseIds: Set<String> = []) {
            self.selectedDay = selectedDay
            self.plannedExerciseIds = plannedExerciseIds
        }

        func isExerciseInPlan(_ exerciseId: String) -> Bool {
            plannedExerciseIds.contains(exerciseId)
        }

        func addExercise(_ exerciseId: String) async throws {
            addCallCount += 1
            if shouldThrow { throw APIClientError.invalidResponse }
            plannedExerciseIds.insert(exerciseId)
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

    // MARK: - Story 05-02: context-sensitive add CTA

    @MainActor
    func testLibraryTabContextKeepsTheOriginalAddToCurrentWorkoutCopyAndNeverDisables() {
        let viewModel = ExerciseDetailViewModel(
            exercise: makeExercise(videoUrl: nil, targetMuscles: nil),
            exerciseRepository: FakeExerciseRepository(),
            context: .libraryTab
        )

        XCTAssertEqual(viewModel.ctaTitle, "ADD TO CURRENT WORKOUT")
        XCTAssertFalse(viewModel.isCTADisabled)
    }

    // Criterion 2
    @MainActor
    func testPlannerContextShowsAddToDaysPlanWhenNotYetPlanned() {
        let target = FakePlannerAddTarget(selectedDay: .fri)
        let viewModel = ExerciseDetailViewModel(
            exercise: makeExercise(videoUrl: nil, targetMuscles: nil),
            exerciseRepository: FakeExerciseRepository(),
            context: .plannerDay(target)
        )

        XCTAssertEqual(viewModel.ctaTitle, "ADD TO FRIDAY'S PLAN")
        XCTAssertFalse(viewModel.isCTADisabled)
    }

    // Criterion 3
    @MainActor
    func testPlannerContextShowsAlreadyInDaysPlanAndDisablesWhenADuplicate() {
        let target = FakePlannerAddTarget(selectedDay: .fri, plannedExerciseIds: ["1"])
        let viewModel = ExerciseDetailViewModel(
            exercise: makeExercise(id: "1", videoUrl: nil, targetMuscles: nil),
            exerciseRepository: FakeExerciseRepository(),
            context: .plannerDay(target)
        )

        XCTAssertEqual(viewModel.ctaTitle, "ALREADY IN FRIDAY'S PLAN")
        XCTAssertTrue(viewModel.isCTADisabled)
    }

    // Criterion 4
    @MainActor
    func testAddToPlanCallsThroughToTheTargetAndSucceeds() async {
        let target = FakePlannerAddTarget(selectedDay: .fri)
        let viewModel = ExerciseDetailViewModel(
            exercise: makeExercise(id: "1", videoUrl: nil, targetMuscles: nil),
            exerciseRepository: FakeExerciseRepository(),
            context: .plannerDay(target)
        )

        let succeeded = await viewModel.addToPlan()

        XCTAssertTrue(succeeded)
        XCTAssertEqual(target.addCallCount, 1)
        XCTAssertNil(viewModel.addErrorMessage)
        XCTAssertFalse(viewModel.isAdding)
    }

    @MainActor
    func testAddToPlanFailsGracefullyAndSurfacesAnError() async {
        let target = FakePlannerAddTarget(selectedDay: .fri)
        target.shouldThrow = true
        let viewModel = ExerciseDetailViewModel(
            exercise: makeExercise(id: "1", videoUrl: nil, targetMuscles: nil),
            exerciseRepository: FakeExerciseRepository(),
            context: .plannerDay(target)
        )

        let succeeded = await viewModel.addToPlan()

        XCTAssertFalse(succeeded)
        XCTAssertNotNil(viewModel.addErrorMessage)
    }

    // Criterion 3 (guarded a second time, independent of the view's own
    // `.disabled` modifier)
    @MainActor
    func testAddToPlanIsANoOpWhenAlreadyPlanned() async {
        let target = FakePlannerAddTarget(selectedDay: .fri, plannedExerciseIds: ["1"])
        let viewModel = ExerciseDetailViewModel(
            exercise: makeExercise(id: "1", videoUrl: nil, targetMuscles: nil),
            exerciseRepository: FakeExerciseRepository(),
            context: .plannerDay(target)
        )

        let succeeded = await viewModel.addToPlan()

        XCTAssertFalse(succeeded)
        XCTAssertEqual(target.addCallCount, 0)
    }

    // MARK: - Story 06-03: CTA suppressed entirely from Today's List

    @MainActor
    func testShowsAddCTAInLibraryTabContext() {
        let viewModel = ExerciseDetailViewModel(exercise: makeExercise(videoUrl: nil, targetMuscles: nil), exerciseRepository: FakeExerciseRepository(), context: .libraryTab)

        XCTAssertTrue(viewModel.showsAddCTA)
    }

    @MainActor
    func testShowsAddCTAInPlannerDayContext() {
        let target = FakePlannerAddTarget(selectedDay: .fri)
        let viewModel = ExerciseDetailViewModel(exercise: makeExercise(videoUrl: nil, targetMuscles: nil), exerciseRepository: FakeExerciseRepository(), context: .plannerDay(target))

        XCTAssertTrue(viewModel.showsAddCTA)
    }

    @MainActor
    func testDoesNotShowAddCTAInTodaysListContext() {
        let viewModel = ExerciseDetailViewModel(exercise: makeExercise(videoUrl: nil, targetMuscles: nil), exerciseRepository: FakeExerciseRepository(), context: .todaysList)

        XCTAssertFalse(viewModel.showsAddCTA)
    }

    @MainActor
    func testAddToPlanIsANoOpInLibraryTabContext() async {
        let viewModel = ExerciseDetailViewModel(
            exercise: makeExercise(videoUrl: nil, targetMuscles: nil),
            exerciseRepository: FakeExerciseRepository(),
            context: .libraryTab
        )

        let succeeded = await viewModel.addToPlan()

        XCTAssertFalse(succeeded)
    }
}
