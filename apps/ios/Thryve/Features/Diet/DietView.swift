import SwiftUI

/// Story 18-04 — the Diet tab: the diet plan for any date, today by
/// default. A date control on top (previous / next / Today), the day's
/// planned totals, a Get ready card (prep notes), the meals and the food
/// rules. No reference design exists; it follows the app's card styling.
struct DietView: View {
    @State private var viewModel: DietViewModel
    @State private var rulesExpanded = false
    /// Story 18-05 — the open "Log what I ate" / "Add extra" sheet.
    @State private var logSheet: LogSheet?
    private let dietRepository: DietRepository
    private let foodParser: FoodParser

    private struct LogSheet: Identifiable {
        let id = UUID()
        let viewModel: FoodLogViewModel
    }

    init(dietRepository: DietRepository, reminderScheduler: MealReminderScheduler, reminderSettings: MealReminderSettingsStore, foodParser: FoodParser) {
        _viewModel = State(initialValue: DietViewModel(dietRepository: dietRepository, reminderScheduler: reminderScheduler, reminderSettings: reminderSettings))
        self.dietRepository = dietRepository
        self.foodParser = foodParser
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
            .sheet(item: $logSheet) { sheet in FoodLogView(viewModel: sheet.viewModel) }
            .alert("Couldn't save", isPresented: Binding(get: { viewModel.actionError != nil }, set: { if !$0 { viewModel.dismissActionError() } })) {
                Button("OK", role: .cancel) { viewModel.dismissActionError() }
            } message: {
                Text(viewModel.actionError ?? "")
            }
        }
    }

    private func openLog(_ target: FoodLogViewModel.Target) {
        let date = viewModel.selectedDateString
        let model = FoodLogViewModel(target: target, date: date, parser: foodParser, dietRepository: dietRepository) { day in
            viewModel.apply(day)
            logSheet = nil
        }
        logSheet = LogSheet(viewModel: model)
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
            extrasSection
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
                    Text(viewModel.isFuture ? "PLANNED" : "PLANNED · ACTUAL")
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
                    macro(pair(day.plannedTotals.kcal, day.actualTotals.kcal, unit: ""), "KCAL")
                    macro(pair(day.plannedTotals.protein, day.actualTotals.protein, unit: " g"), "PROTEIN")
                    macro(pair(day.plannedTotals.carbs, day.actualTotals.carbs, unit: " g"), "CARBS")
                    macro(pair(day.plannedTotals.fat, day.actualTotals.fat, unit: " g"), "FAT")
                }
                if let summary = viewModel.loggedSummary {
                    Text(summary.uppercased()).font(.thryveLabelCaps).foregroundStyle(Color.thryveOnSurfaceVariant)
                }
            }
            .padding(Spacing.md)
            .background(Color.thryveSurfaceContainer)
            .clipShape(RoundedRectangle(cornerRadius: 12))
        }
    }

    /// "1,980" on a future date; "1,980 · 1,450" (planned · actual) otherwise.
    private func pair(_ planned: Double, _ actual: Double, unit: String) -> String {
        viewModel.isFuture ? "\(Int(planned))\(unit)" : "\(Int(planned)) · \(Int(actual))\(unit)"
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
                    VStack(alignment: .leading, spacing: 0) {
                        MealCard(meal: meal, trailing: viewModel.isToday ? AnyView(logMenu(meal)) : nil)
                        if let log = viewModel.log(for: meal) { LogSummary(log: log) }
                    }
                }
                ForEach(viewModel.orphanLogs, id: \.mealId) { log in
                    VStack(alignment: .leading, spacing: Spacing.xs) {
                        Text("\(log.mealTime) \(log.mealName.uppercased())").font(.thryveLabelCaps).foregroundStyle(Color.thryveOutline)
                        LogSummary(log: log)
                    }
                }
            }
        }
    }

    // MARK: - Story 18-05: logging today

    private func logMenu(_ meal: PlanMeal) -> some View {
        let logged = viewModel.log(for: meal) != nil
        return Menu {
            ForEach(meal.options, id: \.self) { option in
                Button("Ate as planned\(meal.options.count > 1 ? ": \(option.label)" : "")") {
                    Task { await viewModel.logAsPlanned(meal, option: option) }
                }
            }
            Button("Log what I ate…") { openLog(.meal(id: meal.id, name: meal.name)) }
            if logged {
                Button("Clear", role: .destructive) { Task { await viewModel.clearLog(meal) } }
            }
        } label: {
            Text(logged ? "DONE" : "LOG")
                .font(.thryveLabelCaps)
                .foregroundStyle(logged ? Color.thryveOnPrimary : Color.thryveAccent)
                .padding(.horizontal, Spacing.sm)
                .padding(.vertical, 6)
                .background(logged ? Color.thryveAccent : Color.thryveSurfaceContainerHigh)
                .clipShape(Capsule())
        }
        .accessibilityLabel(logged ? "\(meal.name) logged — change" : "Log \(meal.name)")
    }

    @ViewBuilder
    private var extrasSection: some View {
        if let day = viewModel.day, viewModel.isToday || !day.extras.isEmpty {
            VStack(alignment: .leading, spacing: Spacing.sm) {
                HStack {
                    Text("EXTRAS").font(.thryveLabelCaps).tracking(1).foregroundStyle(Color.thryveOutline)
                    Spacer()
                    if viewModel.isToday {
                        Button { openLog(.extra) } label: { Label("ADD EXTRA", systemImage: "plus") }
                            .font(.thryveLabelCaps)
                            .foregroundStyle(Color.thryveAccent)
                    }
                }
                ForEach(day.extras) { extra in
                    HStack(alignment: .top) {
                        VStack(alignment: .leading, spacing: 2) {
                            Text(extra.rawText ?? extra.items.map(\.food).joined(separator: ", "))
                                .font(.thryveBodyMedium)
                                .foregroundStyle(Color.thryveOnSurface)
                            Text("\(Int(extra.totals.kcal)) kcal · \(Int(extra.totals.protein)) g protein")
                                .font(.thryveLabelCaps)
                                .foregroundStyle(Color.thryveOutline)
                        }
                        Spacer()
                        if viewModel.isToday {
                            Button { Task { await viewModel.deleteExtra(extra) } } label: { Image(systemName: "trash") }
                                .foregroundStyle(Color.thryveOutline)
                                .accessibilityLabel("Delete extra")
                        }
                    }
                }
            }
            .padding(Spacing.md)
            .background(Color.thryveSurfaceContainer)
            .clipShape(RoundedRectangle(cornerRadius: 12))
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

/// Story 18-05 — what was logged for a meal: the option eaten, or the items
/// with their numbers ("Not in food table" for unknown ones).
struct LogSummary: View {
    let log: MealLog

    var body: some View {
        VStack(alignment: .leading, spacing: 2) {
            switch log.kind {
            case .asPlanned:
                Text("Ate as planned\(log.optionLabel.map { " · \($0)" } ?? "")")
                    .font(.thryveBodyMedium)
                    .foregroundStyle(Color.thryveAccent)
            case .items:
                ForEach(Array(log.items.enumerated()), id: \.offset) { _, item in
                    HStack {
                        Text("\(Self.amount(item.amount)) \(item.foodName ?? item.food)")
                            .font(.thryveBodyMedium)
                            .foregroundStyle(Color.thryveOnSurface)
                        Spacer()
                        Text(item.nutrients.map { "\(Int($0.kcal)) kcal" } ?? "Not in food table")
                            .font(.thryveLabelCaps)
                            .foregroundStyle(item.status == .unknown ? Color.thryveTertiaryFixedDim : Color.thryveOutline)
                    }
                }
            }
            Text("\(Int(log.totals.kcal)) kcal · \(Int(log.totals.protein)) g protein")
                .font(.thryveLabelCaps)
                .foregroundStyle(Color.thryveOnSurfaceVariant)
        }
        .frame(maxWidth: .infinity, alignment: .leading)
        .padding(.horizontal, Spacing.md)
        .padding(.vertical, Spacing.sm)
        .background(Color.thryveSurfaceContainerLow)
        .clipShape(UnevenRoundedRectangle(bottomLeadingRadius: 12, bottomTrailingRadius: 12))
    }

    static func amount(_ value: Double) -> String {
        value == value.rounded() ? String(Int(value)) : String(format: "%.1f", value)
    }
}
