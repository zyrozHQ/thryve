import AVKit
import SwiftUI

/// The shared Exercise Video Demo screen (Story 02-03) — no user-supplied
/// HTML mockup exists for this screen; built from docs/spec/idea.md's
/// description and docs/spec/spec.md#09's reconciliation using the app's
/// existing design tokens (matches `LibraryView`'s neutral-badge, Bebas
/// Neue/JetBrains Mono styling).
struct ExerciseDetailView: View {
    @State private var viewModel: ExerciseDetailViewModel
    @State private var player: AVQueuePlayer?
    // `AVPlayerLooper` must be retained for the duration of looping — it
    // stops looping (and can be deallocated mid-playback) the moment
    // nothing holds a strong reference to it.
    @State private var playerLooper: AVPlayerLooper?
    // Story 05-02, spec step 7: a successful add-to-plan pops back to the
    // Library list, not out to the Planner.
    @Environment(\.dismiss) private var dismiss

    init(exercise: Exercise, exerciseRepository: ExerciseRepository, context: ExerciseDetailContext = .libraryTab) {
        _viewModel = State(initialValue: ExerciseDetailViewModel(exercise: exercise, exerciseRepository: exerciseRepository, context: context))
    }

    var body: some View {
        ScrollView {
            VStack(alignment: .leading, spacing: Spacing.lg) {
                VStack(alignment: .leading, spacing: Spacing.lg) {
                    categoryChips

                    Text(viewModel.exercise.name.uppercased())
                        .font(.thryveHeadlineLarge)
                        .foregroundStyle(Color.thryveOnSurface)

                    // Video → image → "no media" placeholder, in that
                    // priority order (user follow-up). Criteria 2/3 (video/
                    // Target Muscles omitted independently when absent)
                    // still hold — this only changes what fills the video
                    // section's own space when there's no video.
                    mediaSection

                    // Criterion 3: omitted entirely when absent, independently
                    // of the media section above.
                    if viewModel.hasTargetMuscles, let targetMuscles = viewModel.exercise.targetMuscles {
                        targetMusclesCard(targetMuscles)
                    }

                    // Story 16-05 — Lyfta's text; each section only when it has data.
                    if let overview = viewModel.overview {
                        Text(overview)
                            .font(.thryveBodyMedium)
                            .foregroundStyle(Color.thryveOnSurfaceVariant)
                            .fixedSize(horizontal: false, vertical: true)
                    }
                    if viewModel.hasInstructions {
                        textCard(title: "INSTRUCTIONS", items: viewModel.instructions, numbered: true)
                    }
                    if viewModel.hasTips {
                        textCard(title: "KEY TIPS", items: viewModel.tips, numbered: false)
                    }

                    // Story 06-03, Criterion 2: suppressed entirely (not
                    // rendered at all) when reached from Today's Exercise
                    // List — the exercise is already part of today's workout.
                    if viewModel.showsAddCTA {
                        addToWorkoutButton
                    }
                }
                .padding(.horizontal, Spacing.containerMargin)
                .padding(.top, Spacing.containerMargin)

                if !viewModel.relatedExercises.isEmpty {
                    relatedExercisesSection
                }
            }
            .padding(.bottom, Spacing.containerMargin)
            .frame(maxWidth: .infinity, alignment: .leading)
        }
        .background(Color.thryveSurface)
        .navigationTitle("")
        .navigationBarTitleDisplayMode(.inline)
        .task {
            async let detail: Void = viewModel.loadDetail()
            async let related: Void = viewModel.loadRelatedExercises()
            _ = await (detail, related)
        }
    }

    // MARK: - Media: video, falling back to image, falling back to a placeholder

