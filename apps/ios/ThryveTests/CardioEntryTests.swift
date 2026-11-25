import XCTest
@testable import Thryve

/// Story 19-04 — timed cardio entries decode with their summary and show
/// by it; entries from before 19-04 read as sets.
final class CardioEntryTests: XCTestCase {
    func testATimedPlannerEntryDecodesItsSummary() throws {
        let json = """
        {"id":"e1","exerciseId":"x","name":"Incline Treadmill Walk","sets":1,"reps":40,"weight":null,"kind":"timed","summary":"40 min · 5.5 km/h · 6% incline · Zone 2"}
        """.data(using: .utf8)!
        let entry = try JSONDecoder().decode(PlannerExercise.self, from: json)
        XCTAssertTrue(entry.isTimed)
        XCTAssertEqual(entry.summary, "40 min · 5.5 km/h · 6% incline · Zone 2")
    }

    func testAnOldEntryReadsAsSets() throws {
        let json = """
        {"id":"e1","exerciseId":"x","name":"Squat","sets":4,"reps":8,"weight":60}
        """.data(using: .utf8)!
        let entry = try JSONDecoder().decode(PlannerExercise.self, from: json)
        XCTAssertFalse(entry.isTimed)
        XCTAssertNil(entry.summary)
    }

    func testTodaysTimedExerciseDecodesItsSummary() throws {
        let json = """
        {"id":"e1","exerciseId":"x","name":"Bike","sets":1,"reps":25,"weight":null,"isDone":false,"kind":"timed","summary":"6 × (1 min hard / 2 min easy) · 25 min"}
        """.data(using: .utf8)!
        let exercise = try JSONDecoder().decode(TodayWorkoutExercise.self, from: json)
        XCTAssertTrue(exercise.isTimed)
        XCTAssertEqual(exercise.summary, "6 × (1 min hard / 2 min easy) · 25 min")
    }
}
