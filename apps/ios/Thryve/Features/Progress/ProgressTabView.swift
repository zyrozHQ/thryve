import SwiftUI
import UIKit

/// Named `ProgressTabView` (not `ProgressView`) to avoid shadowing SwiftUI's
/// own built-in `ProgressView` (the spinner).
///
/// Still a placeholder ahead of Epic 08/09's real Progress/Settings screens
/// — the "Developer" section (Clear Cache) is a dev/QA utility, not part of
/// the product spec, added ad hoc to make manual onboarding/permission
/// re-testing possible without uninstalling the app.
struct ProgressTabView: View {
    @State private var viewModel: ProgressTabViewModel
    @State private var showClearCacheConfirmation = false

    init(onClearCache: @escaping () -> Void) {
        _viewModel = State(initialValue: ProgressTabViewModel(onClearCache: onClearCache))
    }

    var body: some View {
        NavigationStack {
            VStack(spacing: Spacing.lg) {
                VStack(spacing: Spacing.md) {
                    Text(viewModel.title)
                        .font(.thryveHeadlineLarge)
                        .foregroundStyle(Color.thryveOnSurface)
                    Text("Coming soon")
                        .font(.thryveBodyMedium)
                        .foregroundStyle(Color.thryveOnSurfaceVariant)
                }

                Rectangle()
                    .fill(Color.thryveOutline.opacity(0.2))
                    .frame(height: 1)

                developerSection

                Spacer()
            }
            .padding(Spacing.containerMargin)
            .frame(maxWidth: .infinity, maxHeight: .infinity, alignment: .top)
            .background(Color.thryveSurface)
            .navigationTitle(viewModel.title)
        }
        .alert("Cache Cleared", isPresented: $showClearCacheConfirmation) {
            Button("OK", role: .cancel) {}
        } message: {
            Text("Local app data was reset — onboarding will show again. iOS doesn't let apps revoke permissions already granted (Health included); reset those yourself via Settings if needed.")
        }
    }

    private var developerSection: some View {
        VStack(alignment: .leading, spacing: Spacing.sm) {
            Text("DEVELOPER")
                .font(.thryveLabelCaps)
                .tracking(1)
                .foregroundStyle(Color.thryveOutline)

            Button {
                viewModel.clearCache()
                showClearCacheConfirmation = true
            } label: {
                row(title: "Clear Cache", systemImage: "trash")
            }
            .buttonStyle(.plain)

            Button {
                if let url = URL(string: UIApplication.openSettingsURLString) {
                    UIApplication.shared.open(url)
                }
            } label: {
                row(title: "Open App Settings (reset permissions)", systemImage: "arrow.up.right.square")
            }
            .buttonStyle(.plain)
        }
        .frame(maxWidth: .infinity)
    }

    private func row(title: String, systemImage: String) -> some View {
        HStack {
            Text(title)
                .font(.thryveBodyMedium)
                .foregroundStyle(Color.thryveOnSurface)
            Spacer()
            Image(systemName: systemImage)
                .foregroundStyle(Color.thryveOutline)
        }
        .padding(Spacing.md)
        .background(Color.thryveSurfaceContainer)
        .clipShape(RoundedRectangle(cornerRadius: 12))
    }
}
