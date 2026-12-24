import Foundation

/// A meal that was eaten.
struct Meal: Identifiable, Codable, Hashable {
    var id = UUID()
    var date: Date
    var title: String
    var vibe: Vibe?
    var recipeID: UUID?
    /// File name inside the photos folder.
    var photo: String?
}

/// A meal that is coming up.
struct PlannedMeal: Identifiable, Codable, Hashable {
    var id = UUID()
    var date: Date
    var recipeID: UUID
}

struct GroceryItem: Identifiable, Codable, Hashable {
    var id = UUID()
    var name: String
    var amount = ""
    var aisle = "Other"
    var isInCart = false
}

/// Compares ingredients by their words, so it works without AI.
enum Pantry {
    private static let filler: Set<String> = [
        "a", "an", "of", "the", "some", "few", "half", "bag", "box", "can", "tin", "jar", "bunch", "pack", "piece",
        "cup", "tbsp", "tsp", "tablespoon", "teaspoon", "g", "kg", "ml", "l", "oz", "lb", "pound", "gram", "clove",
        "fresh", "large", "small", "medium", "big", "about", "lot", "little", "left", "leftover", "chopped", "sliced",
        "diced", "minced", "to", "taste", "for", "or", "i", "have", "my", "bit", "handful", "pinch", "slice",
        "one", "two", "three", "four", "five", "six", "couple", "several",
    ]
    private static let staples: Set<String> = ["salt", "pepper", "water", "oil"]

    static func words(_ text: String) -> Set<String> {
        let all = text.lowercased().split { !$0.isLetter }.map { singular(String($0)) }
        return Set(all).subtracting(filler)
    }

    private static func singular(_ word: String) -> String {
        if word.count > 4, word.hasSuffix("oes") { return String(word.dropLast(2)) }
        if word.count > 4, word.hasSuffix("ies") { return word.dropLast(3) + "y" }
        if word.count > 3, word.hasSuffix("s"), !word.hasSuffix("ss") { return String(word.dropLast()) }
        return word
    }

    /// Splits "eggs, half a bag of spinach and rice" into separate items.
    static func items(_ text: String) -> [Set<String>] {
        text.replacing(" and ", with: ",")
            .split { $0 == "," || $0 == ";" || $0.isNewline }
            .map { words(String($0)) }
            .filter { !$0.isEmpty }
    }

    static func covers(_ ingredient: String, with items: [Set<String>]) -> Bool {
        let wanted = words(ingredient)
        if wanted.isEmpty || !wanted.isDisjoint(with: staples) && wanted.count <= 2 { return true }
        return items.contains { $0.isSubset(of: wanted) || wanted.isSubset(of: $0) }
    }

    static func missing(for recipe: Recipe, from pantry: String) -> [String] {
        let items = items(pantry)
        return recipe.ingredients.filter { !covers($0, with: items) }
    }
}
