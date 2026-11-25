import Foundation

/// Mirrors backend `HabitIcon` — the 6-option picker confirmed in
/// `docs/spec/spec.md#08--habits-tab-gap-closing`.
enum HabitIcon: String, Codable, CaseIterable, Identifiable {
    case waterDrop
    case flame
    case dumbbell
    case meditation
    case book
    case pill

    var id: String { rawValue }

    var displayName: String {
        switch self {
        case .waterDrop: "Water Drop"
        case .flame: "Flame"
        case .dumbbell: "Dumbbell"
        case .meditation: "Meditation"
        case .book: "Book"
        case .pill: "Pill"
        }
    }

    var systemImageName: String {
        switch self {
        case .waterDrop: "drop.fill"
        case .flame: "flame.fill"
        case .dumbbell: "dumbbell.fill"
        case .meditation: "figure.mind.and.body"
        case .book: "book.fill"
        case .pill: "pills.fill"
        }
    }
}

/// Mirrors backend `HabitRepeat` — Monthly was dropped from scope
/// (`docs/spec/spec.md#07`).
enum HabitRepeat: String, Codable, CaseIterable {
    case daily
    case specificDays
    /// Story 17-03 — due on one date only (`Habit.date`), no streak.
    case once
}

/// Story 19-01 — mirrors backend `HabitGroup`. Meals are not habits (they
/// live in the Diet tab, Epic 18).
enum HabitGroup: String, Codable, CaseIterable, Identifiable {
    case daily
    case supplements
    case health
    case other

    var id: String { rawValue }

    var title: String {
        switch self {
        case .daily: "Daily"
        case .supplements: "Supplements"
        case .health: "Health"
        case .other: "Other"
        }
    }
}

/// Mirrors backend `REMIND_BEFORE_MINUTES_OPTIONS` — the "Remind Me Before"
/// dropdown's fixed option set (`docs/spec/idea.md`).
let REMIND_BEFORE_MINUTES_OPTIONS = [5, 10, 15, 30, 60]

/// Mirrors backend `DayOfWeek`. `allCases` is already Monday-first order,
/// matching the M/T/W/T/F/S/S chip row in `docs/spec/idea.md`.
enum DayOfWeek: String, Codable, CaseIterable, Identifiable {
    case mon, tue, wed, thu, fri, sat, sun

    var id: String { rawValue }

    /// Single-letter chip label — same style as the Exercise Planner's
    /// day-of-week chips per `docs/spec/idea.md`.
    var shortLabel: String {
        switch self {
        case .mon: "M"
        case .tue: "T"
        case .wed: "W"
        case .thu: "T"
        case .fri: "F"
        case .sat: "S"
        case .sun: "S"
        }
    }

    /// 3-letter form for a habit row's schedule line (`docs/spec/idea.md`'s
    /// "MON/WED/FRI" example) — distinct from `shortLabel`, which is
    /// ambiguous on its own (Tue/Thu both start with T).
    var abbreviation: String {
        switch self {
        case .mon: "MON"
        case .tue: "TUE"
        case .wed: "WED"
        case .thu: "THU"
        case .fri: "FRI"
        case .sat: "SAT"
        case .sun: "SUN"
        }
    }

    /// Full name, e.g. "FRIDAY" — the Planner add-exercise flow's CTA copy
    /// (Story 05-02, `docs/spec/spec.md#04`: "ADD TO FRIDAY'S PLAN"), which
    /// spells the day out in full rather than using `abbreviation`.
    var fullName: String {
        switch self {
        case .mon: "MONDAY"
        case .tue: "TUESDAY"
        case .wed: "WEDNESDAY"
        case .thu: "THURSDAY"
        case .fri: "FRIDAY"
        case .sat: "SATURDAY"
        case .sun: "SUNDAY"
        }
    }

    /// Today's day-of-week in the device's current calendar — the Exercise
    /// Planner's (Story 05-01) default selected day when it first opens.
    static var today: DayOfWeek {
        // Calendar's `.weekday` component is 1 = Sunday ... 7 = Saturday.
        switch Calendar.current.component(.weekday, from: Date()) {
        case 1: .sun
        case 2: .mon
        case 3: .tue
        case 4: .wed
        case 5: .thu
        case 6: .fri
        default: .sat
        }
    }
}

/// Mirrors backend `CreateHabitDto` — the write body for `POST /habits`.
/// `selectedDays` is only encoded when non-nil; the service drops it
/// server-side anyway for a Daily habit, but omitting it here keeps the
/// wire payload honest about what a Daily habit actually needs.
struct CreateHabitRequest: Encodable {
    let name: String
    let icon: HabitIcon
    // Backtick-escaped — `repeat` is a Swift keyword, but escaping it keeps
    // the property name a literal match for the JSON field, no custom
    // `CodingKeys` needed.
    let `repeat`: HabitRepeat
    let selectedDays: [DayOfWeek]?
    let timeOfDay: String
    let remindersEnabled: Bool
    let remindBeforeMinutes: Int
    /// Story 17-03 — "YYYY-MM-DD", only for One time; omitted from the JSON when nil.
    var date: String? = nil
    /// Story 19-01 — "" clears it.
    var note: String? = nil
    var group: HabitGroup? = nil
}

