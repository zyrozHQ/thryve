import Foundation

/// Story 19-03 — mirrors `GET /goal`: the weight goal with a deadline, the
/// target for each weekly weigh-in, and how the latest weigh-in compares.
struct WeightGoal: Decodable, Equatable {
    let startDate: String
    let startWeightKg: Double
    let targetDate: String
    let targetWeightKg: Double
    let weighInDay: DayOfWeek
    let checkpoints: [GoalCheckpoint]
    let progress: GoalProgress
}

struct GoalCheckpoint: Decodable, Equatable {
    let date: String
    let targetKg: Double
}

struct WeighIn: Decodable, Equatable {
    let date: String
    let weightKg: Double
}

struct GoalProgress: Decodable, Equatable {
    let latestWeighIn: WeighIn?
    let checkpoint: GoalCheckpoint?
    /// nil until there's a weigh-in.
    let onTrack: Bool?
    let behindKg: Double?
    let daysLeft: Int
}
