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
    @State private var viewModel: LibraryViewModel
    @State private var searchInput = ""
    @FocusState private var isSearchFocused: Bool

    init(exerciseRepository: ExerciseRepository) {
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
                ExerciseRow(exercise: exercise, alternate: index.isMultiple(of: 2))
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

/// A 180pt full-bleed row: a horizontal tonal gradient background, a faint
/// screen-blended/grayscale image bleeding off the right edge and past the
/// row's own top/bottom, the exercise name in 48pt Bebas Neue, and neutral
/// tag badges underneath. Uses the exercise's own photo in place of the
/// mockup's generic anatomy-diagram artwork (not part of the dataset).
private struct ExerciseRow: View {
    let exercise: Exercise
    let alternate: Bool

    var body: some View {
        ZStack(alignment: .leading) {
            LinearGradient(
                colors: alternate
                    ? [Color.thryveSurfaceContainerLowest, Color.thryveSurfaceContainerLow]
                    : [Color.thryveSurfaceContainerLow, Color.thryveSurfaceContainerLowest],
                startPoint: .leading,
                endPoint: .trailing
            )

            backgroundImage

            VStack(alignment: .leading, spacing: Spacing.xs) {
                Text(exercise.name.uppercased())
                    .font(.thryveDisplayLarge)
                    .tracking(-1.5)
                    .foregroundStyle(.white)
                    .lineLimit(2)
                    .minimumScaleFactor(0.5)
                tagRow
            }
            .padding(.horizontal, Spacing.containerMargin)
        }
        .frame(height: 180)
        .frame(maxWidth: .infinity)
        .overlay(alignment: .bottom) {
            Rectangle().fill(Color.thryvePrimaryContainer.opacity(0.1)).frame(height: 1)
        }
        .clipped()
    }

    @ViewBuilder
    private var backgroundImage: some View {
        if let imageUrlString = exercise.imageUrl, let url = URL(string: imageUrlString) {
            HStack {
                Spacer()
                AsyncImage(url: url) { image in
                    image
                        .resizable()
                        .scaledToFit()
                        .grayscale(1)
                        .opacity(0.1)
                        .blendMode(.screen)
                } placeholder: {
                    Color.clear
                }
                // Fixed width AND height — `scaledToFit()` alone only
                // guarantees the image stays within whatever box it's
                // given; without an explicit width too, a source image
                // with an unusually wide aspect ratio would size itself
                // far wider than intended and spill across the row.
                .frame(width: 140, height: 170)
                .padding(5)
            }
            .frame(height: 180)
            .allowsHitTesting(false)
        }
    }

    private var tagRow: some View {
        HStack(spacing: Spacing.xs) {
            ForEach(exercise.bodyParts, id: \.self) { tag in
                Text(tag.uppercased())
                    .font(.thryveLabelCaps)
                    .foregroundStyle(Color.thryveOnSurfaceVariant)
                    .padding(.horizontal, Spacing.xs)
                    .padding(.vertical, 2)
                    .background(Color.thryveSurfaceContainerHigh)
                    .clipShape(RoundedRectangle(cornerRadius: 4))
            }
        }
    }
}
