import Foundation

enum Vibe: String, Codable, CaseIterable {
    case breakfast, lunch, dinner, dessert, snack, drink
}

struct Recipe: Identifiable, Codable, Hashable {
    enum Shelf: String, Codable, CaseIterable {
        case mine
        case wantToTry
    }

    enum Source: String, Codable, CaseIterable {
        case own, instagram, restaurant, link
    }

    var id = UUID()
    var title = ""
    var shelf = Shelf.mine
    var minutes: Int?
    var vibe: Vibe?
    var ingredients: [String] = []
    var steps: [String] = []
    var notes = ""
    var source = Source.own
    /// Where it was eaten, for restaurant dishes.
    var restaurant = ""
    var link: URL?
    var cookedOn: [Date] = []

    var timesCooked: Int { cookedOn.count }
    /// Saved from a reel or a restaurant, but not written up yet.
    var needsRecipe: Bool { ingredients.isEmpty && steps.isEmpty }

    /// Plain text version for sending to a friend.
    var shareText: String {
        var parts = [title]
        let facts = [vibe?.rawValue, minutes.map { "\($0) min" }].compactMap(\.self)
        if !facts.isEmpty { parts.append(facts.joined(separator: ", ")) }
        if !ingredients.isEmpty {
            parts.append(ingredients.map { "• \($0)" }.joined(separator: "\n"))
        }
        if !steps.isEmpty {
            parts.append(steps.enumerated().map { "\($0.offset + 1). \($0.element)" }.joined(separator: "\n"))
        }
        return parts.joined(separator: "\n\n")
    }
}

extension Recipe {
    /// Fields added in later versions fall back to their defaults, so older saved books still open.
    init(from decoder: Decoder) throws {
        let c = try decoder.container(keyedBy: CodingKeys.self)
        id = try c.decode(UUID.self, forKey: .id)
        title = try c.decode(String.self, forKey: .title)
        shelf = try c.decode(Shelf.self, forKey: .shelf)
        minutes = try c.decodeIfPresent(Int.self, forKey: .minutes)
        vibe = try c.decodeIfPresent(Vibe.self, forKey: .vibe)
        ingredients = try c.decodeIfPresent([String].self, forKey: .ingredients) ?? []
        steps = try c.decodeIfPresent([String].self, forKey: .steps) ?? []
        notes = try c.decodeIfPresent(String.self, forKey: .notes) ?? ""
        source = try c.decodeIfPresent(Source.self, forKey: .source) ?? .own
        restaurant = try c.decodeIfPresent(String.self, forKey: .restaurant) ?? ""
        link = try c.decodeIfPresent(URL.self, forKey: .link)
        cookedOn = try c.decodeIfPresent([Date].self, forKey: .cookedOn) ?? []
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
