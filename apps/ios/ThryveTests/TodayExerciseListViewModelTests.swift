import XCTest
@testable import Thryve

/// Story 06-01's Testing Task: Today's Exercise List screen shell.
/// Story 06-02's: the DONE/MARK AS DONE toggle. Story 06-05's: the
/// COMPLETE WORKOUT gate + Completion Summary.
final class TodayExerciseListViewModelTests: XCTestCase {
    private final class FakeWorkoutSessionRepository: WorkoutSessionRepository {
        var sessionToReturn = TodayWorkoutSession(day: .fri, isRestDay: false, exercises: [])
        var shouldThrowOnSetDone = false
        private(set) var setDoneCalls: [(exerciseId: String, isDone: Bool)] = []
        var exerciseToReturnFromSetDone: TodayWorkoutExercise?
        var shouldThrowOnComplete = false
        private(set) var completeCallCount = 0
        var summaryToReturnFromComplete = WorkoutCompletionSummary(exerciseCount: 0, selfieUrl: nil)

        func fetchToday() async throws -> TodayWorkoutSession {
            sessionToReturn
        }

        func setExerciseDone(exerciseId: String, isDone: Bool) async throws -> TodayWorkoutExercise {
            setDoneCalls.append((exerciseId, isDone))
            if shouldThrowOnSetDone { throw APIClientError.invalidResponse }
            return exerciseToReturnFromSetDone ?? TodayWorkoutExercise(id: exerciseId, exerciseId: exerciseId, name: "Exercise", imageUrl: nil, sets: 3, reps: 10, weight: nil, isDone: isDone)
        }

        func completeToday() async throws -> WorkoutCompletionSummary {
            completeCallCount += 1
            if shouldThrowOnComplete { throw APIClientError.invalidResponse }
            return summaryToReturnFromComplete
        }

        func fetchLedger(search: String?, from: String?, to: String?, page: Int, limit: Int) async throws -> (items: [WorkoutSessionSummary], pagination: APIPaginationMeta) {
            fatalError("not used")
        }

        func fetchSessionDetail(id: String) async throws -> WorkoutSessionDetail {
            fatalError("not used")
        }

        func fetchWeekSummary(from: String, to: String) async throws -> [WorkoutDaySummary] {
            fatalError("not used")
        }

        // Story 06-04
        private(set) var selfieUploads: [(imageData: Data, contentType: String)] = []
        var shouldThrowOnSelfieUpload = false

        func uploadTodaySelfie(_ imageData: Data, contentType: String) async throws -> String {
            selfieUploads.append((imageData, contentType))
            if shouldThrowOnSelfieUpload { throw APIClientError.invalidResponse }
            return "https://signed.example.com/selfies/\(selfieUploads.count)"
        }
    }

    /// Story 06-04 — a controllable camera permission.
    private final class FakeCameraPermissionRepository: CameraPermissionRepository {
        var status: CameraPermissionStatus
        var grantsOnRequest: Bool
        private(set) var requestCount = 0

        init(status: CameraPermissionStatus = .authorized, grantsOnRequest: Bool = true) {
            self.status = status
            self.grantsOnRequest = grantsOnRequest
        }

        func currentStatus() -> CameraPermissionStatus { status }

        func requestAccess() async -> Bool {
            requestCount += 1
            status = grantsOnRequest ? .authorized : .denied
            return grantsOnRequest
        }
    }

    private final class FakeExerciseRepository: ExerciseRepository {
        var exerciseToReturn: Exercise?
        var shouldThrow = false
        private(set) var requestedIds: [String] = []

        func fetchExercises(bodyPart: String?, search: String?, page: Int, limit: Int) async throws -> (items: [Exercise], pagination: APIPaginationMeta) {
            fatalError("not used")
        }

        func fetchRelatedExercises(id: String) async throws -> [Exercise] { fatalError("not used") }

        func fetchExercise(id: String) async throws -> Exercise {
            requestedIds.append(id)
            if shouldThrow { throw APIClientError.invalidResponse }
            return exerciseToReturn ?? Exercise(id: id, name: "Exercise \(id)", imageUrl: nil, videoUrl: nil, equipments: [], bodyParts: [], exerciseType: "weight_reps", targetMuscles: nil, synergistMuscles: nil, sortPriority: 0)
        }
    }

    private func makeExercise(id: String, isDone: Bool = false) -> TodayWorkoutExercise {
        TodayWorkoutExercise(id: id, exerciseId: id, name: "Exercise \(id)", imageUrl: nil, sets: 3, reps: 10, weight: nil, isDone: isDone)
    }

