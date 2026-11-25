import SwiftUI

/// One exercise card in the Refined Monolith Planner's vertical stack —
/// redesigned against a user-supplied `docs/ui/excercise-planner.html`
/// reference: a tall (256pt) photo banner with a bottom-up dark gradient,
/// the "EX 01"/"EX 02" index badge and exercise name overlaid at its
/// bottom-left, then a darker content section below holding a
/// Sets/Reps/Weight stat grid (three individually bordered cells, not
/// plain inline text) and a full-width DELETE button.
///
/// The reference's exercise names ("SQUAT / MAX_EFFORT", "POSTERIOR
/// CHAIN_X") are stylized "tactical" flavor text with no real backing data
/// anywhere in this app's model — `docs/spec/idea.md` itself calls this
/// out as a naming convention distinct from the plain names used
/// elsewhere, not a literal per-exercise field. Rather than fabricate a
/// fake tactical-name generator, this ports the reference's *typography*
/// (huge, uppercase, tight leading) applied to the real exercise name.
///
/// Story 05-03: tapping the stat grid switches it to an editable state in
/// place — no separate screen, no confirm/cancel modal
/// (`docs/spec/spec.md#04`'s UI states) — a "DONE" tap commits the edit
/// via `onUpdate` and returns to the display state. Story 05-04: DELETE
/// removes the card immediately — neither the story's Acceptance Criteria
/// nor the spec describe a confirmation step here (unlike, say, Edit
/// Habit's DELETE HABIT), and Criterion 3 (freely re-addable afterward)
/// reads as this being a deliberately low-friction action, not an
/// oversight.
///
/// Editing state (`isEditing`/drafts) is plain `@State` local to this one
/// view instance — as long as each card in the Planner's list keeps a
/// stable identity (`PlannerView`'s `ForEach` keys on `exercise.id`, the
/// entry's own id), SwiftUI never shares this state across cards, which is
/// what actually satisfies Criterion 3 (editing one card never touches
/// another's values) — nothing here explicitly reads or writes for a
/// different entry.
struct PlannerExerciseCard: View {
    let exercise: PlannerExercise
    /// 1-based position in the day's list — this is all "Ex 01"/"Ex 02" is;
    /// never sent by the backend.
    let index: Int
    /// Commits the edit — the parent (`PlannerView`) owns the actual
    /// `PATCH` call via `PlannerViewModel.updateExercise`, keyed by this
    /// card's own `exercise.id`.
    let onUpdate: (_ sets: Int, _ reps: Int, _ weight: Double?) -> Void
    /// Story 05-04 — the parent owns the actual `DELETE` call via
    /// `PlannerViewModel.deleteExercise`, keyed by this card's `exercise.id`.
    let onDelete: () -> Void
    /// Story 17-02 — when set (the date editor), a SWAP button sits next to
    /// DELETE. The weekly Planner leaves it `nil`.
    var onSwap: (() -> Void)? = nil

    @State private var isEditing = false
    @State private var draftSets = ""
    @State private var draftReps = ""
    @State private var draftWeight = ""

    /// The reference's two-tone card: an outer wrapper color that only
    /// really shows through the banner's own placeholder background, and a
    /// visibly darker color for the content section below it.
    private let cardBackground = Color(hex: 0x2C3036)
    private let contentBackground = Color(hex: 0x1E2126)

    var body: some View {
        VStack(alignment: .leading, spacing: 0) {
            photoBanner
            content
        }
        .background(cardBackground)
        .clipShape(RoundedRectangle(cornerRadius: 12))
        .innerStroke(cornerRadius: 12)
    }

    // MARK: - Photo banner: index badge + name overlaid bottom-left, over a
    // bottom-up dark gradient so the text stays legible on any photo.

