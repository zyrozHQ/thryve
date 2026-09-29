import SwiftUI

/// One row on Today's Exercise List (`docs/spec/idea.md`) — two
/// independent tap zones (`docs/spec/spec.md#06`, Flow B): the DONE/MARK
/// AS DONE pill toggles completion only (Story 06-02); tapping anywhere
/// else (thumbnail/name/stat line) opens Exercise Video Demo for that
/// exercise (Story 06-03). The two are siblings, not nested, inside the
/// outer `HStack` — `onSelect`'s tap target is scoped to the leading
/// content only, so it can never swallow the pill's own tap.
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
        HStack(spacing: Spacing.md) {
            Button(action: onSelect) {
                HStack(spacing: Spacing.md) {
                    thumbnail

                    VStack(alignment: .leading, spacing: 2) {
                        Text(exercise.name.uppercased())
                            .font(.thryveBodyLarge)
                            .foregroundStyle(Color.thryveOnSurface)
                            .lineLimit(2)
                        Text(statLine)
                            .font(.thryveBodyMedium)
                            .foregroundStyle(Color.thryveOnSurfaceVariant)
                    }

                    if isLoadingDetail {
                        ProgressView().tint(Color.thryveOnSurfaceVariant)
                    }
                }
            }
            .buttonStyle(.plain)
            .disabled(isLoadingDetail)

            Spacer()

            if !isReadOnly {
                donePill
            } else if showsDoneStatus {
                doneStatusLabel
            }
        }
        .padding(Spacing.md)
        .background(Color.thryveSurfaceContainerLow)
        .clipShape(RoundedRectangle(cornerRadius: 12))
    }

    private var thumbnail: some View {
        Group {
            if let imageUrlString = exercise.imageUrl, let url = URL(string: imageUrlString) {
                AsyncImage(url: url) { image in
                    image.resizable().scaledToFill()
                } placeholder: {
                    Color.thryveSurfaceContainerHigh
                }
            } else {
                Color.thryveSurfaceContainerHigh
            }
        }
        .frame(width: 56, height: 56)
        .clipShape(RoundedRectangle(cornerRadius: 8))
    }

    private var statLine: String {
        "\(exercise.sets) SETS · \(exercise.reps) REPS · \(weightText)"
    }

    private var weightText: String {
        guard let weight = exercise.weight else { return "—" }
        if weight.truncatingRemainder(dividingBy: 1) == 0 {
            return String(Int(weight))
        }
        return String(weight)
    }

    // MARK: - Criterion 1 (06-02): DONE (outlined) vs. MARK AS DONE (solid), reversible

    private var donePill: some View {
        Button {
            onToggleDone()
        } label: {
            HStack(spacing: 4) {
                if isToggling {
                    ProgressView()
                        .tint(exercise.isDone ? Color.thryvePrimaryContainer : Color.thryveOnPrimary)
                } else {
                    if exercise.isDone {
                        Image(systemName: "checkmark")
                    }
                    Text(exercise.isDone ? "DONE" : "MARK AS DONE")
                }
            }
            .font(.thryveLabelCaps)
            .foregroundStyle(exercise.isDone ? Color.thryvePrimaryContainer : Color.thryveOnPrimary)
            .padding(.horizontal, Spacing.md)
            .padding(.vertical, Spacing.sm)
            .background(exercise.isDone ? Color.clear : Color.thryvePrimaryContainer)
            .clipShape(Capsule())
            .overlay {
                if exercise.isDone {
                    Capsule().strokeBorder(Color.thryvePrimaryContainer, lineWidth: 1.5)
                }
            }
        }
        .buttonStyle(.plain)
        .disabled(isToggling)
    }

    // MARK: - Story 08-03: a past day's status, read-only

    private var doneStatusLabel: some View {
        HStack(spacing: 4) {
            Image(systemName: exercise.isDone ? "checkmark" : "xmark")
            Text(exercise.isDone ? "DONE" : "NOT DONE")
        }
        .font(.thryveLabelCaps)
        .foregroundStyle(exercise.isDone ? Color.thryvePrimaryContainer : Color.thryveOutline)
        .padding(.horizontal, Spacing.md)
        .padding(.vertical, Spacing.sm)
        .overlay {
            Capsule().strokeBorder(exercise.isDone ? Color.thryvePrimaryContainer : Color.thryveOutline.opacity(0.5), lineWidth: 1)
        }
        .accessibilityElement(children: .combine)
    }
}
