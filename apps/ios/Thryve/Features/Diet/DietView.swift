import SwiftUI

/// Story 18-04 — the Diet tab: the diet plan for any date, today by
/// default. A date control on top (previous / next / Today), the day's
/// planned totals, a Get ready card (prep notes), the meals and the food
/// rules. No reference design exists; it follows the app's card styling.
struct DietView: View {
    @State private var viewModel: DietViewModel
    @State private var rulesExpanded = false

    init(dietRepository: DietRepository, reminderScheduler: MealReminderScheduler, reminderSettings: MealReminderSettingsStore) {
        _viewModel = State(initialValue: DietViewModel(dietRepository: dietRepository, reminderScheduler: reminderScheduler, reminderSettings: reminderSettings))
    }

    var body: some View {
        NavigationStack {
            ScrollView {
                VStack(alignment: .leading, spacing: Spacing.lg) {
                    dateControl
                    content
                }
                .padding(Spacing.containerMargin)
            }
            .background(Color.thryveSurface)
            .navigationTitle("Diet")
            .toolbar { reminderMenu }
            .refreshable { await viewModel.load() }
            .task { await viewModel.onAppear() }
        }
    }

    // MARK: - Criterion 2: date control

    private var dateControl: some View {
        HStack(spacing: Spacing.sm) {
            Button { Task { await viewModel.showPreviousDay() } } label: {
                Image(systemName: "chevron.left").frame(width: 44, height: 44)
            }
            .accessibilityLabel("Previous day")

            VStack(spacing: 2) {
                Text(viewModel.dateTitle)
                    .font(.thryveHeadlineMedium)
                    .foregroundStyle(Color.thryveOnSurface)
                if viewModel.isReadOnly {
                    Text(viewModel.isFuture ? "PLAN · READ ONLY" : "PAST · READ ONLY")
                        .font(.thryveLabelCaps)
                        .foregroundStyle(Color.thryveOutline)
                }
            }
            .frame(maxWidth: .infinity)

            Button { Task { await viewModel.showNextDay() } } label: {
                Image(systemName: "chevron.right").frame(width: 44, height: 44)
            }
            .accessibilityLabel("Next day")
        }
        .foregroundStyle(Color.thryvePrimaryContainer)
        .overlay(alignment: .bottom) {
            if viewModel.showsTodayButton {
                Button("TODAY") { Task { await viewModel.showToday() } }
                    .font(.thryveLabelCaps)
                    .foregroundStyle(Color.thryveOnPrimary)
                    .padding(.horizontal, Spacing.md)
                    .padding(.vertical, 6)
                    .background(Color.thryvePrimaryContainer)
                    .clipShape(Capsule())
                    .offset(y: 30)
            }
        }
        .padding(.bottom, viewModel.showsTodayButton ? Spacing.lg : 0)
    }

    // MARK: - States

    @ViewBuilder
    private var content: some View {
        switch viewModel.state {
        case .loading:
            ProgressView().frame(maxWidth: .infinity).padding(.top, Spacing.xl)
        case .failed(let message):
            VStack(spacing: Spacing.sm) {
                Text(message).font(.thryveBodyMedium).foregroundStyle(Color.thryveOnSurfaceVariant)
                Button("RETRY") { Task { await viewModel.retry() } }
                    .font(.thryveLabelCaps)
                    .foregroundStyle(Color.thryveAccent)
            }
            .frame(maxWidth: .infinity)
            .padding(.top, Spacing.xl)
        case .noPlan:
            emptyCard("No diet plan yet — set one up in the admin app.")
        case .noMeals:
            totalsHeader
            emptyCard("No meals planned for this date.")
            getReadyCard
            rulesCard
        case .loaded:
            totalsHeader
            getReadyCard
            mealsSection
            rulesCard
        }
    }

    private func emptyCard(_ text: String) -> some View {
        Text(text)
            .font(.thryveBodyMedium)
            .foregroundStyle(Color.thryveOnSurfaceVariant)
            .frame(maxWidth: .infinity, alignment: .leading)
            .padding(Spacing.md)
            .background(Color.thryveSurfaceContainer)
            .clipShape(RoundedRectangle(cornerRadius: 12))
    }

    // MARK: - Criterion 3: planned totals and source

    @ViewBuilder
    private var totalsHeader: some View {
        if let day = viewModel.day {
            VStack(alignment: .leading, spacing: Spacing.xs) {
                HStack {
                    Text("PLANNED")
                        .font(.thryveLabelCaps)
                        .tracking(1)
                        .foregroundStyle(Color.thryveOutline)
                    Spacer()
                    if let label = viewModel.sourceLabel {
                        Text(label.uppercased())
                            .font(.thryveLabelCaps)
                            .foregroundStyle(Color.thryveAccent)
                    }
                }
                HStack(spacing: Spacing.md) {
                    macro("\(Int(day.plannedTotals.kcal))", "KCAL")
                    macro("\(Int(day.plannedTotals.protein)) g", "PROTEIN")
                    macro("\(Int(day.plannedTotals.carbs)) g", "CARBS")
                    macro("\(Int(day.plannedTotals.fat)) g", "FAT")
                }
            }
            .padding(Spacing.md)
            .background(Color.thryveSurfaceContainer)
            .clipShape(RoundedRectangle(cornerRadius: 12))
        }
    }

