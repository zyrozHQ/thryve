import SwiftUI

/// One exercise card on Today's Exercise List, ported from
/// `docs/ui/excercise-list.html`: full-width square image on top, then the
/// name with the DONE / MARK AS DONE pill, then a SETS / REPS / TARGET grid.
///
/// Two independent tap zones (`docs/spec/spec.md#06`, Flow B): the pill
/// toggles completion only (Story 06-02); the image, name and stat grid
/// open Exercise Video Demo (Story 06-03). They're sibling buttons, never
/// nested, so selecting can't swallow the pill's own tap.
struct TodayExerciseRow: View {
    let exercise: TodayWorkoutExercise
    /// A done/un-done request for this exact exercise is in flight —
    /// disables the pill and shows a spinner in its place, guarding
    /// against a double-tap firing a second, racing request.
    let isToggling: Bool
    /// This row's detail fetch (Story 06-03) is in flight.
    let isLoadingDetail: Bool
    let onToggleDone: () -> Void
    let onSelect: () -> Void
    /// Story 08-03 — another calendar day: the pill becomes a plain status
    /// label (not tappable).
    var isReadOnly = false
    /// Story 08-03 — `false` for a future day: no status shown at all.
    var showsDoneStatus = true

    var body: some View {
        VStack(alignment: .leading, spacing: Spacing.md) {
            Button(action: onSelect) {
                image
            }
            .buttonStyle(PressScaleButtonStyle())
            .disabled(isLoadingDetail)

            HStack(alignment: .top, spacing: Spacing.sm) {
                Button(action: onSelect) {
                    Text(exercise.name.uppercased())
                        .font(.thryveHeadlineMedium)
                        .tracking(0.72)
                        .foregroundStyle(Color.thryveOnSurface)
                        .multilineTextAlignment(.leading)
                        .frame(maxWidth: .infinity, alignment: .leading)
                }
                .buttonStyle(.plain)
                .disabled(isLoadingDetail)

                if !isReadOnly {
                    donePill
                } else if showsDoneStatus {
                    doneStatusLabel
                }
            }

            Button(action: onSelect) {
                statGrid
            }
            .buttonStyle(.plain)
            .disabled(isLoadingDetail)
        }
        .padding(Spacing.md)
        .background(Color.thryveSurfaceContainerLow)
        .clipShape(RoundedRectangle(cornerRadius: 12))
        .overlay {
            RoundedRectangle(cornerRadius: 12).strokeBorder(Color.thryveOutlineVariant, lineWidth: 1)
        }
    }

    // MARK: - Image — square, full width, fitted on a dark tile (the
    // mockup's `background-size: contain`), so the dataset's varied
    // exercise photos are never cropped.

    private var image: some View {
        ZStack {
            Color.thryveSurfaceContainer

            if let imageUrlString = exercise.imageUrl, let url = URL(string: imageUrlString) {
                AsyncImage(url: url) { image in
                    image.resizable().scaledToFit()
                } placeholder: {
                    ProgressView().tint(Color.thryveOutline)
                }
            } else {
                Image(systemName: "dumbbell.fill")
                    .font(.system(size: 40))
                    .foregroundStyle(Color.thryveOutline)
            }

            if isLoadingDetail {
                Color.black.opacity(0.35)
                ProgressView().tint(Color.thryveOnSurface)
            }
        }
        .aspectRatio(1, contentMode: .fit)
        .frame(maxWidth: .infinity)
        .clipShape(RoundedRectangle(cornerRadius: 8))
        .accessibilityLabel(exercise.name)
    }

    // MARK: - SETS / REPS / TARGET

    @ViewBuilder
    private var statGrid: some View {
        // Story 19-04 — a timed cardio entry shows how to do it instead of sets × reps.
        if exercise.isTimed, let summary = exercise.summary {
            VStack(alignment: .leading, spacing: 0) {
                Text("CARDIO")
                    .font(.custom("JetBrainsMono-Bold", size: 10))
                    .foregroundStyle(Color.thryveOnSurfaceVariant)
                Text(summary)
                    .font(.thryveBodyLarge)
                    .foregroundStyle(Color.thryvePrimaryFixedDim)
                    .fixedSize(horizontal: false, vertical: true)
            }
            .frame(maxWidth: .infinity, alignment: .leading)
        } else {
            setsGrid
        }
    }

