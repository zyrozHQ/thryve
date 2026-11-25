import Foundation

enum HTTPMethod: String {
    case get = "GET"
    case post = "POST"
    case put = "PUT"
    case patch = "PATCH"
    case delete = "DELETE"
}

/// A typed request definition — path is relative to `APIClient`'s base URL
/// (which already includes the backend's `/api` prefix). `body` is
/// pre-encoded JSON `Data` (not a generic `Encodable` property, since a
/// protocol-typed stored property can't hold that directly) — see the
/// `physicalBaseline` factory below for the encode-at-construction pattern.
struct Endpoint {
    let path: String
    let method: HTTPMethod
    let queryItems: [URLQueryItem]
    let body: Data?

    init(path: String, method: HTTPMethod, queryItems: [URLQueryItem] = [], body: Data? = nil) {
        self.path = path
        self.method = method
        self.queryItems = queryItems
        self.body = body
    }

    static let health = Endpoint(path: "health", method: .get)

    /// Catch-up habit sweep — see `HabitSweepRepository`.
    static let sweepHabits = Endpoint(path: "habits/sweep", method: .post)

    static func physicalBaseline(_ dto: UpdatePhysicalBaselineRequest) throws -> Endpoint {
        let body = try JSONEncoder().encode(dto)
        return Endpoint(path: "profile/physical-baseline", method: .post, body: body)
    }

    static let profile = Endpoint(path: "profile", method: .get)

    /// Story 11-01 — the daily weight log.
    static let weightLogs = Endpoint(path: "weight-logs", method: .get)

    /// Story 11-02 — `from` must already be "YYYY-MM-DD".
    static func weightLogs(from: String) -> Endpoint {
        Endpoint(path: "weight-logs", method: .get, queryItems: [URLQueryItem(name: "from", value: from)])
    }

    static func logTodayWeight(_ request: LogWeightRequest) throws -> Endpoint {
        let body = try JSONEncoder().encode(request)
        return Endpoint(path: "weight-logs/today", method: .put, body: body)
    }

    static func updateProfile(_ request: UpdateProfileRequest) throws -> Endpoint {
        let body = try JSONEncoder().encode(request)
        return Endpoint(path: "profile", method: .patch, body: body)
    }

    static func createAvatarUploadUrl(contentType: String) throws -> Endpoint {
        let body = try JSONEncoder().encode(["contentType": contentType])
        return Endpoint(path: "profile/avatar/upload-url", method: .post, body: body)
    }

    static func confirmAvatarUpload(key: String) throws -> Endpoint {
        let body = try JSONEncoder().encode(["key": key])
        return Endpoint(path: "profile/avatar/confirm", method: .post, body: body)
    }

    /// `bodyPart: nil` means "All" — the filter is simply omitted, matching
    /// the backend's own `GET /exercises` contract (no literal "All" value).
    static func exercises(bodyPart: String?, search: String?, page: Int, limit: Int) -> Endpoint {
        var items = [
            URLQueryItem(name: "page", value: String(page)),
            URLQueryItem(name: "limit", value: String(limit)),
        ]
        if let bodyPart, !bodyPart.isEmpty {
            items.append(URLQueryItem(name: "bodyPart", value: bodyPart))
        }
        if let search, !search.isEmpty {
            items.append(URLQueryItem(name: "search", value: search))
        }
        return Endpoint(path: "exercises", method: .get, queryItems: items)
    }

    static func relatedExercises(id: String) -> Endpoint {
        Endpoint(path: "exercises/\(id)/related", method: .get)
    }

    static func exercise(id: String) -> Endpoint {
        Endpoint(path: "exercises/\(id)", method: .get)
    }

    static func createHabit(_ request: CreateHabitRequest) throws -> Endpoint {
        let body = try JSONEncoder().encode(request)
        return Endpoint(path: "habits", method: .post, body: body)
    }

    static let habits = Endpoint(path: "habits", method: .get)

    static func updateHabit(id: String, _ request: CreateHabitRequest) throws -> Endpoint {
        let body = try JSONEncoder().encode(request)
        return Endpoint(path: "habits/\(id)", method: .patch, body: body)
    }

    static func deleteHabit(id: String) -> Endpoint {
        Endpoint(path: "habits/\(id)", method: .delete)
    }