    // Criterion 1 (06-01, via reuse of the Planner's own data)
    @MainActor
    func testOnAppearLoadsTodaysExercises() async {
        let repository = FakeWorkoutSessionRepository()
        repository.sessionToReturn = TodayWorkoutSession(day: .fri, isRestDay: false, exercises: [makeExercise(id: "1"), makeExercise(id: "2")])
        let viewModel = TodayExerciseListViewModel(workoutSessionRepository: repository, exerciseRepository: FakeExerciseRepository(), cameraPermissionRepository: FakeCameraPermissionRepository(), day: .fri)

        await viewModel.onAppear()

        XCTAssertEqual(viewModel.exercises.map(\.id), ["1", "2"])
    }

    // Criterion 4 (06-01): a rest day is simply an empty list.
    @MainActor
    func testOnAppearIsEmptyOnARestDay() async {
        let repository = FakeWorkoutSessionRepository()
        repository.sessionToReturn = TodayWorkoutSession(day: .sun, isRestDay: true, exercises: [])
        let viewModel = TodayExerciseListViewModel(workoutSessionRepository: repository, exerciseRepository: FakeExerciseRepository(), cameraPermissionRepository: FakeCameraPermissionRepository(), day: .sun)

        await viewModel.onAppear()

        XCTAssertTrue(viewModel.exercises.isEmpty)
    }

    @MainActor
    func testDefaultsToTodayWhenNoDayIsGiven() {
        let viewModel = TodayExerciseListViewModel(workoutSessionRepository: FakeWorkoutSessionRepository(), exerciseRepository: FakeExerciseRepository(), cameraPermissionRepository: FakeCameraPermissionRepository())

        XCTAssertEqual(viewModel.day, .today)
    }

    // MARK: - Story 06-02: DONE / MARK AS DONE toggle

    // Criterion 1
    @MainActor
    func testToggleDoneMarksAnExerciseDone() async {
        let repository = FakeWorkoutSessionRepository()
        repository.sessionToReturn = TodayWorkoutSession(day: .fri, isRestDay: false, exercises: [makeExercise(id: "1")])
        repository.exerciseToReturnFromSetDone = makeExercise(id: "1", isDone: true)
        let viewModel = TodayExerciseListViewModel(workoutSessionRepository: repository, exerciseRepository: FakeExerciseRepository(), cameraPermissionRepository: FakeCameraPermissionRepository(), day: .fri)
        await viewModel.onAppear()

        await viewModel.toggleDone(viewModel.exercises[0])

        XCTAssertEqual(repository.setDoneCalls.first?.exerciseId, "1")
        XCTAssertEqual(repository.setDoneCalls.first?.isDone, true)
        XCTAssertEqual(viewModel.exercises.first?.isDone, true)
    }

    // Criterion 1: reversible.
    @MainActor
    func testToggleDoneUnMarksAnAlreadyDoneExercise() async {
        let repository = FakeWorkoutSessionRepository()
        repository.sessionToReturn = TodayWorkoutSession(day: .fri, isRestDay: false, exercises: [makeExercise(id: "1", isDone: true)])
        repository.exerciseToReturnFromSetDone = makeExercise(id: "1", isDone: false)
        let viewModel = TodayExerciseListViewModel(workoutSessionRepository: repository, exerciseRepository: FakeExerciseRepository(), cameraPermissionRepository: FakeCameraPermissionRepository(), day: .fri)
        await viewModel.onAppear()

        await viewModel.toggleDone(viewModel.exercises[0])

        XCTAssertEqual(repository.setDoneCalls.first?.isDone, false)
        XCTAssertEqual(viewModel.exercises.first?.isDone, false)
    }

    // Criterion 2
    @MainActor
    func testToggleDoneDoesNotAffectAnyOtherExercise() async {
        let repository = FakeWorkoutSessionRepository()
        repository.sessionToReturn = TodayWorkoutSession(day: .fri, isRestDay: false, exercises: [makeExercise(id: "1"), makeExercise(id: "2")])
        repository.exerciseToReturnFromSetDone = makeExercise(id: "1", isDone: true)
        let viewModel = TodayExerciseListViewModel(workoutSessionRepository: repository, exerciseRepository: FakeExerciseRepository(), cameraPermissionRepository: FakeCameraPermissionRepository(), day: .fri)
        await viewModel.onAppear()

        await viewModel.toggleDone(viewModel.exercises[0])

        let untouched = viewModel.exercises.first { $0.id == "2" }
        XCTAssertEqual(untouched?.isDone, false)
    }