    private func macro(_ value: String, _ label: String) -> some View {
        VStack(alignment: .leading, spacing: 0) {
            Text(value).font(.thryveHeadlineMedium).foregroundStyle(Color.thryveOnSurface)
            Text(label).font(.thryveLabelCaps).foregroundStyle(Color.thryveOutline)
        }
    }

    // MARK: - Criterion 4: Get ready

    @ViewBuilder
    private var getReadyCard: some View {
        let items = viewModel.getReadyItems
        if !items.isEmpty {
            VStack(alignment: .leading, spacing: Spacing.sm) {
                Label(viewModel.getReadyTitle.uppercased(), systemImage: "bag")
                    .font(.thryveLabelCaps)
                    .foregroundStyle(Color.thryveAccent)
                ForEach(items, id: \.self) { item in
                    VStack(alignment: .leading, spacing: 2) {
                        Text(item.prepNote).font(.thryveBodyMedium).foregroundStyle(Color.thryveOnSurface)
                        Text("\(item.mealName) · \(item.time)").font(.thryveLabelCaps).foregroundStyle(Color.thryveOutline)
                    }
                }
            }
            .frame(maxWidth: .infinity, alignment: .leading)
            .padding(Spacing.md)
            .background(Color.thryveSurfaceContainerHigh)
            .clipShape(RoundedRectangle(cornerRadius: 12))
        }
    }

    // MARK: - Criterion 3: meals

    @ViewBuilder
    private var mealsSection: some View {
        if let day = viewModel.day {
            VStack(alignment: .leading, spacing: Spacing.gutter) {
                ForEach(day.meals) { meal in
                    MealCard(meal: meal)
                }
            }
        }
    }

    // MARK: - Criterion 5: food rules

    @ViewBuilder
    private var rulesCard: some View {
        if !viewModel.rules.isEmpty {
            DisclosureGroup(isExpanded: $rulesExpanded) {
                VStack(alignment: .leading, spacing: Spacing.sm) {
                    ForEach(Array(viewModel.rules.enumerated()), id: \.offset) { _, rule in
                        Label(rule, systemImage: "checkmark.seal")
                            .font(.thryveBodyMedium)
                            .foregroundStyle(Color.thryveOnSurfaceVariant)
                    }
                }
                .padding(.top, Spacing.sm)
            } label: {
                Text("FOOD RULES")
                    .font(.thryveLabelCaps)
                    .tracking(1)
                    .foregroundStyle(Color.thryveOnSurface)
            }
            .tint(Color.thryveOutline)
            .padding(Spacing.md)
            .background(Color.thryveSurfaceContainer)
            .clipShape(RoundedRectangle(cornerRadius: 12))
        }
    }

    // MARK: - Criterion 7: meal reminders toggle

    private var reminderMenu: some ToolbarContent {
        ToolbarItem(placement: .topBarTrailing) {
            Menu {
                Toggle(
                    "Meal reminders",
                    isOn: Binding(
                        get: { viewModel.mealRemindersEnabled },
                        set: { enabled in Task { await viewModel.setMealRemindersEnabled(enabled) } }
                    )
                )
            } label: {
                Image(systemName: viewModel.mealRemindersEnabled ? "bell.fill" : "bell.slash")
            }
            .accessibilityLabel("Meal reminders")
        }
    }
}

/// One meal: time, name, each option with its kcal and protein, prep note.
struct MealCard: View {
    let meal: PlanMeal
    var trailing: AnyView? = nil

    var body: some View {
        VStack(alignment: .leading, spacing: Spacing.sm) {
            HStack(alignment: .firstTextBaseline) {
                Text(meal.time).font(.thryveLabelCaps).foregroundStyle(Color.thryvePrimaryContainer)
                Text(meal.name.uppercased()).font(.thryveHeadlineMedium).foregroundStyle(Color.thryveOnSurface)
                Spacer()
                if let trailing { trailing }
            }
            ForEach(meal.options, id: \.self) { option in
                VStack(alignment: .leading, spacing: 2) {
                    if meal.options.count > 1 {
                        Text(option.label.uppercased()).font(.thryveLabelCaps).foregroundStyle(Color.thryveOutline)
                    }
                    Text(option.description).font(.thryveBodyMedium).foregroundStyle(Color.thryveOnSurface)
                    Text("\(Int(option.kcal)) kcal · \(Int(option.protein)) g protein")
                        .font(.thryveLabelCaps)
                        .foregroundStyle(Color.thryveOnSurfaceVariant)
                }
            }
        }
        .frame(maxWidth: .infinity, alignment: .leading)
        .padding(Spacing.md)
        .background(Color.thryveSurfaceContainer)
        .clipShape(RoundedRectangle(cornerRadius: 12))
    }
}
