import SwiftUI

/// Every color and font lives here, so a restyle only touches this file.
/// Based on the portfolio site: warm black, cut paper, serif titles, typewriter labels.
enum Theme {
    static let night = Color(hex: 0x151412)
    static let cream = Color(hex: 0xEFE9DC)
    static let ink = Color(hex: 0x2E2B25)
    static let cilantro = Color(hex: 0x8DB36B)
    static let stem = Color(hex: 0x3F5B31)

    static let title = Font.system(.largeTitle, design: .serif)
    static let heading = Font.system(.title2, design: .serif)
    static let label = Font.system(.subheadline, design: .monospaced)
}

extension Color {
    init(hex: UInt32) {
        self.init(
            red: Double(hex >> 16 & 0xFF) / 255,
            green: Double(hex >> 8 & 0xFF) / 255,
            blue: Double(hex & 0xFF) / 255
        )
    }
}

/// Paper cut with scissors: straight edges that aren't quite square.
struct CutPaper: Shape {
    func path(in r: CGRect) -> Path {
        Path { p in
            p.move(to: CGPoint(x: r.minX, y: r.minY + 3))
            p.addLine(to: CGPoint(x: r.maxX, y: r.minY))
            p.addLine(to: CGPoint(x: r.maxX - 3, y: r.maxY - 2))
            p.addLine(to: CGPoint(x: r.minX + 3, y: r.maxY))
            p.closeSubpath()
        }
    }
}

struct PaperButton: ButtonStyle {
    @Environment(\.isEnabled) private var isEnabled

    func makeBody(configuration: Configuration) -> some View {
        configuration.label
            .font(Theme.label)
            .foregroundStyle(Theme.ink)
            .padding(.horizontal, 20)
            .frame(maxWidth: .infinity, minHeight: 48)
            .background(configuration.isPressed ? Theme.cream : Theme.cilantro, in: CutPaper())
            .opacity(isEnabled ? 1 : 0.45)
    }
}

/// Text-only button for second choices, still easy to tap.
struct QuietButton: ButtonStyle {
    func makeBody(configuration: Configuration) -> some View {
        configuration.label
            .font(Theme.label)
            .foregroundStyle(Theme.cream)
            .padding(.horizontal, 20)
            .frame(minHeight: 44)
            .contentShape(Rectangle())
            .opacity(configuration.isPressed ? 0.6 : 1)
    }
}
