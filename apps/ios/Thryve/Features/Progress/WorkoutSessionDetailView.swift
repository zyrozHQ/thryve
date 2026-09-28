import SwiftUI

/// Story 07-02 — a fixed, read-only recap of one logged session
/// (`docs/spec/idea.md`), reached by tapping a Workout Ledger row. Mirrors
/// `CompletionSummaryView`'s selfie/Exercise-Count layout closely (same
/// screen family, same "omit the selfie section entirely if none was
/// taken" rule) — but this one has no Done/dismiss CTA of its own beyond
/// the shared back chevron, since nothing here is an action to complete.
struct WorkoutSessionDetailView: View {
    @State private var viewModel: WorkoutSessionDetailViewModel
    @Environment(\.dismiss) private var dismiss

    init(sessionId: String, workoutSessionRepository: WorkoutSessionRepository) {
        _viewModel = State(initialValue: WorkoutSessionDetailViewModel(sessionId: sessionId, workoutSessionRepository: workoutSessionRepository))
    }

    var body: some View {
        VStack(spacing: 0) {
            header

            ScrollView {
                if let detail = viewModel.detail {
                    content(detail)
                } else if viewModel.isLoading {
                    ProgressView()
                        .tint(Color.thryvePrimaryContainer)
                        .padding(.top, Spacing.xl)
                } else if let errorMessage = viewModel.errorMessage {
                    Text(errorMessage)
                        .font(.thryveBodyMedium)
                        .foregroundStyle(Color.thryveOnSurfaceVariant)
                        .padding(.top, Spacing.xl)
                        .padding(.horizontal, Spacing.containerMargin)
                }
            }
        }
        .background(Color.thryveSurface)
        .toolbar(.hidden, for: .navigationBar)
        .task { await viewModel.onAppear() }
    }

    // MARK: - Header — same "ThryvE" wordmark as every other pushed screen.

    private var header: some View {
        ZStack {
            Text("ThryvE")
                .font(.thryveDisplayLarge)
                .tracking(2)
                .foregroundStyle(Color.thryvePrimaryFixedDim)

            HStack {
                Button {
                    dismiss()
                } label: {
                    Image(systemName: "chevron.left")
                        .font(.system(size: 18, weight: .semibold))
                        .foregroundStyle(Color.thryvePrimaryFixedDim)
                }
                .buttonStyle(.plain)
                .padding(.leading, Spacing.containerMargin)
                Spacer()
            }
        }
        .frame(maxWidth: .infinity)
        .frame(height: 64)
        .background(Color.thryveSurface)
    }

    // MARK: - Content — no edit/delete control exists anywhere here
    // (Criterion 3): every element below is purely informational.

    private func content(_ detail: WorkoutSessionDetail) -> some View {
        VStack(spacing: Spacing.lg) {
            VStack(spacing: Spacing.xs) {
                Text(detail.name.uppercased())
                    .font(.thryveHeadlineLarge)
                    .foregroundStyle(Color.thryveOnSurface)
                categoryTag(detail.category)
                Text("\(detail.date) · \(detail.time)")
                    .font(.thryveBodyMedium)
                    .foregroundStyle(Color.thryveOnSurfaceVariant)
            }

            exerciseCountCard(detail.exerciseCount)

            // Criterion 2/Edge case: omitted entirely (not blanked or
            // placeholder'd) when no selfie was taken that session.
            if let selfieUrlString = detail.selfieUrl, let url = URL(string: selfieUrlString) {
                AsyncImage(url: url) { image in
                    image.resizable().scaledToFit()
                } placeholder: {
                    Color.thryveSurfaceContainer
                }
                .frame(maxHeight: 320)
                .clipShape(RoundedRectangle(cornerRadius: 16))
            }
        }
        .padding(Spacing.containerMargin)
    }

    private func exerciseCountCard(_ count: Int) -> some View {
        VStack(spacing: 2) {
            Text("\(count)")
                .font(.thryveStatValue)
                .foregroundStyle(Color.thryveOnSurface)
            Text("EXERCISES")
                .font(.thryveLabelCaps)
                .foregroundStyle(Color.thryveOnSurfaceVariant)
        }
        .padding(Spacing.md)
        .frame(maxWidth: .infinity)
        .background(Color.thryveSurfaceContainer)
        .clipShape(RoundedRectangle(cornerRadius: 12))
    }

    private func categoryTag(_ category: String) -> some View {
        Text(category)
            .font(.thryveLabelCaps)
            .foregroundStyle(Color.thryveOnPrimaryContainer)
            .padding(.horizontal, Spacing.sm)
            .padding(.vertical, 2)
            .background(Color.thryvePrimaryContainer.opacity(0.3))
            .clipShape(Capsule())
    }
}
