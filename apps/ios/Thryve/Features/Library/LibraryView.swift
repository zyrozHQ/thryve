import SwiftUI

/// Library tab home screen (Story 02-02) — exact port of `docs/ui/library.html`'s
/// fonts/colors/layout: sticky "ThryvE" wordmark header, underline-style
/// search field, pill filter chips, full-bleed 180pt rows with a faint
/// screen-blended background image. The chip taxonomy itself intentionally
/// does NOT match the mockup (which shows a naive 6-chip grouping) — that's
/// superseded by the real, ungrouped 15-`body_parts` taxonomy per
/// docs/spec/spec.md#09; likewise every tag renders in the same neutral
/// style (never the mockup's per-category colored border) per Criterion 3.
struct LibraryView: View {
    private let exerciseRepository: ExerciseRepository
    @State private var viewModel: LibraryViewModel
    @State private var searchInput = ""
    @FocusState private var isSearchFocused: Bool

    init(exerciseRepository: ExerciseRepository) {
        self.exerciseRepository = exerciseRepository
        _viewModel = State(initialValue: LibraryViewModel(exerciseRepository: exerciseRepository))
    }

    var body: some View {
        NavigationStack {
            VStack(spacing: 0) {
                topBar

                ScrollView {
                    LazyVStack(spacing: Spacing.lg, pinnedViews: []) {
                        searchBar
                            .padding(.horizontal, Spacing.containerMargin)
                            .padding(.top, Spacing.sm)
                        filterChipRow

                        exerciseRows
                    }
                }
            }
            .background(Color.thryveSurface)
            .toolbar(.hidden, for: .navigationBar)
            .navigationDestination(for: Exercise.self) { exercise in
                ExerciseDetailView(exercise: exercise, exerciseRepository: exerciseRepository)
            }
        }
        .task { await viewModel.onAppear() }
        .task(id: searchInput) {
            try? await Task.sleep(for: .milliseconds(400))
            guard !Task.isCancelled else { return }
            await viewModel.search(searchInput)
        }
    }

    // MARK: - Top bar

    private var topBar: some View {
        Text("ThryvE")
            .font(.thryveDisplayLarge)
            .tracking(2)
            .foregroundStyle(Color.thryvePrimaryFixedDim)
            .frame(maxWidth: .infinity)
            .frame(height: 64)
            .background(Color.thryveSurface)
    }

    // MARK: - Search bar

    private var searchBar: some View {
        HStack(spacing: Spacing.sm) {
            Image(systemName: "magnifyingglass")
                .foregroundStyle(Color.thryvePrimaryFixedDim)
            TextField("", text: $searchInput, prompt: Text("Search Exercises").foregroundStyle(Color.thryveOnSurfaceVariant))
                .focused($isSearchFocused)
                .foregroundStyle(Color.thryveOnSurface)
                .font(.thryveBodyLarge)
                .autocorrectionDisabled()
        }
        .padding(.horizontal, Spacing.md)
        .padding(.vertical, Spacing.md)
        .background(Color(hex: 0x1E2126))
        .clipShape(UnevenRoundedRectangle(topLeadingRadius: 8, bottomLeadingRadius: 0, bottomTrailingRadius: 0, topTrailingRadius: 8))
        .overlay(alignment: .bottom) {
            Rectangle()
                .fill(isSearchFocused ? Color.thryvePrimaryContainer : .clear)
                .frame(height: 1)
        }
    }

    // MARK: - Filter chips

    private var filterChipRow: some View {
        ScrollView(.horizontal, showsIndicators: false) {
            HStack(spacing: Spacing.gutter) {
                chip(title: "ALL", isActive: viewModel.selectedBodyPart == nil) {
                    Task { await viewModel.selectBodyPart(nil) }
                }
                ForEach(LibraryViewModel.bodyPartCategories, id: \.self) { category in
                    chip(title: category.uppercased(), isActive: viewModel.selectedBodyPart == category) {
                        Task { await viewModel.selectBodyPart(category) }
                    }
                }
            }
            .padding(.horizontal, Spacing.containerMargin)
        }
    }

    private func chip(title: String, isActive: Bool, action: @escaping () -> Void) -> some View {
        Button(action: action) {
            Text(title)
                .font(.thryveLabelCaps)
                .foregroundStyle(isActive ? Color.thryveOnPrimaryContainer : Color.thryveOnSurfaceVariant)
                .padding(.horizontal, Spacing.md)
                .padding(.vertical, Spacing.sm)
                .background(isActive ? Color.thryvePrimaryContainer : Color.thryveSurfaceContainerHigh)
                .clipShape(Capsule())
        }
        .buttonStyle(.plain)
    }

    // MARK: - Exercise rows (full-bleed — deliberately break out of container-margin)

    private var exerciseRows: some View {
        LazyVStack(spacing: 0) {
            ForEach(Array(viewModel.exercises.enumerated()), id: \.element.id) { index, exercise in
                NavigationLink(value: exercise) {
                    ExerciseRowCard(exercise: exercise, alternate: index.isMultiple(of: 2))
                }
                .buttonStyle(.plain)
                .task {
                    await viewModel.loadNextPageIfNeeded(currentItem: exercise)
                }
            }

            if viewModel.isLoading {
                ProgressView()
                    .tint(Color.thryvePrimaryContainer)
                    .frame(maxWidth: .infinity)
                    .padding(.vertical, Spacing.md)
            }
        }
    }
}
