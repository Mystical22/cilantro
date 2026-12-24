import Foundation

struct Recipe: Identifiable, Codable, Hashable {
    enum Shelf: String, Codable, CaseIterable {
        case mine
        case wantToTry
    }

    var id = UUID()
    var title = ""
    var shelf = Shelf.mine
    var ingredients: [String] = []
    var steps: [String] = []
    var notes = ""
    var cookedOn: [Date] = []

    var timesCooked: Int { cookedOn.count }

    /// Plain text version for sending to a friend.
    var shareText: String {
        var parts = [title]
        if !ingredients.isEmpty {
            parts.append(ingredients.map { "• \($0)" }.joined(separator: "\n"))
        }
        if !steps.isEmpty {
            parts.append(steps.enumerated().map { "\($0.offset + 1). \($0.element)" }.joined(separator: "\n"))
        }
        return parts.joined(separator: "\n\n")
    }
}

extension String {
    /// One entry per non-empty line, trimmed.
    var entries: [String] {
        split(whereSeparator: \.isNewline)
            .map { $0.trimmingCharacters(in: .whitespaces) }
            .filter { !$0.isEmpty }
    }
}
