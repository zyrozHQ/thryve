import SwiftUI

/// Story 18-05 — "Log what I ate" / "Add extra": type or dictate (the
/// keyboard's microphone), READ, review each item (amount, unit, remove,
/// pick the right food), SAVE.
struct FoodLogView: View {
    @State private var viewModel: FoodLogViewModel
    @State private var pickingFor: PickTarget?
    @Environment(\.dismiss) private var dismiss
    @FocusState private var textFocused: Bool

    private enum PickTarget: Identifiable {
        case add
        case replace(Int)
        var id: String {
            switch self {
            case .add: "add"
            case .replace(let i): "replace-\(i)"
            }
        }
    }

    init(viewModel: FoodLogViewModel) {
        _viewModel = State(initialValue: viewModel)
    }

    var body: some View {
        NavigationStack {
            ScrollView {
                VStack(alignment: .leading, spacing: Spacing.lg) {
                    if !viewModel.usesManualEntry { sentenceCard }
                    if let message = viewModel.message {
                        Text(message).font(.thryveBodyMedium).foregroundStyle(Color.thryveTertiaryFixedDim)
                    }
                    if viewModel.isReviewing { reviewSection }
                }
                .padding(Spacing.containerMargin)
            }
            .background(Color.thryveSurface)
            .navigationTitle(viewModel.title)
            .navigationBarTitleDisplayMode(.inline)
            .toolbar {
                ToolbarItem(placement: .cancellationAction) { Button("Cancel") { dismiss() } }
                ToolbarItem(placement: .confirmationAction) {
                    Button("Save") { Task { await viewModel.save() } }
                        .disabled(viewModel.items.isEmpty || viewModel.isSaving)
                }
            }
            .sheet(item: $pickingFor) { target in
                FoodSearchView(viewModel: viewModel) { food in
                    pickingFor = nil
                    Task {
                        switch target {
                        case .add: await viewModel.add(food)
                        case .replace(let index): await viewModel.replace(at: index, with: food)
                        }
                    }
                }
            }
        }
        .onAppear { if !viewModel.usesManualEntry { textFocused = true } }
    }

    private var sentenceCard: some View {
        VStack(alignment: .leading, spacing: Spacing.sm) {
            Text("WHAT DID YOU EAT?").font(.thryveLabelCaps).foregroundStyle(Color.thryveOutline)
            TextField("e.g. 2 egg whites, 2 whole eggs, 2 dosa and sambar", text: $viewModel.text, axis: .vertical)
                .lineLimit(2...5)
                .font(.thryveBodyLarge)
                .foregroundStyle(Color.thryveOnSurface)
                .focused($textFocused)
            Button {
                textFocused = false
                Task { await viewModel.read() }
            } label: {
                HStack {
                    if viewModel.isReading { ProgressView().tint(Color.thryveOnPrimary) }
                    Text(viewModel.isReading ? "READING…" : "READ")
                }
                .font(.thryveLabelCaps)
                .foregroundStyle(Color.thryveOnPrimary)
                .frame(maxWidth: .infinity, minHeight: 44)
                .background(Color.thryvePrimaryContainer)
                .clipShape(RoundedRectangle(cornerRadius: 8))
            }
            .disabled(viewModel.text.trimmingCharacters(in: .whitespaces).isEmpty || viewModel.isReading)
            Text("Read on this iPhone; the numbers come from Thryve's food table.")
                .font(.thryveLabelCaps)
                .foregroundStyle(Color.thryveOutline)
        }
        .padding(Spacing.md)
        .background(Color.thryveSurfaceContainer)
        .clipShape(RoundedRectangle(cornerRadius: 12))
    }

