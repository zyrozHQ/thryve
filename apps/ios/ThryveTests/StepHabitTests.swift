import XCTest
@testable import Thryve

/// Story 19-06 — a habit linked to Apple Health steps ticks itself once
/// today's steps reach its target; never unticks; shows progress.
final class StepHabitTests: XCTestCase {
    private func habit(_ id: String, target: Int?, isDone: Bool = false) -> Habit {
        var h = Habit(id: id, name: "Steps", icon: .flame, repeat: .daily, selectedDays: nil, timeOfDay: "20:00", remindersEnabled: false, remindBeforeMinutes: 10, streak: 0, isDone: isDone)
        h.healthLink = target.map { HabitHealthLink(metric: "steps", target: $0) }
        return h
    }

    func testTicksLinkedHabitsThatReachedTheirTarget() {
        let habits = [habit("a", target: 8000), habit("b", target: 12000), habit("c", target: nil), habit("d", target: 5000, isDone: true)]
        let toTick = StepHabits.habitsToTick(habits, steps: 9000)
        XCTAssertEqual(toTick.map(\.id), ["a"])
    }

    func testNothingWithoutAStepCount() {
        XCTAssertTrue(StepHabits.habitsToTick([habit("a", target: 100)], steps: nil).isEmpty)
    }

    func testProgressText() {
        XCTAssertEqual(StepHabits.progress(habit("a", target: 10000), steps: 7420), "7,420 / 10,000 steps")
        XCTAssertNil(StepHabits.progress(habit("c", target: nil), steps: 7420))
        XCTAssertEqual(StepHabits.progress(habit("a", target: 10000), steps: nil), "— / 10,000 steps")
    }
}