    @MainActor
    func testToggleDoneLeavesTheListUnchangedOnFailure() async {
        let repository = FakeWorkoutSessionRepository()
        repository.sessionToReturn = TodayWorkoutSession(day: .fri, isRestDay: false, exercises: [makeExercise(id: "1")])
        repository.shouldThrowOnSetDone = true
        let viewModel = TodayExerciseListViewModel(workoutSessionRepository: repository, exerciseRepository: FakeExerciseRepository(), cameraPermissionRepository: FakeCameraPermissionRepository(), day: .fri)
        await viewModel.onAppear()

        await viewModel.toggleDone(viewModel.exercises[0])

        XCTAssertEqual(viewModel.exercises.first?.isDone, false)
    }

    // MARK: - Story 06-03: non-DONE-pill tap zone opens Exercise Video Demo

    // Criterion 1
    @MainActor
    func testSelectExerciseFetchesTheFullCatalogExerciseById() async {
        let workoutSessionRepository = FakeWorkoutSessionRepository()
        workoutSessionRepository.sessionToReturn = TodayWorkoutSession(day: .fri, isRestDay: false, exercises: [makeExercise(id: "1")])
        let exerciseRepository = FakeExerciseRepository()
        exerciseRepository.exerciseToReturn = Exercise(id: "1", name: "Squat", imageUrl: nil, videoUrl: nil, equipments: [], bodyParts: [], exerciseType: "weight_reps", targetMuscles: nil, synergistMuscles: nil, sortPriority: 0)
        let viewModel = TodayExerciseListViewModel(workoutSessionRepository: workoutSessionRepository, exerciseRepository: exerciseRepository, cameraPermissionRepository: FakeCameraPermissionRepository(), day: .fri)
        await viewModel.onAppear()

        await viewModel.selectExercise(viewModel.exercises[0])

        XCTAssertEqual(exerciseRepository.requestedIds, ["1"])
        XCTAssertEqual(viewModel.selectedExercise?.id, "1")
        XCTAssertNil(viewModel.loadingDetailExerciseId)
    }

    @MainActor
    func testSelectExerciseLeavesSelectionNilOnFailure() async {
        let workoutSessionRepository = FakeWorkoutSessionRepository()
        workoutSessionRepository.sessionToReturn = TodayWorkoutSession(day: .fri, isRestDay: false, exercises: [makeExercise(id: "1")])
        let exerciseRepository = FakeExerciseRepository()
        exerciseRepository.shouldThrow = true
        let viewModel = TodayExerciseListViewModel(workoutSessionRepository: workoutSessionRepository, exerciseRepository: exerciseRepository, cameraPermissionRepository: FakeCameraPermissionRepository(), day: .fri)
        await viewModel.onAppear()

        await viewModel.selectExercise(viewModel.exercises[0])

        XCTAssertNil(viewModel.selectedExercise)
    }

    @MainActor
    func testClearSelectedExerciseResetsSelection() async {
        let workoutSessionRepository = FakeWorkoutSessionRepository()
        workoutSessionRepository.sessionToReturn = TodayWorkoutSession(day: .fri, isRestDay: false, exercises: [makeExercise(id: "1")])
        let exerciseRepository = FakeExerciseRepository()
        let viewModel = TodayExerciseListViewModel(workoutSessionRepository: workoutSessionRepository, exerciseRepository: exerciseRepository, cameraPermissionRepository: FakeCameraPermissionRepository(), day: .fri)
        await viewModel.onAppear()
        await viewModel.selectExercise(viewModel.exercises[0])

        viewModel.clearSelectedExercise()

        XCTAssertNil(viewModel.selectedExercise)
    }

    // MARK: - Story 06-05: COMPLETE WORKOUT gate + Completion Summary

    // Criterion 1
    @MainActor
    func testCanCompleteIsFalseWhenAnyExerciseIsPending() async {
        let workoutSessionRepository = FakeWorkoutSessionRepository()
        workoutSessionRepository.sessionToReturn = TodayWorkoutSession(day: .fri, isRestDay: false, exercises: [makeExercise(id: "1", isDone: true), makeExercise(id: "2", isDone: false)])
        let viewModel = TodayExerciseListViewModel(workoutSessionRepository: workoutSessionRepository, exerciseRepository: FakeExerciseRepository(), cameraPermissionRepository: FakeCameraPermissionRepository(), day: .fri)
        await viewModel.onAppear()

        XCTAssertFalse(viewModel.canComplete)
    }

