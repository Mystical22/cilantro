import Foundation

/// Works out what to buy. The sums are done here because the AI gets them wrong.
enum Shopping {
    struct Amount: Equatable {
        var number: Double?
        var unit: String
        var name: String
    }

    private static let units: [String: String] = [
        "g": "g", "gram": "g", "grams": "g", "kg": "kg", "ml": "ml", "l": "l", "oz": "oz", "lb": "lb", "lbs": "lb", "pound": "lb", "pounds": "lb",
        "cup": "cup", "cups": "cup", "tbsp": "tbsp", "tablespoon": "tbsp", "tablespoons": "tbsp",
        "tsp": "tsp", "teaspoon": "tsp", "teaspoons": "tsp", "clove": "clove", "cloves": "clove",
        "can": "can", "cans": "can", "pack": "pack", "packs": "pack", "bunch": "bunch", "slice": "slice", "slices": "slice",
    ]
    private static let fractions: [Character: Double] = ["½": 0.5, "¼": 0.25, "¾": 0.75, "⅓": 1.0 / 3, "⅔": 2.0 / 3]

    /// "1 1/2 cups of milk" becomes 1.5, cup, milk.
    static func parse(_ ingredient: String) -> Amount {
        var text = ingredient.lowercased()
        for (sign, value) in fractions { text = text.replacing(String(sign), with: " \(value) ") }
        // Separate "200g" into "200 g".
        text = text.replacing(/(\d)([a-z])/) { "\($0.1) \($0.2)" }
        var parts = text.split(separator: " ").map(String.init)
        var number: Double?
        while let first = parts.first, let value = value(first) {
            number = (number ?? 0) + value
            parts.removeFirst()
        }
        var unit = ""
        if number != nil, let first = parts.first, let known = units[first.trimmingCharacters(in: .punctuationCharacters)] {
            unit = known
            parts.removeFirst()
        }
        if parts.first == "of" { parts.removeFirst() }
        return Amount(number: number, unit: unit, name: parts.joined(separator: " "))
    }

    private static func value(_ text: String) -> Double? {
        if let number = Double(text) { return number }
        let halves = text.split(separator: "/").compactMap { Double($0) }
        return halves.count == 2 && halves[1] != 0 ? halves[0] / halves[1] : nil
    }

    /// Adds up everything the recipes need that isn't at home.
    static func list(for recipes: [Recipe], pantry: String) -> [GroceryItem] {
        let home = Pantry.items(pantry)
        var order: [Set<String>] = []
        var found: [Set<String>: [Amount]] = [:]
        for ingredient in recipes.flatMap(\.ingredients) where !Pantry.covers(ingredient, with: home) {
            let amount = parse(ingredient), key = Pantry.words(amount.name)
            if found[key] == nil { order.append(key) }
            found[key, default: []].append(amount)
        }
        return order.map { key in
            let amounts = found[key]!
            return GroceryItem(name: amounts[0].name, amount: total(amounts))
        }
    }

    /// Different units can't be added, so they're listed side by side: "200 g + 1 cup".
    private static func total(_ amounts: [Amount]) -> String {
        var sums: [(unit: String, number: Double)] = []
        for amount in amounts {
            guard let number = amount.number else { continue }
            if let i = sums.firstIndex(where: { $0.unit == amount.unit }) {
                sums[i].number += number
            } else {
                sums.append((amount.unit, number))
            }
        }
        return sums.map { sum in
            let number = sum.number.formatted(.number.precision(.fractionLength(0...2)))
            return sum.unit.isEmpty ? number : "\(number) \(sum.unit)"
        }.joined(separator: " + ")
    }

    /// Ingredients used by more than one of the recipes.
    static func shared(in recipes: [Recipe]) -> [(name: String, recipes: [String])] {
        var order: [Set<String>] = []
        var uses: [Set<String>: (name: String, recipes: [String])] = [:]
        for recipe in recipes {
            for ingredient in recipe.ingredients {
                let name = parse(ingredient).name, key = Pantry.words(name)
                if key.isEmpty || uses[key]?.recipes.contains(recipe.title) == true { continue }
                if uses[key] == nil { order.append(key) }
                uses[key, default: (name, [])].recipes.append(recipe.title)
            }
        }
        return order.compactMap { uses[$0] }.filter { $0.recipes.count > 1 }
    }

    /// Another recipe that needs little more than what's already being bought.
    static func goesWell(with chosen: [Recipe], from all: [Recipe], pantry: String) -> (recipe: Recipe, extra: [String])? {
        guard !chosen.isEmpty else { return nil }
        let bought = pantry + "\n" + chosen.flatMap(\.ingredients).map { parse($0).name }.joined(separator: "\n")
        return all
            .filter { recipe in !recipe.ingredients.isEmpty && !chosen.contains { $0.id == recipe.id } }
            .map { ($0, Pantry.missing(for: $0, from: bought)) }
            .filter { $0.1.count <= 2 && $0.1.count < $0.0.ingredients.count }
            .min { $0.1.count < $1.1.count }
    }
}
