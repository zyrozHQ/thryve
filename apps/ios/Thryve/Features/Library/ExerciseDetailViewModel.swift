import Foundation

/// The shared Exercise Video Demo screen (docs/spec/spec.md#09), Library
/// entry point (Story 02-03). Receives the already-loaded `Exercise` from
/// the Library row directly, so the screen renders at once. Story 16-05 —
/// the overview, instructions and tips aren't on list rows, so
/// `loadDetail()` fetches them from `GET /exercises/:id` afterwards.
@Observable
@MainActor
final class ExerciseDetailViewModel {
    let exercise: Exercise
    private let exerciseRepository: ExerciseRepository
    /// Story 05-02 — drives the add CTA's copy/enabled-state; `.libraryTab`
    /// keeps this screen's original Story 02-03 no-op behavior (Epic 06
    /// wires real "add to current workout" semantics later).
    let context: ExerciseDetailContext

    private(set) var relatedExercises: [Exercise] = []
    private(set) var overview: String?
    private(set) var instructions: [String] = []
    private(set) var tips: [String] = []
    private(set) var isLoadingRelated = false
    private(set) var isAdding = false
    private(set) var addErrorMessage: String?

    init(exercise: Exercise, exerciseRepository: ExerciseRepository, context: ExerciseDetailContext = .libraryTab) {
        self.exercise = exercise
        self.exerciseRepository = exerciseRepository
        self.context = context
        apply(exercise)
    }

    /// Criterion 2: the video section renders only when this is true.
    var hasVideo: Bool {
        videoURL != nil
    }

    var videoURL: URL? {
        exercise.videoUrl.flatMap(URL.init(string:))
    }

    /// User follow-up: falls back to the exercise's still image when no
    /// video is available — only relevant when `hasVideo` is false, since
    /// the video takes priority whenever both exist.
    var hasImage: Bool {
        imageURL != nil
    }

    var imageURL: URL? {
        exercise.imageUrl.flatMap(URL.init(string:))
    }

    /// True only when there's genuinely no media to show at all — the
    /// screen then renders a placeholder instead of the video/image.
    var hasNoMedia: Bool {
        !hasVideo && !hasImage
    }

    /// Criterion 3: the Target Muscles card renders only when this is true
    /// — independently of `hasVideo`.
    var hasTargetMuscles: Bool {
        !(exercise.targetMuscles?.isEmpty ?? true)
    }

    /// Story 16-05 — each section renders only when it has something to show.
    var hasOverview: Bool { overview != nil }
    var hasInstructions: Bool { !instructions.isEmpty }
    var hasTips: Bool { !tips.isEmpty }

    /// Story 16-05 — fails silently, like the related exercises: the text is
    /// extra, so the screen keeps what it already shows.
    func loadDetail() async {
        guard let detail = try? await exerciseRepository.fetchExercise(id: exercise.id) else { return }
        apply(detail)
    }

    private func apply(_ source: Exercise) {
        let trimmed = source.overview?.trimmingCharacters(in: .whitespacesAndNewlines) ?? ""
        overview = trimmed.isEmpty ? nil : trimmed
        instructions = source.instructions ?? []
        tips = source.tips ?? []
    }

    /// User follow-up: a "Related Exercises" section below the CTA, so the
    /// screen doesn't feel empty when video/target-muscles are both absent
    /// — this reverses `docs/spec/spec.md#09`'s original "left unused"
    /// note for `related_exercises`, now updated there too. Fails silently
    /// (empty list) rather than surfacing an error — this section is a
    /// nice-to-have, not core screen content.
    func loadRelatedExercises() async {
        isLoadingRelated = true
        relatedExercises = (try? await exerciseRepository.fetchRelatedExercises(id: exercise.id)) ?? []
        isLoadingRelated = false
    }

    /// Story 05-02, Criterion 2/3: "ADD TO [DAY]'S PLAN" / "ALREADY IN
    /// [DAY]'S PLAN" — only meaningful in `.plannerDay` context. Meaningless
    /// (never read) in `.todaysList` context since `showsAddCTA` is false
    /// there — the view never renders anything that would call this.
    var ctaTitle: String {
        switch context {
        case .libraryTab, .todaysList:
            "ADD TO CURRENT WORKOUT"
        case .plannerDay(let target):
            target.isExerciseInPlan(exercise.id)
                ? "ALREADY IN \(target.planLabel)'S PLAN"
                : (target.isSwapping ? "SWAP IN" : "ADD TO \(target.planLabel)'S PLAN")
        }
    }

    /// Criterion 3 (05-02): disabled *before* the tap, not just inert after
    /// — duplicates can never even be attempted.
    var isCTADisabled: Bool {
        switch context {
        case .libraryTab, .todaysList: false
        case .plannerDay(let target): target.isExerciseInPlan(exercise.id) || isAdding
        }
    }

    /// Story 06-03, Criterion 2: no add CTA of any kind renders when
    /// reached from Today's Exercise List — the exercise is already part
    /// of today's workout. `.libraryTab`/`.plannerDay` both still show one.
    var showsAddCTA: Bool {
        switch context {
        case .libraryTab, .plannerDay: true
        case .todaysList: false
        }
    }

    /// A no-op for `.libraryTab` (Epic 06 will wire real semantics there).
    /// Returns `true` only on a successful add, so the view knows to pop
    /// back to the Library list (spec step 7) — a failure leaves the user
    /// on this screen to retry, `addErrorMessage` populated.
    @discardableResult
    func addToPlan() async -> Bool {
        guard case .plannerDay(let target) = context, !target.isExerciseInPlan(exercise.id) else { return false }
        isAdding = true
        defer { isAdding = false }
        do {
            try await target.addExercise(exercise.id)
            return true
        } catch {
            addErrorMessage = "Couldn't add this exercise. Try again."
            return false
        }
    }
}
