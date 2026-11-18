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
            date: date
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
            date: date
        )
    }
}