    private var setsGrid: some View {
        HStack(alignment: .top, spacing: Spacing.xs) {
            stat(label: "SETS", value: Text("\(exercise.sets)"))
            stat(label: "REPS", value: Text("\(exercise.reps)"))
            stat(label: "TARGET", value: targetText, tint: Color.thryvePrimaryFixedDim)
        }
    }

    private func stat(label: String, value: Text, tint: Color = .thryveOnSurface) -> some View {
        VStack(alignment: .leading, spacing: 0) {
            Text(label)
                .font(.custom("JetBrainsMono-Bold", size: 10))
                .foregroundStyle(Color.thryveOnSurfaceVariant)
            value
                .font(.thryveHeadlineMedium)
                .foregroundStyle(tint)
        }
        .frame(maxWidth: .infinity, alignment: .leading)
    }

    /// Weight in kg (the Planner's unit), with a small unit like the
    /// mockup's "225kg"; "—" when no weight is planned.
    private var targetText: Text {
        guard let weight = exercise.weight else { return Text("—") }
        let number = weight.truncatingRemainder(dividingBy: 1) == 0 ? String(Int(weight)) : String(weight)
        return Text(number) + Text("kg").font(.custom("BebasNeue-Regular", size: 14))
    }

    // MARK: - Criterion 1 (06-02): DONE vs. MARK AS DONE, reversible

    private var donePill: some View {
        Button {
            onToggleDone()
        } label: {
            HStack(spacing: Spacing.xs) {
                if isToggling {
                    ProgressView()
                        .controlSize(.mini)
                        .tint(exercise.isDone ? Color.thryvePrimaryFixedDim : Color.thryveOnPrimaryContainer)
                } else if exercise.isDone {
                    Image(systemName: "checkmark.circle.fill")
                        .font(.system(size: 14))
                }
                Text(exercise.isDone ? "DONE" : "MARK AS DONE")
            }
            .font(.custom("JetBrainsMono-Bold", size: 10))
            .foregroundStyle(exercise.isDone ? Color.thryvePrimaryFixedDim : Color.thryveOnPrimaryContainer)
            .padding(.horizontal, Spacing.md)
            .padding(.vertical, Spacing.xs)
            .background(exercise.isDone ? Color.thryveSurfaceContainerHigh : Color.thryvePrimaryContainer)
            .clipShape(Capsule())
            .overlay {
                if exercise.isDone {
                    Capsule().strokeBorder(Color.thryvePrimaryFixedDim.opacity(0.3), lineWidth: 1)
                }
            }
            .fixedSize()
        }
        .buttonStyle(PressScaleButtonStyle(pressedScale: 0.95))
        .disabled(isToggling)
    }

    // MARK: - Story 08-03: a past day's status, read-only — same shape as
    // the DONE pill so the two screens read alike.

    private var doneStatusLabel: some View {
        HStack(spacing: Spacing.xs) {
            Image(systemName: exercise.isDone ? "checkmark.circle.fill" : "xmark.circle")
                .font(.system(size: 14))
            Text(exercise.isDone ? "DONE" : "NOT DONE")
        }
        .font(.custom("JetBrainsMono-Bold", size: 10))
        .foregroundStyle(exercise.isDone ? Color.thryvePrimaryFixedDim : Color.thryveOutline)
        .padding(.horizontal, Spacing.md)
        .padding(.vertical, Spacing.xs)
        .background(Color.thryveSurfaceContainerHigh)
        .clipShape(Capsule())
        .overlay {
            Capsule().strokeBorder(exercise.isDone ? Color.thryvePrimaryFixedDim.opacity(0.3) : Color.thryveOutlineVariant, lineWidth: 1)
        }
        .fixedSize()
        .accessibilityElement(children: .combine)
    }
}

/// The mockup's `.exercise-card:active { transform: scale(0.98) }` press
/// feedback.
private struct PressScaleButtonStyle: ButtonStyle {
    var pressedScale: CGFloat = 0.98

    func makeBody(configuration: Configuration) -> some View {
        configuration.label
            .scaleEffect(configuration.isPressed ? pressedScale : 1)
            .animation(.easeOut(duration: 0.15), value: configuration.isPressed)
    }
}
