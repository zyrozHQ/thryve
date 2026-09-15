import Foundation

/// The shared Exercise Video Demo screen (docs/spec/spec.md#09), Library
/// entry point (Story 02-03). Receives the already-loaded `Exercise` from
/// the Library row directly — no extra network round-trip, since the list
/// fetch already has every field this screen needs. `GET /exercises/:id`
/// still exists on the backend for other future entry points, just not
/// used by this one.
@Observable
@MainActor
final class ExerciseDetailViewModel {
    let exercise: Exercise
    private let exerciseRepository: ExerciseRepository

    private(set) var relatedExercises: [Exercise] = []
    private(set) var isLoadingRelated = false

    init(exercise: Exercise, exerciseRepository: ExerciseRepository) {
        self.exercise = exercise
        self.exerciseRepository = exerciseRepository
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
}