    private var photoBanner: some View {
        ZStack(alignment: .bottomLeading) {
            if let imageUrlString = exercise.imageUrl, let url = URL(string: imageUrlString) {
                AsyncImage(url: url) { image in
                    image.resizable().scaledToFit()
                } placeholder: {
                    Color.clear
                }
                .frame(maxWidth: .infinity, maxHeight: .infinity)
            }

            LinearGradient(colors: [Color.thryveSurface, .clear], startPoint: .bottom, endPoint: .top)
                .opacity(0.8)

            VStack(alignment: .leading, spacing: Spacing.sm) {
                Text(String(format: "Ex %02d", index))
                    .font(.thryveLabelCaps)
                    .foregroundStyle(Color.thryvePrimaryFixedDim)
                    .padding(.horizontal, Spacing.sm)
                    .padding(.vertical, Spacing.xs)
                    .background(Color.thryveSurfaceContainer)
                    .clipShape(Capsule())
                    .overlay {
                        Capsule().strokeBorder(Color.thryvePrimaryFixedDim.opacity(0.3), lineWidth: 1)
                    }

                Text(exercise.name.uppercased())
                    .font(.thryveDisplayLarge)
                    .foregroundStyle(Color.thryveOnSurface)
                    .lineLimit(3)
                    .minimumScaleFactor(0.5)
            }
            .padding(Spacing.md)
        }
        .frame(height: 256)
        .frame(maxWidth: .infinity)
        .background(Color.thryveSurfaceContainerHigh)
        .clipped()
    }

    private var content: some View {
        VStack(alignment: .leading, spacing: Spacing.md) {
            if isEditing {
                editableStatGrid
                doneButton
            } else {
                // Story 19-04 — timed cardio is edited in the admin app or by
                // the coach; the phone shows it.
                if exercise.isTimed, let summary = exercise.summary {
                    VStack(alignment: .leading, spacing: 2) {
                        Text("CARDIO")
                            .font(.thryveLabelCaps)
                            .foregroundStyle(Color.thryveOnSurfaceVariant)
                        Text(summary)
                            .font(.thryveBodyLarge)
                            .foregroundStyle(Color.thryveOnSurface)
                            .fixedSize(horizontal: false, vertical: true)
                    }
                } else {
                Button {
                    beginEditing()
                } label: {
                    statGrid
                }
                .buttonStyle(.plain)
                }

                if let onSwap {
                    HStack(spacing: Spacing.sm) {
                        swapButton(onSwap)
                        deleteButton
                    }
                } else {
                    deleteButton
                }
            }
        }
        .padding(Spacing.md)
        .background(contentBackground)
    }

    // MARK: - Criterion 1: display state — tapping switches to editable.
    // Each stat is its own bordered cell, matching the reference's grid
    // (not plain inline text side by side).

    private var statGrid: some View {
        HStack(spacing: Spacing.sm) {
            statCell(label: "SETS", value: String(exercise.sets))
            statCell(label: "REPS", value: String(exercise.reps))
            statCell(label: "WEIGHT", value: weightText)
        }
    }

    /// `nil` (unset) renders as "—" — the same placeholder the add-exercise
    /// flow (Story 05-02, `docs/spec/idea.md`) uses before a weight is
    /// entered. A whole number drops its trailing ".0".
    private var weightText: String {
        guard let weight = exercise.weight else { return "—" }
        return formatted(weight)
    }

    private func formatted(_ value: Double) -> String {
        if value.truncatingRemainder(dividingBy: 1) == 0 {
            return String(Int(value))
        }
        return String(value)
    }

    private func statCell(label: String, value: String) -> some View {
        VStack(spacing: Spacing.xs) {
            Text(label)
                .font(.thryveLabelCaps)
                .foregroundStyle(Color.thryveOnSurfaceVariant)
            Text(value)
                .font(.thryveStatValue)
                .foregroundStyle(Color.thryvePrimaryFixedDim)
        }
        .frame(maxWidth: .infinity)
        .padding(.vertical, Spacing.sm)
        .background(Color.thryveSurfaceContainer)
        .clipShape(RoundedRectangle(cornerRadius: 8))
        .innerStroke(cornerRadius: 8)
    }