    /// `date` must already be "YYYY-MM-DD" — see `HabitRepository.fetchDueHabits`.
    static func dueHabits(date: String) -> Endpoint {
        Endpoint(path: "habits/due", method: .get, queryItems: [URLQueryItem(name: "date", value: date)])
    }

    /// `date` must be today's "YYYY-MM-DD" — the backend rejects any other
    /// date (Story 04-02, Criterion 4).
    static func markHabitDone(id: String, date: String) -> Endpoint {
        Endpoint(path: "habits/\(id)/completions/\(date)", method: .post)
    }

    static func unmarkHabitDone(id: String, date: String) -> Endpoint {
        Endpoint(path: "habits/\(id)/completions/\(date)", method: .delete)
    }

    static func planner(day: DayOfWeek) -> Endpoint {
        Endpoint(path: "planner/\(day.rawValue)", method: .get)
    }

    static func addPlannerExercise(day: DayOfWeek, exerciseId: String) throws -> Endpoint {
        let body = try JSONEncoder().encode(AddPlannerExerciseRequest(exerciseId: exerciseId))
        return Endpoint(path: "planner/\(day.rawValue)/exercises", method: .post, body: body)
    }

    static func updatePlannerExercise(day: DayOfWeek, entryId: String, sets: Int, reps: Int, weight: Double?) throws -> Endpoint {
        let body = try JSONEncoder().encode(UpdatePlannerExerciseRequest(sets: sets, reps: reps, weight: weight))
        return Endpoint(path: "planner/\(day.rawValue)/exercises/\(entryId)", method: .patch, body: body)
    }

    static func deletePlannerExercise(day: DayOfWeek, entryId: String) -> Endpoint {
        Endpoint(path: "planner/\(day.rawValue)/exercises/\(entryId)", method: .delete)
    }

    /// Story 14-01 — appends `sourceDay`'s exercises to `day`.
    static func clonePlannerDay(day: DayOfWeek, sourceDay: DayOfWeek) -> Endpoint {
        Endpoint(path: "planner/\(day.rawValue)/clone-from/\(sourceDay.rawValue)", method: .post)
    }

    // MARK: - Story 17-01/17-02 — one-time plans by date ("YYYY-MM-DD")

    static func datedPlan(date: String) -> Endpoint {
        Endpoint(path: "planner/dates/\(date)", method: .get)
    }

    static func resetDatedPlan(date: String) -> Endpoint {
        Endpoint(path: "planner/dates/\(date)", method: .delete)
    }

    static func addDatedExercise(date: String, exerciseId: String) throws -> Endpoint {
        let body = try JSONEncoder().encode(AddPlannerExerciseRequest(exerciseId: exerciseId))
        return Endpoint(path: "planner/dates/\(date)/exercises", method: .post, body: body)
    }

    static func updateDatedExercise(date: String, entryId: String, sets: Int, reps: Int, weight: Double?) throws -> Endpoint {
        let body = try JSONEncoder().encode(UpdatePlannerExerciseRequest(sets: sets, reps: reps, weight: weight))
        return Endpoint(path: "planner/dates/\(date)/exercises/\(entryId)", method: .patch, body: body)
    }

    static func deleteDatedExercise(date: String, entryId: String) -> Endpoint {
        Endpoint(path: "planner/dates/\(date)/exercises/\(entryId)", method: .delete)
    }

    static func swapDatedExercise(date: String, entryId: String, exerciseId: String) throws -> Endpoint {
        let body = try JSONEncoder().encode(AddPlannerExerciseRequest(exerciseId: exerciseId))
        return Endpoint(path: "planner/dates/\(date)/exercises/\(entryId)/swap", method: .post, body: body)
    }

    static func makeDatedPlanRecurring(date: String, day: DayOfWeek, mode: MakeRecurringMode) throws -> Endpoint {
        let body = try JSONEncoder().encode(MakeRecurringRequest(day: day, mode: mode))
        return Endpoint(path: "planner/dates/\(date)/make-recurring", method: .post, body: body)
    }

    static func moveDatedPlan(from: String, to: String) throws -> Endpoint {
        let body = try JSONEncoder().encode(MoveDatedPlanRequest(to: to))
        return Endpoint(path: "planner/dates/\(from)/move", method: .post, body: body)
    }

