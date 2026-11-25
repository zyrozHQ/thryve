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
    /// Story 09-02 — the same view model class (and the same persisted
    /// `HealthSyncSettingsStore` flag) onboarding's Health Sync step uses,
    /// so both toggles are one piece of state, not two kept in sync.
    @State private var healthSyncViewModel: HealthSyncViewModel
    let plannerRepository: PlannerRepository
    let exerciseRepository: ExerciseRepository
    let workoutSessionRepository: WorkoutSessionRepository
    let profileRepository: ProfileRepository
    let notificationPermissionRepository: NotificationPermissionRepository
    let weightLogRepository: WeightLogRepository
    let goalServices: GoalServices?

    /// SwiftUI's `NavigationStack` requires *one consistent* navigation
    /// mechanism all the way down a given push chain — mixing the classic
    /// `NavigationLink(destination:)` API with the value-based
    /// `NavigationLink(value:)` + `navigationDestination(for:)` API across
    /// different levels of nesting causes deeper `navigationDestination`
    /// registrations to silently fail (confirmed live: Planner's + →
    /// Library → tap-a-row chain didn't reach Exercise Video Demo until
    /// *every* level, starting here at the stack's own root, used the
    /// value-based style). `PlannerView`'s own further push to `LibraryView`
    /// follows the same rule for the same reason.
    /// Routes are `SettingsRoute` (see `ProgressTabViewModel.swift`).

    init(
        onClearCache: @escaping () -> Void,
        plannerRepository: PlannerRepository,
        exerciseRepository: ExerciseRepository,
        workoutSessionRepository: WorkoutSessionRepository,
        profileRepository: ProfileRepository,
        healthMetricsRepository: HealthMetricsRepository,
        healthSyncSettingsStore: HealthSyncSettingsStore,
        notificationPermissionRepository: NotificationPermissionRepository,
        weightLogRepository: WeightLogRepository,
        goalServices: GoalServices? = nil
    ) {
        _viewModel = State(initialValue: ProgressTabViewModel(onClearCache: onClearCache))
        _healthSyncViewModel = State(initialValue: HealthSyncViewModel(healthMetricsRepository: healthMetricsRepository, healthSyncSettingsStore: healthSyncSettingsStore))
        self.plannerRepository = plannerRepository
        self.exerciseRepository = exerciseRepository
        self.workoutSessionRepository = workoutSessionRepository
        self.profileRepository = profileRepository
        self.notificationPermissionRepository = notificationPermissionRepository
        self.weightLogRepository = weightLogRepository
        self.goalServices = goalServices
    }

    var body: some View {
        NavigationStack {
            ScrollView {
                VStack(spacing: Spacing.lg) {
                    Text(viewModel.title)
                        .font(.thryveHeadlineLarge)
                        .foregroundStyle(Color.thryveOnSurface)
                        .frame(maxWidth: .infinity, alignment: .leading)

                    profileSection

                    Rectangle()
                        .fill(Color.thryveOutline.opacity(0.2))
                        .frame(height: 1)

                    toolsSection

                    Rectangle()
                        .fill(Color.thryveOutline.opacity(0.2))
                        .frame(height: 1)

                    dataAndSyncSection

                    Rectangle()
                        .fill(Color.thryveOutline.opacity(0.2))
                        .frame(height: 1)

                    accountSection

                    // Dev/QA tools (Clear Cache, reset permissions) — Debug
                    // builds only; never shipped in Release.
                    #if DEBUG
                    Rectangle()
                        .fill(Color.thryveOutline.opacity(0.2))
                        .frame(height: 1)

                    developerSection
                    #endif
                }
                .padding(Spacing.containerMargin)
            }
            .background(Color.thryveSurface)
            .navigationTitle(viewModel.title)
            .navigationDestination(for: SettingsRoute.self) { route in
                switch route {
                case .planner:
                    PlannerView(plannerRepository: plannerRepository, exerciseRepository: exerciseRepository)
                case .workoutLedger:
                    WorkoutLedgerView(workoutSessionRepository: workoutSessionRepository)
                case .editPhysicalBaseline:
                    EditPhysicalBaselineView(profileRepository: profileRepository)
                case .notifications:
                    NotificationsView(notificationPermissionRepository: notificationPermissionRepository)
                case .weightLog:
                    WeightLogView(weightLogRepository: weightLogRepository, goalServices: goalServices)
                }
            }
        }
        .alert("Cache Cleared", isPresented: $showClearCacheConfirmation) {
            Button("OK", role: .cancel) {}
        } message: {
            Text("Local app data was reset — onboarding will show again. iOS doesn't let apps revoke permissions already granted (Health included); reset those yourself via Settings if needed.")
        }
    }

    // MARK: - Story 09-01: Profile card (avatar/name inline edit) + a
    // reachable Physical Baseline edit row (Criterion 3 — "viewable and
    // editable somewhere reachable from this screen"; no reference HTML
    // places it in the unlabeled tools group below, which `idea.md`
    // explicitly scopes to just Exercise Planner/Workout Diary, so it gets
    // its own row here instead).

    private var profileSection: some View {
        VStack(spacing: Spacing.sm) {
            ProfileCardView(profileRepository: profileRepository)

            NavigationLink(value: SettingsRoute.editPhysicalBaseline) {
                row(title: "Physical Baseline", systemImage: "chevron.right")
            }
            .buttonStyle(.plain)
        }
    }

    // MARK: - Story 05-01/07-01: reaches the Planner/Ledger as pushed
    // screens, not tab switches — `docs/spec/idea.md`'s "unlabeled tools group".

    private var toolsSection: some View {
        VStack(spacing: Spacing.sm) {
            NavigationLink(value: SettingsRoute.planner) {
                row(title: "Exercise Planner", systemImage: "chevron.right")
            }
            .buttonStyle(.plain)

            NavigationLink(value: SettingsRoute.workoutLedger) {
                row(title: "Workout Diary", systemImage: "chevron.right")
            }
            .buttonStyle(.plain)

            // Story 11-01 — the daily weight log.
            NavigationLink(value: SettingsRoute.weightLog) {
                row(title: "Weight Log", systemImage: "chevron.right")
            }
            .buttonStyle(.plain)
        }
        .frame(maxWidth: .infinity)
    }

    // MARK: - Story 09-02: Data & Sync — the Apple Health Sync toggle,
    // recoverable here after onboarding (docs/spec/spec.md#05's "sync just
    // stays off, recoverable later via the Progress tab's Data & Sync
    // toggle").

    private var dataAndSyncSection: some View {
        VStack(alignment: .leading, spacing: Spacing.sm) {
            Text("DATA & SYNC")
                .font(.thryveLabelCaps)
                .tracking(1)
                .foregroundStyle(Color.thryveOutline)

            HStack {
                Image(systemName: "heart.fill")
                    .foregroundStyle(Color.thryvePrimaryContainer)
                VStack(alignment: .leading, spacing: 2) {
                    Text("Apple Health Sync")
                        .font(.thryveBodyMedium)
                        .foregroundStyle(Color.thryveOnSurface)
                    Text(healthSyncViewModel.isAutoSyncEnabled ? "Dashboard shows live Apple Health data" : "Off — Dashboard health widgets paused")
                        .font(.thryveBodyMedium)
                        .foregroundStyle(Color.thryveOnSurfaceVariant)
                }
                Spacer()
                if healthSyncViewModel.isSyncing {
                    ProgressView()
                        .tint(Color.thryvePrimaryContainer)
                }
                Toggle(
                    "",
                    isOn: Binding(
                        get: { healthSyncViewModel.isAutoSyncEnabled },
                        set: { newValue in
                            if newValue {
                                Task { await healthSyncViewModel.enableAutoSync() }
                            } else {
                                healthSyncViewModel.disableAutoSync()
                            }
                        }
                    )
                )
                .labelsHidden()
                .tint(Color.thryvePrimaryContainer)
                .disabled(healthSyncViewModel.isSyncing)
            }
            .padding(Spacing.md)
            .background(Color.thryveSurfaceContainer)
            .clipShape(RoundedRectangle(cornerRadius: 12))

            // HealthKit never tells an app whether read access was denied —
            // a toggle that won't stay on is the only visible signal, so
            // say where to fix it rather than failing silently.
            Text("Won't stay on? Allow Thryve under Health app → Sharing → Apps.")
                .font(.thryveBodyMedium)
                .foregroundStyle(Color.thryveOutline)
        }
        .frame(maxWidth: .infinity)
    }

    // MARK: - Story 09-03: Account — one Notifications nav row.

    private var accountSection: some View {
        VStack(alignment: .leading, spacing: Spacing.sm) {
            Text("ACCOUNT")
                .font(.thryveLabelCaps)
                .tracking(1)
                .foregroundStyle(Color.thryveOutline)

            ForEach(viewModel.accountRows, id: \.self) { item in
                NavigationLink(value: item.route) {
                    row(title: item.title, systemImage: "chevron.right")
                }
                .buttonStyle(.plain)
            }
        }
        .frame(maxWidth: .infinity)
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
