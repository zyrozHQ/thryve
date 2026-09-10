import SwiftUI

/// Placeholder system-font mapping for docs/spec/design-system.md's type
/// scale. The real Bebas Neue / Hanken Grotesk / JetBrains Mono font files
/// aren't bundled yet — swap these for the real custom fonts once actual
/// screen design work begins; this story only needs empty placeholder screens.
extension Font {
    static let thryveHeadlineLarge = Font.system(size: 32, weight: .bold)
    static let thryveBodyMedium = Font.system(size: 16, weight: .regular)
    static let thryveLabelCaps = Font.system(size: 12, weight: .bold).monospaced()
}
