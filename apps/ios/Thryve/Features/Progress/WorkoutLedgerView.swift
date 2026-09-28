import SwiftUI

/// Story 07-01 — Workout Ledger / History (`docs/spec/idea.md`, Stitch node
/// `4cab05079e144013b3a3297a3cc1fd0b`). Reached from the Progress tab's
/// "Workout Diary" row as a pushed screen, matching `PlannerView`'s own
/// "shared 'ThryvE' header + back chevron" convention for cross-screen
/// consistency, per explicit user direction earlier this project — no
/// reference HTML exists for this screen (unlike the Planner/Library), so
/// its layout below follows the mockup's own text description directly.
struct WorkoutLedgerView: View {
    @State private var viewModel: WorkoutLedgerViewModel
    @State private var searchInput = ""
    private let workoutSessionRepository: WorkoutSessionRepository
    @Environment(\.dismiss) private var dismiss

    private enum Route: Hashable {
        case sessionDetail(WorkoutSessionSummary)
    }

    init(workoutSessionRepository: WorkoutSessionRepository) {
        self.workoutSessionRepository = workoutSessionRepository
        _viewModel = State(initialValue: WorkoutLedgerViewModel(workoutSessionRepository: workoutSessionRepository))
    }

    var body: some View {
        VStack(spacing: 0) {
            header

            ScrollView {
                LazyVStack(spacing: Spacing.lg) {
                    Text("WORKOUT LEDGER")
                        .font(.thryveHeadlineLarge)
                        .foregroundStyle(Color.thryveOnSurface)
                        .frame(maxWidth: .infinity, alignment: .leading)
                        .padding(.horizontal, Spacing.containerMargin)
                        .padding(.top, Spacing.md)

                    searchBar
                        .padding(.horizontal, Spacing.containerMargin)

                    dateRangeFilter
                        .padding(.horizontal, Spacing.containerMargin)

                    sessionRows

                    if viewModel.isLoading {
                        ProgressView()
                            .tint(Color.thryvePrimaryContainer)
                            .padding(.vertical, Spacing.md)
                    } else if viewModel.hasMorePages {
                        loadPreviousLogsButton
                    }

                    if viewModel.sessions.isEmpty, !viewModel.isLoading {
                        emptyState
                    }
                }
                .padding(.bottom, Spacing.xl)
            }
        }
        .background(Color.thryveSurface)
        .toolbar(.hidden, for: .navigationBar)
        .navigationDestination(for: Route.self) { route in
            switch route {
            case .sessionDetail(let session):
                WorkoutSessionDetailView(sessionId: session.id, workoutSessionRepository: workoutSessionRepository)
            }
        }
        .task { await viewModel.onAppear() }
        .task(id: searchInput) {
            try? await Task.sleep(for: .milliseconds(400))
            guard !Task.isCancelled else { return }
            await viewModel.search(searchInput)
        }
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

    // MARK: - Search bar (same underline style as `LibraryView`'s)

    private var searchBar: some View {
        HStack(spacing: Spacing.sm) {
            Image(systemName: "magnifyingglass")
                .foregroundStyle(Color.thryvePrimaryFixedDim)
            TextField("", text: $searchInput, prompt: Text("Search Workouts").foregroundStyle(Color.thryveOnSurfaceVariant))
                .foregroundStyle(Color.thryveOnSurface)
                .font(.thryveBodyLarge)
                .autocorrectionDisabled()
        }
        .padding(.horizontal, Spacing.md)
        .padding(.vertical, Spacing.md)
        .background(Color(hex: 0x1E2126))
        .clipShape(RoundedRectangle(cornerRadius: 8))
    }

    // MARK: - Date-range filter dropdown

    private var dateRangeFilter: some View {
        Menu {
            ForEach(WorkoutLedgerDateRange.allCases) { range in
                Button(range.title) {
                    Task { await viewModel.selectRange(range) }
                }
            }
        } label: {
            HStack {
                Text(viewModel.selectedRange.title)
                    .font(.thryveLabelCaps)
                    .foregroundStyle(Color.thryveOnSurface)
                Spacer()
                Image(systemName: "chevron.down")
                    .font(.system(size: 12, weight: .semibold))
                    .foregroundStyle(Color.thryveOnSurfaceVariant)
            }
            .padding(.horizontal, Spacing.md)
            .padding(.vertical, Spacing.sm)
            .background(Color.thryveSurfaceContainer)
            .clipShape(RoundedRectangle(cornerRadius: 8))
        }
        .buttonStyle(.plain)
    }

    // MARK: - Rows

    private var sessionRows: some View {
        LazyVStack(spacing: Spacing.sm) {
            ForEach(Array(viewModel.sessions.enumerated()), id: \.element.id) { index, session in
                NavigationLink(value: Route.sessionDetail(session)) {
                    WorkoutLedgerRow(session: session, isMostRecent: index == 0)
                }
                .buttonStyle(.plain)
            }
        }
        .padding(.horizontal, Spacing.containerMargin)
    }

    private var loadPreviousLogsButton: some View {
        Button {
            Task { await viewModel.loadMore() }
        } label: {
            Text("LOAD PREVIOUS LOGS")
                .font(.thryveLabelCaps)
                .foregroundStyle(Color.thryveOnSurface)
                .frame(maxWidth: .infinity)
                .padding(.vertical, Spacing.md)
                .background(Color.thryveSurfaceContainer)
                .clipShape(RoundedRectangle(cornerRadius: 8))
        }
        .buttonStyle(.plain)
        .padding(.horizontal, Spacing.containerMargin)
    }

    private var emptyState: some View {
        VStack(spacing: Spacing.sm) {
            Image(systemName: "tray")
                .font(.system(size: 40))
                .foregroundStyle(Color.thryveOutline)
            Text("No completed workouts yet")
                .font(.thryveHeadlineMedium)
                .foregroundStyle(Color.thryveOnSurface)
        }
        .frame(maxWidth: .infinity)
        .padding(.top, Spacing.xl)
    }
}

/// One Ledger row — `docs/spec/idea.md`: type icon, workout name, STRENGTH
/// tag, date/time, a reserved (non-interactive) ⋮ menu, Exercise Count.
/// `isMostRecent` applies the lighter background + cyan accent bar
/// (Criterion 3) — driven purely by list position, no backend flag needed.
private struct WorkoutLedgerRow: View {
    let session: WorkoutSessionSummary
    let isMostRecent: Bool