/// Mirrors backend `HabitResponseDto`. `streak` is the real per-day-aware
/// calculation (Story 04-03), computed fresh on every fetch. `isDone` is
/// only ever set by `fetchDueHabits` — "done" is meaningless without a
/// specific date, so every other fetch leaves it nil rather than `false`.
struct Habit: Decodable, Identifiable, Hashable {
    let id: String
    let name: String
    let icon: HabitIcon
    let `repeat`: HabitRepeat
    let selectedDays: [DayOfWeek]?
    let timeOfDay: String
    let remindersEnabled: Bool
    let remindBeforeMinutes: Int
    let streak: Int
    let isDone: Bool?
    /// Story 17-03 — "YYYY-MM-DD" for a One time habit, nil otherwise.
    var date: String? = nil
    /// Story 19-01 — a short target or note ("3.5 L", "with lunch").
    var note: String? = nil
    /// Story 19-01 — nil from a backend before 19-01 (reads as Daily).
    var group: HabitGroup? = nil
    /// Story 19-06 — ticked from Apple Health steps on the phone.
    var healthLink: HabitHealthLink? = nil

    var displayGroup: HabitGroup { group ?? .daily }

    /// "Water — 3.5 L".
    var titleWithNote: String {
        guard let note, !note.isEmpty else { return name }
        return "\(name) — \(note)"
    }

    /// Story 04-02/04-03: `WorkoutViewModel.toggleHabit`'s optimistic-update
    /// helpers — `Habit`'s fields are all `let`, so flipping `isDone` or
    /// nudging `streak` needs a full copy rather than a mutation.
    func withIsDone(_ isDone: Bool) -> Habit {
        Habit(
            id: id,
            name: name,
            icon: icon,
            repeat: `repeat`,
            selectedDays: selectedDays,
            timeOfDay: timeOfDay,
            remindersEnabled: remindersEnabled,
            remindBeforeMinutes: remindBeforeMinutes,
            streak: streak,
            isDone: isDone,
            date: date,
            note: note,
            group: group,
            healthLink: healthLink
        )
    }

    func withStreak(_ streak: Int) -> Habit {
        Habit(
            id: id,
            name: name,
            icon: icon,
            repeat: `repeat`,
            selectedDays: selectedDays,
            timeOfDay: timeOfDay,
            remindersEnabled: remindersEnabled,
            remindBeforeMinutes: remindBeforeMinutes,
            // Story 17-03 — a one-time habit has no streak.
            streak: `repeat` == .once ? 0 : max(0, streak),
            isDone: isDone,
            date: date,
            note: note,
            group: group,
            healthLink: healthLink
        )
    }
}

/// Story 19-01 — habits grouped for the Habits list and the Dashboard:
/// Daily, Supplements, Health, Other (empty ones hidden), then One time.
enum HabitGrouping {
    struct Group: Equatable {
        let title: String
        let habits: [Habit]
    }

    static func groups(_ habits: [Habit]) -> [Group] {
        var result: [Group] = HabitGroup.allCases.compactMap { group in
            let members = habits.filter { $0.repeat != .once && $0.displayGroup == group }
            return members.isEmpty ? nil : Group(title: group.title.uppercased(), habits: members)
        }
        let oneTime = habits.filter { $0.repeat == .once }
        if !oneTime.isEmpty { result.append(Group(title: "ONE TIME", habits: oneTime)) }
        return result
    }
}

/// Story 19-06 — mirrors the backend's `healthLink`.
struct HabitHealthLink: Codable, Hashable {
    let metric: String
    let target: Int
}

/// Story 19-06 — the pure part of ticking step habits from Apple Health.
enum StepHabits {
    /// Not-yet-done habits linked to steps whose target today's steps reach.
    static func habitsToTick(_ habits: [Habit], steps: Double?) -> [Habit] {
        guard let steps else { return [] }
        return habits.filter { habit in
            guard let link = habit.healthLink, link.metric == "steps", !(habit.isDone ?? false) else { return false }
            return steps >= Double(link.target)
        }
    }

    /// "7,420 / 10,000 steps".
    static func progress(_ habit: Habit, steps: Double?) -> String? {
        guard let link = habit.healthLink, link.metric == "steps" else { return nil }
        let format = { (value: Int) in value.formatted(.number.locale(Locale(identifier: "en_US"))) }
        let current = steps.map { format(Int($0)) } ?? "—"
        return "\(current) / \(format(link.target)) steps"
    }
}
