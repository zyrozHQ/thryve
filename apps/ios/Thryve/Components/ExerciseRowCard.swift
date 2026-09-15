import SwiftUI

/// A 180pt full-bleed row: a horizontal tonal gradient background, a faint
/// screen-blended/grayscale image bleeding off the right edge, the exercise
/// name in 48pt Bebas Neue, and neutral tag badges underneath. Uses the
/// exercise's own photo in place of `docs/ui/library.html`'s generic
/// anatomy-diagram artwork (not part of the dataset).
///
/// Shared between `LibraryView`'s list and `ExerciseDetailView`'s Related
/// Exercises section (the user asked for the same card style in both
/// places) — lives in `Components/` since it's now used by more than one
/// feature.
struct ExerciseRowCard: View {
    let exercise: Exercise
    let alternate: Bool

    var body: some View {
        ZStack(alignment: .leading) {
            LinearGradient(
                colors: alternate
                    ? [Color.thryveSurfaceContainerLowest, Color.thryveSurfaceContainerLow]
                    : [Color.thryveSurfaceContainerLow, Color.thryveSurfaceContainerLowest],
                startPoint: .leading,
                endPoint: .trailing
            )

            backgroundImage

            VStack(alignment: .leading, spacing: Spacing.xs) {
                Text(exercise.name.uppercased())
                    .font(.thryveDisplayLarge)
                    .tracking(-1.5)
                    .foregroundStyle(.white)
                    .lineLimit(2)
                    .minimumScaleFactor(0.5)
                tagRow
            }
            .padding(.horizontal, Spacing.containerMargin)
        }
        .frame(height: 180)
        .frame(maxWidth: .infinity)
        .overlay(alignment: .bottom) {
            Rectangle().fill(Color.thryvePrimaryContainer.opacity(0.1)).frame(height: 1)
        }
        .clipped()
    }

    @ViewBuilder
    private var backgroundImage: some View {
        if let imageUrlString = exercise.imageUrl, let url = URL(string: imageUrlString) {
            HStack {
                Spacer()
                AsyncImage(url: url) { image in
                    image
                        .resizable()
                        .scaledToFit()
                        .grayscale(1)
                        .opacity(0.1)
                        .blendMode(.screen)
                } placeholder: {
                    Color.clear
                }
                // Fixed width AND height — `scaledToFit()` alone only
                // guarantees the image stays within whatever box it's
                // given; without an explicit width too, a source image
                // with an unusually wide aspect ratio would size itself
                // far wider than intended and spill across the row.
                .frame(width: 140, height: 170)
                .padding(5)
            }
            .frame(height: 180)
            .allowsHitTesting(false)
        }
    }

    private var tagRow: some View {
        HStack(spacing: Spacing.xs) {
            ForEach(exercise.bodyParts, id: \.self) { tag in
                Text(tag.uppercased())
                    .font(.thryveLabelCaps)
                    .foregroundStyle(Color.thryveOnSurfaceVariant)
                    .padding(.horizontal, Spacing.xs)
                    .padding(.vertical, 2)
                    .background(Color.thryveSurfaceContainerHigh)
                    .clipShape(RoundedRectangle(cornerRadius: 4))
            }
        }
    }
}