    var body: some View {
        HStack(spacing: Spacing.md) {
            Image(systemName: "dumbbell.fill")
                .foregroundStyle(Color.thryveOnPrimaryContainer)
                .frame(width: 44, height: 44)
                .background(Color.thryvePrimaryContainer)
                .clipShape(Circle())

            VStack(alignment: .leading, spacing: Spacing.xs) {
                HStack(spacing: Spacing.xs) {
                    Text(session.name)
                        .font(.thryveBodyLarge)
                        .foregroundStyle(Color.thryveOnSurface)
                    categoryTag
                }
                Text("\(session.date) · \(session.time)")
                    .font(.thryveBodyMedium)
                    .foregroundStyle(Color.thryveOnSurfaceVariant)
            }

            Spacer()

            VStack(alignment: .trailing, spacing: 0) {
                Text("\(session.exerciseCount)")
                    .font(.thryveHeadlineMedium)
                    .foregroundStyle(Color.thryveOnSurface)
                Text("EXERCISES")
                    .font(.thryveLabelCaps)
                    .foregroundStyle(Color.thryveOnSurfaceVariant)
            }

            // Reserved for row-level actions — explicitly out of scope for
            // this story per `docs/plan/stories/story-07-01-browse-workout-ledger.md`.
            Image(systemName: "ellipsis")
                .foregroundStyle(Color.thryveOutline)
        }
        .padding(Spacing.md)
        .background(isMostRecent ? Color.thryveSurfaceContainerHigh : Color.thryveSurfaceContainer)
        .clipShape(RoundedRectangle(cornerRadius: 12))
        .overlay(alignment: .leading) {
            if isMostRecent {
                RoundedRectangle(cornerRadius: 2)
                    .fill(Color.thryvePrimaryContainer)
                    .frame(width: 4)
                    .padding(.vertical, Spacing.sm)
                    .padding(.leading, 2)
            }
        }
    }

    private var categoryTag: some View {
        Text(session.category)
            .font(.thryveLabelCaps)
            .foregroundStyle(Color.thryveOnPrimaryContainer)
            .padding(.horizontal, Spacing.sm)
            .padding(.vertical, 2)
            .background(Color.thryvePrimaryContainer.opacity(0.3))
            .clipShape(Capsule())
    }
}