    @ViewBuilder
    private var mediaSection: some View {
        if viewModel.hasVideo, let url = viewModel.videoURL {
            // Autoplays on appear and loops continuously — held in
            // `@State` so the player/looper are created once, not
            // recreated on every body evaluation.
            VideoPlayer(player: player)
                .frame(height: 220)
                .clipShape(RoundedRectangle(cornerRadius: 12))
                .onAppear {
                    if player == nil {
                        let queuePlayer = AVQueuePlayer()
                        playerLooper = AVPlayerLooper(player: queuePlayer, templateItem: AVPlayerItem(url: url))
                        player = queuePlayer
                    }
                    player?.play()
                }
                .onDisappear {
                    player?.pause()
                }
        } else if viewModel.hasImage, let url = viewModel.imageURL {
            AsyncImage(url: url) { image in
                image.resizable().scaledToFit()
            } placeholder: {
                ProgressView().tint(Color.thryvePrimaryContainer)
            }
            .frame(maxWidth: .infinity)
            .frame(height: 220)
            .background(Color.thryveSurfaceContainer)
            .clipShape(RoundedRectangle(cornerRadius: 12))
        } else {
            noMediaPlaceholder
        }
    }

    private var noMediaPlaceholder: some View {
        VStack(spacing: Spacing.sm) {
            Image(systemName: "photo.on.rectangle.angled")
                .font(.system(size: 32))
                .foregroundStyle(Color.thryveOutline)
            Text("No media for this exercise")
                .font(.thryveBodyMedium)
                .foregroundStyle(Color.thryveOnSurfaceVariant)
        }
        .frame(maxWidth: .infinity)
        .frame(height: 220)
        .background(GridPatternBackground())
        .clipShape(RoundedRectangle(cornerRadius: 12))
    }

    // MARK: - Related exercises (user follow-up — see ViewModel's doc comment)
    //
    // Full-bleed, same `ExerciseRowCard` as the Library list, per the user's
    // request — breaks out of this screen's own container-margin padding
    // rather than sitting inset like the sections above.

    private var relatedExercisesSection: some View {
        VStack(alignment: .leading, spacing: Spacing.sm) {
            Text("RELATED EXERCISES")
                .font(.thryveLabelCaps)
                .tracking(1)
                .foregroundStyle(Color.thryveOutline)
                .padding(.horizontal, Spacing.containerMargin)

            LazyVStack(spacing: 0) {
                ForEach(Array(viewModel.relatedExercises.enumerated()), id: \.element.id) { index, related in
                    NavigationLink(value: related) {
                        ExerciseRowCard(exercise: related, alternate: index.isMultiple(of: 2))
                    }
                    .buttonStyle(.plain)
                }
            }
        }
    }

    // MARK: - Criterion 1: back-link + category chip(s) + name
    // (the back-link itself is the native NavigationStack back button —
    // this screen is always pushed from Library's own NavigationStack)

    private var categoryChips: some View {
        HStack(spacing: Spacing.xs) {
            ForEach(viewModel.exercise.bodyParts, id: \.self) { bodyPart in
                Text(bodyPart.uppercased())
                    .font(.thryveLabelCaps)
                    .foregroundStyle(Color.thryveOnSurfaceVariant)
                    .padding(.horizontal, Spacing.sm)
                    .padding(.vertical, 3)
                    .background(Color.thryveSurfaceContainerHigh)
                    .clipShape(RoundedRectangle(cornerRadius: 4))
            }
        }
    }

    /// Story 16-05 — same card styling as Target Muscles.
    private func textCard(title: String, items: [String], numbered: Bool) -> some View {
        VStack(alignment: .leading, spacing: Spacing.sm) {
            Text(title)
                .font(.thryveLabelCaps)
                .tracking(1)
                .foregroundStyle(Color.thryveOutline)

            ForEach(Array(items.enumerated()), id: \.offset) { index, item in
                HStack(alignment: .firstTextBaseline, spacing: Spacing.sm) {
                    Text(numbered ? "\(index + 1)." : "•")
                        .font(.thryveLabelCaps)
                        .foregroundStyle(Color.thryvePrimaryContainer)
                    Text(item)
                        .font(.thryveBodyMedium)
                        .foregroundStyle(Color.thryveOnSurface)
                        .fixedSize(horizontal: false, vertical: true)
                }
            }
        }
        .padding(Spacing.md)
        .frame(maxWidth: .infinity, alignment: .leading)
        .background(Color.thryveSurfaceContainer)
        .clipShape(RoundedRectangle(cornerRadius: 12))
    }

