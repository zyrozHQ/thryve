import Foundation

/// Today's Exercise List (`docs/spec/idea.md`) — Story 06-01 built this as
/// a screen shell; Story 06-02 wires the real DONE/MARK AS DONE toggle;
/// Story 06-05 adds the COMPLETE WORKOUT gate + Completion Summary.
/// Uses `WorkoutSessionRepository` exclusively (not `PlannerRepository`)
/// since `GET /workout-sessions/today` already returns today's Planner
/// entries fully resolved *and* merged with today's completion state —
/// this list's content genuinely is that response, just rendered as a
/// different screen than the Dashboard card.
@Observable
@MainActor
final class TodayExerciseListViewModel {
    private let workoutSessionRepository: WorkoutSessionRepository
    private let exerciseRepository: ExerciseRepository
    private let cameraPermissionRepository: CameraPermissionRepository
    /// The viewed day's weekday — known immediately, without waiting on the
    /// network fetch. Today's by default (same `DayOfWeek.today` the Planner
    /// uses); the viewed date's own weekday for Story 08-03's other days.
    let day: DayOfWeek
    /// Story 08-03 — the calendar day being viewed; `nil` means today.
    let date: Date?

    /// Story 17-02 — "YYYY-MM-DD" of the date this list shows (today when `date` is nil).
    var dateString: String { Self.dateFormatter.string(from: date ?? Date()) }
    /// Story 08-03 — any day other than today is view-only: no Mark as
    /// Done, no Selfie, no Complete Workout (every action below is a no-op).
    let isReadOnly: Bool
    /// Story 08-03 — DONE status only means something for today and past
    /// days; a future day hasn't happened yet.
    let showsDoneStatus: Bool

    private(set) var exercises: [TodayWorkoutExercise] = []
    /// Story 17-02 — this date's workout is its own one-time plan.
    private(set) var isOneTime = false
    private(set) var isLoading = false
    /// Exercise ids with a done/un-done request currently in flight —
    /// mirrors `WorkoutViewModel.togglingHabitIds`' same guard against a
    /// double-tap firing a second, racing request.
    private(set) var togglingExerciseIds: Set<String> = []
    /// Story 06-03: the full catalog `Exercise` for whichever row was
    /// tapped (outside its DONE pill) — `TodayWorkoutExercise` only carries
    /// the sparse Planner-derived shape, not everything `ExerciseDetailView`
    /// needs, so this is fetched on demand rather than reused directly.
    /// Drives `TodayExerciseListView`'s `navigationDestination(item:)`.
    private(set) var selectedExercise: Exercise?
    /// The one row (by `exerciseId`) currently fetching its detail, if any
    /// — lets the row show a brief loading state instead of a dead tap.
    private(set) var loadingDetailExerciseId: String?
    /// Story 06-05: set once `POST .../complete` succeeds — drives
    /// `TodayExerciseListView`'s push to Completion Summary.
    private(set) var completionSummary: WorkoutCompletionSummary?
    private(set) var isCompleting = false
    private(set) var completionErrorMessage: String?

    // MARK: Story 06-04 — workout selfie

    /// Drives the camera sheet — settable so the sheet's own dismissal
    /// (swipe down) keeps it in sync.
    var isShowingCamera = false
    var isShowingCameraDeniedAlert = false
    private(set) var isUploadingSelfie = false
    /// The latest selfie taken on this screen visit (a short-lived signed
    /// URL). `nil` until one is taken — nothing mentions a selfie before
    /// that (Criterion 5).
    private(set) var selfieUrl: String?
    private(set) var selfieErrorMessage: String?

    var hasSelfie: Bool { selfieUrl != nil }

    init(
        workoutSessionRepository: WorkoutSessionRepository,
        exerciseRepository: ExerciseRepository,
        cameraPermissionRepository: CameraPermissionRepository,
        day: DayOfWeek? = nil,
        date: Date? = nil
    ) {
        self.workoutSessionRepository = workoutSessionRepository
        self.exerciseRepository = exerciseRepository
        self.cameraPermissionRepository = cameraPermissionRepository
        let calendar = Calendar.current
        let viewedDate = date.map { calendar.startOfDay(for: $0) }
        let isToday = viewedDate.map { calendar.isDateInToday($0) } ?? true
        self.date = viewedDate
        self.isReadOnly = !isToday
        self.showsDoneStatus = isToday || (viewedDate.map { $0 < calendar.startOfDay(for: Date()) } ?? true)
        let viewedWeekday = viewedDate.map { calendar.component(.weekday, from: $0) }
        self.day = day
            ?? viewedWeekday.flatMap { weekday in DayOfWeek.allCases.first { $0.calendarWeekday == weekday } }
            ?? .today
    }

    private static let dateFormatter: DateFormatter = {
        let formatter = DateFormatter()
        formatter.dateFormat = "yyyy-MM-dd"
        formatter.locale = Locale(identifier: "en_US_POSIX")
        formatter.timeZone = .current
        return formatter
    }()