    static let todayWorkoutSession = Endpoint(path: "workout-sessions/today", method: .get)

    /// Story 18-04 — one date's effective diet plan ("YYYY-MM-DD").
    static func dietDay(date: String) -> Endpoint {
        Endpoint(path: "diet/days/\(date)", method: .get)
    }

    static let dietRules = Endpoint(path: "diet/rules", method: .get)

    /// Story 19-03 — the weight goal (null when none).
    static let goal = Endpoint(path: "goal", method: .get)

    // Story 18-05 — logging today's food; every write returns the whole day.
    static func calculateFood(_ request: FoodItemsRequest) throws -> Endpoint {
        Endpoint(path: "diet/calculate", method: .post, body: try JSONEncoder().encode(request))
    }

    static func logDietMeal(date: String, mealId: String, _ request: LogMealRequest) throws -> Endpoint {
        Endpoint(path: "diet/days/\(date)/meals/\(mealId)/log", method: .put, body: try JSONEncoder().encode(request))
    }

    static func clearDietMealLog(date: String, mealId: String) -> Endpoint {
        Endpoint(path: "diet/days/\(date)/meals/\(mealId)/log", method: .delete)
    }

    static func addDietExtra(date: String, _ request: FoodItemsRequest) throws -> Endpoint {
        Endpoint(path: "diet/days/\(date)/extras", method: .post, body: try JSONEncoder().encode(request))
    }

    static func deleteDietExtra(date: String, id: String) -> Endpoint {
        Endpoint(path: "diet/days/\(date)/extras/\(id)", method: .delete)
    }

    static func searchFoods(_ query: String) -> Endpoint {
        Endpoint(path: "diet/foods", method: .get, queryItems: [URLQueryItem(name: "search", value: query), URLQueryItem(name: "limit", value: "30")])
    }

    static func setWorkoutExerciseDone(exerciseId: String, isDone: Bool) throws -> Endpoint {
        let body = try JSONEncoder().encode(SetWorkoutExerciseDoneRequest(isDone: isDone))
        return Endpoint(path: "workout-sessions/today/exercises/\(exerciseId)", method: .patch, body: body)
    }

    static let completeTodayWorkoutSession = Endpoint(path: "workout-sessions/today/complete", method: .post)

    /// Story 08-03 — `date` must already be "YYYY-MM-DD".
    static func workoutDay(date: String) -> Endpoint {
        Endpoint(path: "workout-sessions/day/\(date)", method: .get)
    }

    /// Story 06-04 — same presigned-URL round trip as the avatar.
    static func createSelfieUploadUrl(contentType: String) throws -> Endpoint {
        let body = try JSONEncoder().encode(["contentType": contentType])
        return Endpoint(path: "workout-sessions/today/selfie/upload-url", method: .post, body: body)
    }

    static func confirmSelfieUpload(key: String) throws -> Endpoint {
        let body = try JSONEncoder().encode(["key": key])
        return Endpoint(path: "workout-sessions/today/selfie/confirm", method: .post, body: body)
    }

    /// Story 07-01 — `from`/`to` must already be "YYYY-MM-DD" when present.
    static func workoutSessions(search: String?, from: String?, to: String?, page: Int, limit: Int) -> Endpoint {
        var items = [
            URLQueryItem(name: "page", value: String(page)),
            URLQueryItem(name: "limit", value: String(limit)),
        ]
        if let search, !search.isEmpty {
            items.append(URLQueryItem(name: "search", value: search))
        }
        if let from {
            items.append(URLQueryItem(name: "from", value: from))
        }
        if let to {
            items.append(URLQueryItem(name: "to", value: to))
        }
        return Endpoint(path: "workout-sessions", method: .get, queryItems: items)
    }

    static func workoutSession(id: String) -> Endpoint {
        Endpoint(path: "workout-sessions/\(id)", method: .get)
    }

    /// `from`/`to` must already be "YYYY-MM-DD". Declared before `:id` on
    /// the backend, matching this app's own convention of routing on the
    /// server side rather than needing anything special here.
    static func weekSummary(from: String, to: String) -> Endpoint {
        Endpoint(path: "workout-sessions/week-summary", method: .get, queryItems: [
            URLQueryItem(name: "from", value: from),
            URLQueryItem(name: "to", value: to),
        ])
    }
}