    @MainActor
    func testCanCompleteIsTrueWhenEveryExerciseIsDone() async {
        let workoutSessionRepository = FakeWorkoutSessionRepository()
        workoutSessionRepository.sessionToReturn = TodayWorkoutSession(day: .fri, isRestDay: false, exercises: [makeExercise(id: "1", isDone: true), makeExercise(id: "2", isDone: true)])
        let viewModel = TodayExerciseListViewModel(workoutSessionRepository: workoutSessionRepository, exerciseRepository: FakeExerciseRepository(), cameraPermissionRepository: FakeCameraPermissionRepository(), day: .fri)
        await viewModel.onAppear()

        XCTAssertTrue(viewModel.canComplete)
    }

    @MainActor
    func testCanCompleteIsFalseOnARestDay() async {
        let workoutSessionRepository = FakeWorkoutSessionRepository()
        workoutSessionRepository.sessionToReturn = TodayWorkoutSession(day: .fri, isRestDay: true, exercises: [])
        let viewModel = TodayExerciseListViewModel(workoutSessionRepository: workoutSessionRepository, exerciseRepository: FakeExerciseRepository(), cameraPermissionRepository: FakeCameraPermissionRepository(), day: .fri)
        await viewModel.onAppear()

        XCTAssertFalse(viewModel.canComplete)
    }

    // Criterion 2: re-disables immediately after un-marking one exercise.
    @MainActor
    func testCanCompleteReDisablesAfterUnmarkingAnExercise() async {
        let workoutSessionRepository = FakeWorkoutSessionRepository()
        workoutSessionRepository.sessionToReturn = TodayWorkoutSession(day: .fri, isRestDay: false, exercises: [makeExercise(id: "1", isDone: true)])
        workoutSessionRepository.exerciseToReturnFromSetDone = makeExercise(id: "1", isDone: false)
        let viewModel = TodayExerciseListViewModel(workoutSessionRepository: workoutSessionRepository, exerciseRepository: FakeExerciseRepository(), cameraPermissionRepository: FakeCameraPermissionRepository(), day: .fri)
        await viewModel.onAppear()
        XCTAssertTrue(viewModel.canComplete)

        await viewModel.toggleDone(viewModel.exercises[0])

        XCTAssertFalse(viewModel.canComplete)
    }

    // Criterion 3
    @MainActor
    func testCompleteWorkoutSetsTheSummaryOnSuccess() async {
        let workoutSessionRepository = FakeWorkoutSessionRepository()
        workoutSessionRepository.sessionToReturn = TodayWorkoutSession(day: .fri, isRestDay: false, exercises: [makeExercise(id: "1", isDone: true)])
        workoutSessionRepository.summaryToReturnFromComplete = WorkoutCompletionSummary(exerciseCount: 1, selfieUrl: nil)
        let viewModel = TodayExerciseListViewModel(workoutSessionRepository: workoutSessionRepository, exerciseRepository: FakeExerciseRepository(), cameraPermissionRepository: FakeCameraPermissionRepository(), day: .fri)
        await viewModel.onAppear()

        await viewModel.completeWorkout()

        XCTAssertEqual(workoutSessionRepository.completeCallCount, 1)
        XCTAssertEqual(viewModel.completionSummary?.exerciseCount, 1)
        XCTAssertNil(viewModel.completionErrorMessage)
    }

    @MainActor
    func testCompleteWorkoutIsANoOpWhenNotEveryExerciseIsDone() async {
        let workoutSessionRepository = FakeWorkoutSessionRepository()
        workoutSessionRepository.sessionToReturn = TodayWorkoutSession(day: .fri, isRestDay: false, exercises: [makeExercise(id: "1", isDone: false)])
        let viewModel = TodayExerciseListViewModel(workoutSessionRepository: workoutSessionRepository, exerciseRepository: FakeExerciseRepository(), cameraPermissionRepository: FakeCameraPermissionRepository(), day: .fri)
        await viewModel.onAppear()

        await viewModel.completeWorkout()

        XCTAssertEqual(workoutSessionRepository.completeCallCount, 0)
        XCTAssertNil(viewModel.completionSummary)
    }