    func onAppear() async {
        isLoading = true
        defer { isLoading = false }
        let session: TodayWorkoutSession?
        if isReadOnly, let date {
            session = try? await workoutSessionRepository.fetchDay(date: Self.dateFormatter.string(from: date))
        } else {
            session = try? await workoutSessionRepository.fetchToday()
        }
        exercises = session?.exercises ?? []
        isOneTime = session?.isOneTimePlan ?? false
        // Story 06-04 — a selfie attached earlier today is still shown on
        // coming back, not only right after taking it. Never overwrite one
        // just taken on this visit with a failed fetch's nil.
        if let savedSelfieUrl = session?.selfieUrl {
            selfieUrl = savedSelfieUrl
        }
    }

    /// Criterion 1: reversible any number of times, same day. Criterion 2:
    /// only ever replaces the one matching array element, by `exerciseId`
    /// — every other card's state is untouched.
    func toggleDone(_ exercise: TodayWorkoutExercise) async {
        guard !isReadOnly, !togglingExerciseIds.contains(exercise.exerciseId) else { return }
        togglingExerciseIds.insert(exercise.exerciseId)
        defer { togglingExerciseIds.remove(exercise.exerciseId) }

        guard let index = exercises.firstIndex(where: { $0.exerciseId == exercise.exerciseId }) else { return }
        do {
            let updated = try await workoutSessionRepository.setExerciseDone(exerciseId: exercise.exerciseId, isDone: !exercise.isDone)
            exercises[index] = updated
        } catch {
            // Leave the card in its prior state — see WorkoutViewModel's
            // `toggleHabit` for the same "revert/leave-as-is on failure"
            // reasoning applied to habits.
        }
    }

    /// Criterion 1 (06-03): the non-DONE-pill tap zone. Fails silently
    /// (stays on the list) rather than surfacing an error — a missing
    /// exercise detail isn't worth a dedicated error UI for this entry point.
    func selectExercise(_ exercise: TodayWorkoutExercise) async {
        guard loadingDetailExerciseId == nil else { return }
        loadingDetailExerciseId = exercise.exerciseId
        defer { loadingDetailExerciseId = nil }
        selectedExercise = try? await exerciseRepository.fetchExercise(id: exercise.exerciseId)
    }

    /// Called once the pushed detail screen is dismissed — otherwise the
    /// same exercise couldn't be re-selected (`navigationDestination(item:)`
    /// only fires on a nil→non-nil transition).
    func clearSelectedExercise() {
        selectedExercise = nil
    }

    /// Criterion 1/2 (06-05): enabled only while every one of today's
    /// planned exercises is currently DONE — recomputed live from
    /// `exercises` on every access, never cached, so un-marking one
    /// immediately re-disables it.
    var canComplete: Bool {
        !isReadOnly && !exercises.isEmpty && exercises.allSatisfy(\.isDone)
    }

    /// Criterion 3: opens Completion Summary on success. The server
    /// re-validates "all done" itself (never trusts `canComplete` alone),
    /// so a stale local state still fails safely with a 409, surfaced here
    /// as `completionErrorMessage`.
    func completeWorkout() async {
        guard canComplete, !isCompleting else { return }
        isCompleting = true
        defer { isCompleting = false }
        do {
            completionSummary = try await workoutSessionRepository.completeToday()
            completionErrorMessage = nil
        } catch {
            completionErrorMessage = "Couldn't complete the workout. Try again."
        }
    }

    func clearCompletionSummary() {
        completionSummary = nil
    }

    /// Criterion 1: the header Selfie button — never gated on exercise
    /// state. Opens the camera, asking for access the first time.
    func selfieTapped() async {
        guard !isReadOnly else { return }
        selfieErrorMessage = nil
        switch cameraPermissionRepository.currentStatus() {
        case .authorized:
            isShowingCamera = true
        case .notDetermined:
            if await cameraPermissionRepository.requestAccess() {
                isShowingCamera = true
            } else {
                isShowingCameraDeniedAlert = true
            }
        case .denied:
            // iOS never re-prompts after a denial — only iOS Settings can
            // change it, so say so rather than silently doing nothing.
            isShowingCameraDeniedAlert = true
        case .unavailable:
            selfieErrorMessage = "This device has no camera."
        }
    }

    /// Criterion 2: backing out of the camera (or its preview) saves nothing.
    func cameraCancelled() {
        isShowingCamera = false
    }

    /// Criteria 3/4: called only after the camera's own Retake / Use Photo
    /// preview confirms the shot. Uploads and attaches it to today's
    /// session, replacing any earlier one (the backend deletes the old
    /// object). A failure keeps whatever selfie was there before.
    func confirmSelfie(_ jpegData: Data) async {
        isShowingCamera = false
        guard !isReadOnly, !isUploadingSelfie else { return }
        isUploadingSelfie = true
        selfieErrorMessage = nil
        defer { isUploadingSelfie = false }
        do {
            selfieUrl = try await workoutSessionRepository.uploadTodaySelfie(jpegData, contentType: "image/jpeg")
        } catch {
            selfieErrorMessage = "Couldn't save your selfie. Try again."
        }
    }
}
