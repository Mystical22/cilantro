import Foundation

struct RecipeBook: Codable, Equatable {
    private(set) var recipes: [Recipe] = []
    /// Best first. Only holds recipes that have been cooked and compared.
    private(set) var ranking: [UUID] = []

    func recipe(_ id: UUID) -> Recipe? {
        recipes.first { $0.id == id }
    }

    /// 1 is the best.
    func rank(of id: UUID) -> Int? {
        ranking.firstIndex(of: id).map { $0 + 1 }
    }

    /// Ranked recipes come first in order, then the rest by name.
    func recipes(on shelf: Recipe.Shelf) -> [Recipe] {
        recipes.filter { $0.shelf == shelf }.sorted { a, b in
            switch (rank(of: a.id), rank(of: b.id)) {
            case let (x?, y?): x < y
            case (_?, nil): true
            case (nil, _?): false
            case (nil, nil): a.title.localizedStandardCompare(b.title) == .orderedAscending
            }
        }
    }

    mutating func save(_ recipe: Recipe) {
        if let i = recipes.firstIndex(where: { $0.id == recipe.id }) {
            recipes[i] = recipe
        } else {
            recipes.append(recipe)
        }
        if recipe.shelf == .wantToTry {
            ranking.removeAll { $0 == recipe.id }
        }
    }

    mutating func delete(_ id: UUID) {
        recipes.removeAll { $0.id == id }
        ranking.removeAll { $0 == id }
    }

    /// Cooking something from "want to try" moves it to "my recipes".
    mutating func markCooked(_ id: UUID, on date: Date = .now) {
        guard let i = recipes.firstIndex(where: { $0.id == id }) else { return }
        recipes[i].cookedOn.append(date)
        recipes[i].shelf = .mine
    }

    /// A ranker for placing this recipe among the others.
    func ranker(for id: UUID) -> Ranker {
        Ranker(ranked: ranking.filter { $0 != id })
    }

    mutating func place(_ id: UUID, at position: Int) {
        guard recipe(id) != nil else { return }
        ranking.removeAll { $0 == id }
        ranking.insert(id, at: min(max(position, 0), ranking.count))
    }
}
