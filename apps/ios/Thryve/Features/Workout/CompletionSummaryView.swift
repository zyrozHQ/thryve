import SwiftUI

/// Workout Completion Summary (`docs/spec/idea.md`) — reached only from
/// Today's Exercise List's COMPLETE WORKOUT, once every exercise is DONE
/// (Story 06-05). A single-purpose recap, not a tab root or reachable any
/// other way.
///
/// Spec says Done "navigates to the Workout Ledger / History (not back to
/// the Dashboard)" — that screen doesn't exist yet (Epic 07, explicitly
/// out of this story's scope). Rather than fabricate a fake destination or
/// silently ignore the instruction, Done here pops back to Today's
/// Exercise List (neither the Ledger nor the Dashboard) until Epic 07
/// provides the real one — flagged in this story's workflow log.
struct CompletionSummaryView: View {
    let summary: WorkoutCompletionSummary
    @Environment(\.dismiss) private var dismiss

    var body: some View {
        VStack(spacing: Spacing.lg) {
            Spacer()

            Image(systemName: "checkmark.circle.fill")
                .font(.system(size: 56))
                .foregroundStyle(Color.thryvePrimaryContainer)

            Text("WORKOUT COMPLETE")
                .font(.thryveHeadlineLarge)
                .foregroundStyle(Color.thryveOnSurface)

            // Criterion 3: Exercise Count, and the selfie only if one was
            // taken — `selfieUrl` is always nil until Story 06-04 unblocks
            // (no Cloudflare R2 credentials configured yet), so this
            // section never renders today, exactly matching "if no selfie
            // was taken, the screen makes no mention of it."
            exerciseCountCard

            if let selfieUrlString = summary.selfieUrl, let url = URL(string: selfieUrlString) {
                AsyncImage(url: url) { image in
                    image.resizable().scaledToFit()
                } placeholder: {
                    Color.thryveSurfaceContainer
                }
                .frame(maxHeight: 320)
                .clipShape(RoundedRectangle(cornerRadius: 16))
            }

            Spacer()

            Button {
                dismiss()
            } label: {
                Text("DONE")
                    .font(.thryveHeadlineMedium)
                    .tracking(1)
                    .foregroundStyle(Color.thryveOnPrimary)
                    .frame(maxWidth: .infinity, minHeight: 52)
                    .background(Color.thryvePrimaryContainer)
                    .clipShape(RoundedRectangle(cornerRadius: 8))
            }
            .buttonStyle(.plain)
        }
        .padding(Spacing.containerMargin)
        .background(Color.thryveSurface)
        .navigationBarBackButtonHidden(true)
    }

    private var exerciseCountCard: some View {
        VStack(spacing: 2) {
            Text("\(summary.exerciseCount)")
                .font(.thryveStatValue)
                .foregroundStyle(Color.thryveOnSurface)
            Text("EXERCISES COMPLETED")
                .font(.thryveLabelCaps)
                .foregroundStyle(Color.thryveOnSurfaceVariant)
        }
        .padding(Spacing.md)
        .frame(maxWidth: .infinity)
        .background(Color.thryveSurfaceContainer)
        .clipShape(RoundedRectangle(cornerRadius: 12))
    }
}