    private var reviewSection: some View {
        VStack(alignment: .leading, spacing: Spacing.gutter) {
            HStack {
                Text("ITEMS").font(.thryveLabelCaps).foregroundStyle(Color.thryveOutline)
                Spacer()
                Text("\(Int(viewModel.totals.kcal)) kcal · \(Int(viewModel.totals.protein)) g protein")
                    .font(.thryveLabelCaps)
                    .foregroundStyle(Color.thryveAccent)
            }
            ForEach(Array(viewModel.items.enumerated()), id: \.offset) { index, item in
                itemRow(item, index: index)
            }
            Button { pickingFor = .add } label: {
                Label("ADD A FOOD", systemImage: "plus")
                    .font(.thryveLabelCaps)
                    .foregroundStyle(Color.thryvePrimaryContainer)
                    .frame(maxWidth: .infinity, minHeight: 44)
                    .background(Color.thryveSurfaceContainerHigh)
                    .clipShape(RoundedRectangle(cornerRadius: 8))
            }
        }
    }

    private func itemRow(_ item: CalculatedItem, index: Int) -> some View {
        VStack(alignment: .leading, spacing: Spacing.xs) {
            HStack {
                Text(item.foodName ?? item.input.food)
                    .font(.thryveBodyLarge)
                    .foregroundStyle(Color.thryveOnSurface)
                Spacer()
                Button { Task { await viewModel.remove(at: index) } } label: { Image(systemName: "xmark.circle.fill") }
                    .foregroundStyle(Color.thryveOutline)
                    .accessibilityLabel("Remove")
            }
            HStack(spacing: Spacing.sm) {
                Stepper(
                    value: Binding(get: { item.input.amount }, set: { value in Task { await viewModel.setAmount(value, at: index) } }),
                    in: 0.5...50,
                    step: 0.5
                ) {
                    Text("\(formatted(item.input.amount)) \(item.unit ?? item.input.unit ?? "serving")")
                        .font(.thryveBodyMedium)
                        .foregroundStyle(Color.thryveOnSurfaceVariant)
                }
            }
            if item.status == .unknown {
                Button { pickingFor = .replace(index) } label: {
                    Text(item.reason == "unit" ? "Unit not known — pick the food again" : "Not in food table — pick a food")
                        .font(.thryveLabelCaps)
                        .foregroundStyle(Color.thryveTertiaryFixedDim)
                }
            } else if let n = item.nutrients {
                HStack {
                    Text("\(Int(item.grams ?? 0)) g · \(Int(n.kcal)) kcal · \(formatted(n.protein)) g protein")
                        .font(.thryveLabelCaps)
                        .foregroundStyle(Color.thryveOutline)
                    Spacer()
                    Button("CHANGE") { pickingFor = .replace(index) }
                        .font(.thryveLabelCaps)
                        .foregroundStyle(Color.thryveOutline)
                }
            }
        }
        .padding(Spacing.md)
        .background(Color.thryveSurfaceContainer)
        .clipShape(RoundedRectangle(cornerRadius: 12))
    }

    private func formatted(_ value: Double) -> String {
        value == value.rounded() ? String(Int(value)) : String(format: "%.1f", value)
    }
}

/// Picks a food from the table (search by name or alias).
struct FoodSearchView: View {
    @Bindable var viewModel: FoodLogViewModel
    let onPick: (FoodSummary) -> Void
    @Environment(\.dismiss) private var dismiss

    var body: some View {
        NavigationStack {
            List(viewModel.searchResults) { food in
                Button { onPick(food) } label: {
                    VStack(alignment: .leading) {
                        Text(food.name).foregroundStyle(Color.thryveOnSurface)
                        if let serving = food.defaultServing {
                            Text("per \(serving)").font(.thryveLabelCaps).foregroundStyle(Color.thryveOutline)
                        }
                    }
                }
            }
            .searchable(text: $viewModel.searchQuery, placement: .navigationBarDrawer(displayMode: .always), prompt: "Search foods")
            .onChange(of: viewModel.searchQuery) { Task { await viewModel.search() } }
            .navigationTitle("Pick a food")
            .navigationBarTitleDisplayMode(.inline)
            .toolbar { ToolbarItem(placement: .cancellationAction) { Button("Cancel") { dismiss() } } }
        }
    }
}
