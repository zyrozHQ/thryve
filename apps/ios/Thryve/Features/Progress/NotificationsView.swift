import SwiftUI
import UIKit

/// Story 09-03 — pushed from Settings' Account → Notifications row. No
/// reference design exists for this screen; it follows Settings' own row
/// and section styling.
struct NotificationsView: View {
    @State private var viewModel: NotificationsViewModel
    @Environment(\.scenePhase) private var scenePhase

    init(notificationPermissionRepository: NotificationPermissionRepository) {
        _viewModel = State(initialValue: NotificationsViewModel(notificationPermissionRepository: notificationPermissionRepository))
    }

    var body: some View {
        ScrollView {
            VStack(alignment: .leading, spacing: Spacing.lg) {
                statusCard
                habitRemindersNote
            }
            .padding(Spacing.containerMargin)
        }
        .background(Color.thryveSurface)
        .navigationTitle("Notifications")
        .navigationBarTitleDisplayMode(.inline)
        .task { await viewModel.refresh() }
        // Coming back from iOS Settings should show the new permission
        // state straight away, not the one from before leaving.
        .onChange(of: scenePhase) { _, phase in
            if phase == .active {
                Task { await viewModel.refresh() }
            }
        }
    }

    private var statusCard: some View {
        VStack(alignment: .leading, spacing: Spacing.sm) {
            Text("SYSTEM PERMISSION")
                .font(.thryveLabelCaps)
                .tracking(1)
                .foregroundStyle(Color.thryveOutline)

            HStack(spacing: Spacing.sm) {
                Image(systemName: statusIcon)
                    .foregroundStyle(statusTint)
                VStack(alignment: .leading, spacing: 2) {
                    Text(statusTitle)
                        .font(.thryveBodyLarge)
                        .foregroundStyle(Color.thryveOnSurface)
                    Text(statusDetail)
                        .font(.thryveBodyMedium)
                        .foregroundStyle(Color.thryveOnSurfaceVariant)
                }
                Spacer()
            }

            if let action = viewModel.primaryAction {
                Button {
                    switch action {
                    case .requestPermission:
                        Task { await viewModel.requestPermission() }
                    case .openSystemSettings:
                        if let url = URL(string: UIApplication.openSettingsURLString) {
                            UIApplication.shared.open(url)
                        }
                    }
                } label: {
                    Text(action == .requestPermission ? "Allow Notifications" : "Open iOS Settings")
                        .font(.thryveBodyMedium)
                        .foregroundStyle(Color.thryveOnPrimary)
                        .frame(maxWidth: .infinity)
                        .padding(Spacing.sm)
                        .background(Color.thryvePrimaryContainer)
                        .clipShape(Capsule())
                }
                .buttonStyle(.plain)
                .disabled(viewModel.isRequesting)
            }
        }
        .padding(Spacing.md)
        .background(Color.thryveSurfaceContainer)
        .clipShape(RoundedRectangle(cornerRadius: 12))
    }

    private var habitRemindersNote: some View {
        Text("Habit reminders are set on each habit — open it from the Habits tab and use Reminders.")
            .font(.thryveBodyMedium)
            .foregroundStyle(Color.thryveOutline)
    }

    private var statusTitle: String {
        switch viewModel.status {
        case .allowed: "Allowed"
        case .denied: "Off"
        case .notDetermined: "Not set up yet"
        case nil: "Checking…"
        }
    }

    private var statusDetail: String {
        switch viewModel.status {
        case .allowed: "Thryve can send you habit reminders."
        case .denied: "Turned off in iOS Settings — reminders won't appear."
        case .notDetermined: "Allow notifications so habit reminders can reach you."
        case nil: " "
        }
    }

    private var statusIcon: String {
        switch viewModel.status {
        case .allowed: "bell.fill"
        case .denied: "bell.slash.fill"
        case .notDetermined, nil: "bell"
        }
    }

    private var statusTint: Color {
        viewModel.status == .allowed ? Color.thryvePrimaryContainer : Color.thryveOutline
    }
}
