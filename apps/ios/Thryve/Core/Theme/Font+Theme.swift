import SwiftUI

/// Ports docs/spec/design-system.md's type scale. Bebas Neue (bundled for
/// Story 01-01's splash screen) is the app-wide headline font per the design
/// system, not splash-exclusive — Hanken Grotesk (body) / JetBrains Mono
/// (labels) aren't bundled yet, so those two stay system-font placeholders
/// until real screen design work needs them.
extension Font {
    static let thryveHeadlineLarge = Font.custom("BebasNeue-Regular", size: 32)
    static let thryveBodyMedium = Font.system(size: 16, weight: .regular)
    static let thryveLabelCaps = Font.system(size: 12, weight: .bold).monospaced()
}