    @MainActor
    func testCompleteWorkoutSurfacesAnErrorOnFailure() async {
        let workoutSessionRepository = FakeWorkoutSessionRepository()
        workoutSessionRepository.sessionToReturn = TodayWorkoutSession(day: .fri, isRestDay: false, exercises: [makeExercise(id: "1", isDone: true)])
        workoutSessionRepository.shouldThrowOnComplete = true
        let viewModel = TodayExerciseListViewModel(workoutSessionRepository: workoutSessionRepository, exerciseRepository: FakeExerciseRepository(), cameraPermissionRepository: FakeCameraPermissionRepository(), day: .fri)
        await viewModel.onAppear()

        await viewModel.completeWorkout()

        XCTAssertNil(viewModel.completionSummary)
        XCTAssertNotNil(viewModel.completionErrorMessage)
    }

    @MainActor
    func testClearCompletionSummaryResetsIt() async {
        let workoutSessionRepository = FakeWorkoutSessionRepository()
        workoutSessionRepository.sessionToReturn = TodayWorkoutSession(day: .fri, isRestDay: false, exercises: [makeExercise(id: "1", isDone: true)])
        let viewModel = TodayExerciseListViewModel(workoutSessionRepository: workoutSessionRepository, exerciseRepository: FakeExerciseRepository(), cameraPermissionRepository: FakeCameraPermissionRepository(), day: .fri)
        await viewModel.onAppear()
        await viewModel.completeWorkout()

        viewModel.clearCompletionSummary()

        XCTAssertNil(viewModel.completionSummary)
    }

    // MARK: - Story 06-04: workout selfie

    @MainActor
    private func makeSelfieViewModel(
        repository: FakeWorkoutSessionRepository = FakeWorkoutSessionRepository(),
        camera: FakeCameraPermissionRepository = FakeCameraPermissionRepository()
    ) -> TodayExerciseListViewModel {
        TodayExerciseListViewModel(workoutSessionRepository: repository, exerciseRepository: FakeExerciseRepository(), cameraPermissionRepository: camera, day: .fri)
    }

    private let jpegData = Data([0xFF, 0xD8, 0xFF, 0xD9])

    // Criterion 1: available whatever the exercises' state — here none are done.
    @MainActor
    func testSelfieOpensTheCameraEvenWithNoExercisesDone() async {
        let repository = FakeWorkoutSessionRepository()
        repository.sessionToReturn = TodayWorkoutSession(day: .fri, isRestDay: false, exercises: [makeExercise(id: "1"), makeExercise(id: "2")])
        let viewModel = makeSelfieViewModel(repository: repository)
        await viewModel.onAppear()

        await viewModel.selfieTapped()

        XCTAssertTrue(viewModel.isShowingCamera)
    }

    // Criterion 1: and once everything is done too.
    @MainActor
    func testSelfieOpensTheCameraWithEveryExerciseDone() async {
        let repository = FakeWorkoutSessionRepository()
        repository.sessionToReturn = TodayWorkoutSession(day: .fri, isRestDay: false, exercises: [makeExercise(id: "1", isDone: true)])
        let viewModel = makeSelfieViewModel(repository: repository)
        await viewModel.onAppear()

        await viewModel.selfieTapped()

        XCTAssertTrue(viewModel.isShowingCamera)
    }

    @MainActor
    func testFirstSelfieAsksForCameraAccessThenOpensTheCamera() async {
        let camera = FakeCameraPermissionRepository(status: .notDetermined, grantsOnRequest: true)
        let viewModel = makeSelfieViewModel(camera: camera)

        await viewModel.selfieTapped()

        XCTAssertEqual(camera.requestCount, 1)
        XCTAssertTrue(viewModel.isShowingCamera)
    }

    @MainActor
    func testDecliningCameraAccessShowsTheDeniedAlertInsteadOfTheCamera() async {
        let camera = FakeCameraPermissionRepository(status: .notDetermined, grantsOnRequest: false)
        let viewModel = makeSelfieViewModel(camera: camera)

        await viewModel.selfieTapped()

        XCTAssertFalse(viewModel.isShowingCamera)
        XCTAssertTrue(viewModel.isShowingCameraDeniedAlert)
    }

    // iOS never re-prompts after a denial — only iOS Settings can fix it.
    @MainActor
    func testPreviouslyDeniedCameraShowsTheAlertWithoutAsking() async {
        let camera = FakeCameraPermissionRepository(status: .denied)
        let viewModel = makeSelfieViewModel(camera: camera)

        await viewModel.selfieTapped()

        XCTAssertEqual(camera.requestCount, 0)
        XCTAssertFalse(viewModel.isShowingCamera)
        XCTAssertTrue(viewModel.isShowingCameraDeniedAlert)
    }