    private func targetMusclesCard(_ targetMuscles: [String]) -> some View {
        VStack(alignment: .leading, spacing: Spacing.sm) {
            Text("TARGET MUSCLES")
                .font(.thryveLabelCaps)
                .tracking(1)
                .foregroundStyle(Color.thryveOutline)

            HStack(spacing: Spacing.xs) {
                ForEach(targetMuscles, id: \.self) { muscle in
                    Text(muscle.uppercased())
                        .font(.thryveLabelCaps)
                        .foregroundStyle(Color.thryveOnSurfaceVariant)
                        .padding(.horizontal, Spacing.sm)
                        .padding(.vertical, 3)
                        .background(Color.thryveSurfaceContainerHigh)
                        .clipShape(Capsule())
                }
            }
        }
        .padding(Spacing.md)
        .frame(maxWidth: .infinity, alignment: .leading)
        .background(Color.thryveSurfaceContainer)
        .clipShape(RoundedRectangle(cornerRadius: 12))
    }

    // MARK: - Criterion 5 (02-03) / Criteria 2-5 (05-02): context-sensitive
    // add CTA. `.libraryTab` stays an intentional no-op — real add-to-
    // current-workout semantics land with Epic 06. `.plannerDay` performs
    // the real `POST` and pops back to the Library list on success.

    private var addToWorkoutButton: some View {
        VStack(alignment: .leading, spacing: Spacing.sm) {
            Button {
                Task {
                    if await viewModel.addToPlan() {
                        dismiss()
                    }
                }
            } label: {
                Group {
                    if viewModel.isAdding {
                        ProgressView().tint(Color.thryveOnPrimary)
                    } else {
                        Text(viewModel.ctaTitle)
                    }
                }
                .font(.thryveHeadlineMedium)
                .tracking(1)
                .foregroundStyle(viewModel.isCTADisabled ? Color.thryveOnSurfaceVariant : Color.thryveOnPrimary)
                .frame(maxWidth: .infinity, minHeight: 52)
                .background(viewModel.isCTADisabled ? Color.thryveSurfaceContainerHigh : Color.thryvePrimaryContainer)
                .clipShape(RoundedRectangle(cornerRadius: 8))
            }
            .buttonStyle(.plain)
            .disabled(viewModel.isCTADisabled)

            if let error = viewModel.addErrorMessage {
                Text(error)
                    .font(.thryveBodyMedium)
                    .foregroundStyle(.red)
            }
        }
    }
}

/// The "dummy grid" placeholder background behind `ExerciseDetailView`'s
/// no-media state — a plain evenly-spaced line grid, same idea as
/// `SplashView`'s tactical grid but far more subtle.
private struct GridPatternBackground: View {
    var body: some View {
        Canvas { context, size in
            let spacing: CGFloat = 20
            var x: CGFloat = 0
            while x < size.width {
                context.stroke(
                    Path { path in
                        path.move(to: CGPoint(x: x, y: 0))
                        path.addLine(to: CGPoint(x: x, y: size.height))
                    },
                    with: .color(Color.thryveOutline.opacity(0.15))
                )
                x += spacing
            }
            var y: CGFloat = 0
            while y < size.height {
                context.stroke(
                    Path { path in
                        path.move(to: CGPoint(x: 0, y: y))
                        path.addLine(to: CGPoint(x: size.width, y: y))
                    },
                    with: .color(Color.thryveOutline.opacity(0.15))
                )
                y += spacing
            }
        }
        .background(Color.thryveSurfaceContainer)
    }
}
