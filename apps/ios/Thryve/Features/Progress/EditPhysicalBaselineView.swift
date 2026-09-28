import SwiftUI

/// Story 09-01, Criterion 3 — physical baseline values, viewable/editable
/// from Settings. Reuses `PhysicalBaselineViewModel`'s save logic and
/// `PhysicalBaselineFieldsView`'s fields/controls exactly as onboarding
/// does (Story 01-02) — only this screen's own chrome (header, headline,
/// SAVE footer) is new; nothing about the fields themselves is duplicated.
struct EditPhysicalBaselineView: View {
    private let profileRepository: ProfileRepository
    @State private var viewModel: PhysicalBaselineViewModel
    @State private var isLoadingProfile = true
    @State private var loadErrorMessage: String?
    @State private var showSaveError = false
    @Environment(\.dismiss) private var dismiss

    init(profileRepository: ProfileRepository) {
        self.profileRepository = profileRepository
        _viewModel = State(initialValue: PhysicalBaselineViewModel(profileRepository: profileRepository))
    }

    var body: some View {
        VStack(spacing: 0) {
            header

            ScrollView {
                if isLoadingProfile {
                    ProgressView()
                        .tint(Color.thryvePrimaryContainer)
                        .padding(.top, Spacing.xl)
                } else if let loadErrorMessage {
                    Text(loadErrorMessage)
                        .font(.thryveBodyMedium)
                        .foregroundStyle(Color.thryveOnSurfaceVariant)
                        .padding(.top, Spacing.xl)
                        .padding(.horizontal, Spacing.containerMargin)
                } else {
                    VStack(alignment: .leading, spacing: Spacing.md) {
                        Text("PHYSICAL BASELINE")
                            .font(.thryveHeadlineLarge)
                            .foregroundStyle(Color.thryveOnSurface)
                        PhysicalBaselineFieldsView(viewModel: viewModel)
                    }
                    .padding(.horizontal, Spacing.containerMargin)
                    .padding(.top, Spacing.md)
                    .padding(.bottom, 108)
                }
            }
        }
        .overlay(alignment: .bottom) {
            if !isLoadingProfile, loadErrorMessage == nil {
                footer
            }
        }
        .background(Color.thryveSurface)
        .toolbar(.hidden, for: .navigationBar)
        .task { await loadProfile() }
        .alert("Couldn't save", isPresented: $showSaveError) {
            Button("OK", role: .cancel) {}
        } message: {
            Text(viewModel.saveErrorMessage ?? "Something went wrong.")
        }
    }

    private func loadProfile() async {
        do {
            let profile = try await profileRepository.fetchProfile()
            viewModel.currentWeightKg = profile.currentWeightKg
            viewModel.targetWeightKg = profile.goalWeightKg
            viewModel.heightCm = profile.heightCm
            viewModel.bodyFatPercent = Int(profile.bodyFatPercent.rounded())
        } catch {
            loadErrorMessage = (error as? LocalizedError)?.errorDescription ?? "Failed to load your baseline."
        }
        isLoadingProfile = false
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

    // MARK: - Footer

    private var footer: some View {
        Button(action: handleSave) {
            HStack(spacing: Spacing.xs) {
                if viewModel.isSaving {
                    ProgressView().tint(Color.thryveOnPrimary)
                } else {
                    Text("SAVE")
                }
            }
            .font(.thryveHeadlineMedium)
            .tracking(1)
            .foregroundStyle(Color.thryveOnPrimary)
            .frame(maxWidth: .infinity, minHeight: 52)
            .background(Color.thryvePrimaryContainer)
            .clipShape(RoundedRectangle(cornerRadius: 8))
        }
        .buttonStyle(.plain)
        .disabled(viewModel.isSaving)
        .padding(.horizontal, Spacing.containerMargin)
        .padding(.vertical, Spacing.md)
        .background(.ultraThinMaterial)
    }

    private func handleSave() {
        Task {
            let saved = await viewModel.save()
            if saved {
                dismiss()
            } else {
                showSaveError = true
            }
        }
    }
}