    private func swapButton(_ action: @escaping () -> Void) -> some View {
        Button(action: action) {
            Text("SWAP")
                .font(.thryveHeadlineMedium)
                .foregroundStyle(Color.thryvePrimaryFixedDim)
                .frame(maxWidth: .infinity)
                .padding(.vertical, Spacing.sm)
                .background(Color.thryveSurfaceContainer)
                .clipShape(RoundedRectangle(cornerRadius: 8))
                .overlay {
                    RoundedRectangle(cornerRadius: 8).strokeBorder(Color.thryvePrimaryFixedDim.opacity(0.4), lineWidth: 1)
                }
        }
        .buttonStyle(.plain)
    }

    // MARK: - Criterion 1 (05-04): full-width DELETE, matching the reference

    private var deleteButton: some View {
        Button {
            onDelete()
        } label: {
            Text("DELETE")
                .font(.thryveHeadlineMedium)
                .foregroundStyle(Color.thryveOnSurface)
                .frame(maxWidth: .infinity)
                .padding(.vertical, Spacing.sm)
                .background(Color.thryveSurfaceContainer)
                .clipShape(RoundedRectangle(cornerRadius: 8))
                .overlay {
                    RoundedRectangle(cornerRadius: 8).strokeBorder(Color(hex: 0x3B494B), lineWidth: 1)
                }
        }
        .buttonStyle(.plain)
    }

    // MARK: - Criterion 1/2 (05-03): editing state — in place, no separate screen

    private func beginEditing() {
        draftSets = String(exercise.sets)
        draftReps = String(exercise.reps)
        draftWeight = exercise.weight.map(formatted) ?? ""
        isEditing = true
    }

    private var editableStatGrid: some View {
        HStack(spacing: Spacing.sm) {
            editableStatCell(label: "SETS", text: $draftSets)
            editableStatCell(label: "REPS", text: $draftReps)
            editableStatCell(label: "WEIGHT", text: $draftWeight)
        }
    }

    private var doneButton: some View {
        Button {
            commitEdit()
        } label: {
            Text("DONE")
                .font(.thryveHeadlineMedium)
                .tracking(1)
                .foregroundStyle(Color.thryveOnPrimary)
                .frame(maxWidth: .infinity)
                .padding(.vertical, Spacing.sm)
                .background(Color.thryvePrimaryContainer)
                .clipShape(RoundedRectangle(cornerRadius: 8))
        }
        .buttonStyle(.plain)
    }

    /// Falls back to the exercise's last-known value for a field the user
    /// left blank or typed something non-numeric into, rather than
    /// rejecting the whole edit — `sets`/`reps` are always sent; `weight`
    /// is only sent when it actually parses, so an emptied field just
    /// leaves the prior weight alone (matching the backend's own "no way
    /// to clear weight" contract) instead of silently becoming `0`.
    private func commitEdit() {
        isEditing = false
        let sets = Int(draftSets) ?? exercise.sets
        let reps = Int(draftReps) ?? exercise.reps
        let weight = Double(draftWeight) ?? exercise.weight
        onUpdate(sets, reps, weight)
    }

    private func editableStatCell(label: String, text: Binding<String>) -> some View {
        VStack(spacing: Spacing.xs) {
            Text(label)
                .font(.thryveLabelCaps)
                .foregroundStyle(Color.thryveOnSurfaceVariant)
            TextField("", text: text)
                .keyboardType(.decimalPad)
                .multilineTextAlignment(.center)
                .font(.thryveStatValue)
                .foregroundStyle(Color.thryveOnSurface)
        }
        .frame(maxWidth: .infinity)
        .padding(.vertical, Spacing.sm)
        .background(Color.thryveSurfaceContainer)
        .clipShape(RoundedRectangle(cornerRadius: 8))
        .innerStroke(cornerRadius: 8)
    }
}