    @MainActor
    func testNoCameraOnTheDeviceShowsAnErrorInsteadOfTheCamera() async {
        let viewModel = makeSelfieViewModel(camera: FakeCameraPermissionRepository(status: .unavailable))

        await viewModel.selfieTapped()

        XCTAssertFalse(viewModel.isShowingCamera)
        XCTAssertNotNil(viewModel.selfieErrorMessage)
    }

    // Criterion 3: confirming (the camera's "Use Photo") uploads it as JPEG
    // and attaches it to today's session.
    @MainActor
    func testConfirmingASelfieUploadsItAsJPEG() async {
        let repository = FakeWorkoutSessionRepository()
        let viewModel = makeSelfieViewModel(repository: repository)

        await viewModel.confirmSelfie(jpegData)

        XCTAssertEqual(repository.selfieUploads.count, 1)
        XCTAssertEqual(repository.selfieUploads.first?.imageData, jpegData)
        XCTAssertEqual(repository.selfieUploads.first?.contentType, "image/jpeg")
        XCTAssertTrue(viewModel.hasSelfie)
        XCTAssertFalse(viewModel.isUploadingSelfie)
        XCTAssertNil(viewModel.selfieErrorMessage)
    }

    // Criterion 4: taking another replaces it (the backend deletes the old
    // object — covered by its e2e suite); the screen shows the newest.
    @MainActor
    func testASecondSelfieReplacesTheFirst() async {
        let repository = FakeWorkoutSessionRepository()
        let viewModel = makeSelfieViewModel(repository: repository)

        await viewModel.confirmSelfie(jpegData)
        await viewModel.confirmSelfie(jpegData)

        XCTAssertEqual(repository.selfieUploads.count, 2)
        XCTAssertEqual(viewModel.selfieUrl, "https://signed.example.com/selfies/2")
    }

    @MainActor
    func testAFailedUploadShowsAnErrorAndKeepsThePreviousSelfie() async {
        let repository = FakeWorkoutSessionRepository()
        let viewModel = makeSelfieViewModel(repository: repository)
        await viewModel.confirmSelfie(jpegData)

        repository.shouldThrowOnSelfieUpload = true
        await viewModel.confirmSelfie(jpegData)

        XCTAssertNotNil(viewModel.selfieErrorMessage)
        XCTAssertEqual(viewModel.selfieUrl, "https://signed.example.com/selfies/1")
        XCTAssertFalse(viewModel.isUploadingSelfie)
    }

    // Criterion 2: never an instant auto-save — backing out of the camera
    // uploads nothing.
    @MainActor
    func testCancellingTheCameraUploadsNothing() async {
        let repository = FakeWorkoutSessionRepository()
        let viewModel = makeSelfieViewModel(repository: repository)
        await viewModel.selfieTapped()

        viewModel.cameraCancelled()

        XCTAssertFalse(viewModel.isShowingCamera)
        XCTAssertTrue(repository.selfieUploads.isEmpty)
    }

    // Criterion 5: nothing mentions a selfie until one is taken.
    @MainActor
    func testNoSelfieStateBeforeOneIsTaken() {
        let viewModel = makeSelfieViewModel()

        XCTAssertFalse(viewModel.hasSelfie)
        XCTAssertNil(viewModel.selfieUrl)
        XCTAssertNil(viewModel.selfieErrorMessage)
    }

    // A selfie attached earlier today (then leaving the screen) is still
    // shown when the list is opened again — it's saved on the session.
    @MainActor
    func testOpeningTheListShowsTheSelfieAlreadyAttachedToday() async {
        let repository = FakeWorkoutSessionRepository()
        repository.sessionToReturn = TodayWorkoutSession(day: .fri, isRestDay: false, exercises: [makeExercise(id: "1")], selfieUrl: "https://signed.example.com/selfies/earlier")
        let viewModel = makeSelfieViewModel(repository: repository)

        await viewModel.onAppear()

        XCTAssertTrue(viewModel.hasSelfie)
        XCTAssertEqual(viewModel.selfieUrl, "https://signed.example.com/selfies/earlier")
    }

    @MainActor
    func testOpeningTheListWithNoSelfieTodayShowsNone() async {
        let repository = FakeWorkoutSessionRepository()
        repository.sessionToReturn = TodayWorkoutSession(day: .fri, isRestDay: false, exercises: [makeExercise(id: "1")], selfieUrl: nil)
        let viewModel = makeSelfieViewModel(repository: repository)

        await viewModel.onAppear()

        XCTAssertFalse(viewModel.hasSelfie)
    }
}
