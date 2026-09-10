import XCTest
@testable import Thryve

/// Best-effort smoke test, not a strict red/green TDD cycle — iOS's formal
/// TDD cycle isn't fully defined yet (see AGENTS.md). `AppTab` is deliberately
/// plain data (see its own doc comment) so the tab bar's order/icons/titles
/// are testable without a UI-testing framework.
final class TabBarSmokeTests: XCTestCase {
    func testFourTabsInCorrectOrder() {
        XCTAssertEqual(AppTab.allCases, [.workout, .habits, .library, .progress])
    }

    func testWorkoutIsFirstAndDefault() {
        XCTAssertEqual(AppTab.allCases.first, .workout)
    }

    func testEachTabHasATitleAndIcon() {
        for tab in AppTab.allCases {
            XCTAssertFalse(tab.title.isEmpty)
            XCTAssertFalse(tab.systemImage.isEmpty)
        }
    }
}
