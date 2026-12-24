import Foundation

struct RecipeBook: Codable, Equatable {
    private(set) var recipes: [Recipe] = []
    /// Best first. Only holds recipes that have been cooked and compared.
    private(set) var ranking: [UUID] = []
    private(set) var meals: [Meal] = []
    var plan: [PlannedMeal] = []
    var groceries: [GroceryItem] = []
    /// What's at home, in the user's own words.
    var pantry = ""

    init() {}

    /// Lists added in later versions start empty when an older book is opened.
    init(from decoder: Decoder) throws {
        let c = try decoder.container(keyedBy: CodingKeys.self)
        recipes = try c.decode([Recipe].self, forKey: .recipes)
        ranking = try c.decode([UUID].self, forKey: .ranking)
        meals = try c.decodeIfPresent([Meal].self, forKey: .meals) ?? []
        plan = try c.decodeIfPresent([PlannedMeal].self, forKey: .plan) ?? []
        groceries = try c.decodeIfPresent([GroceryItem].self, forKey: .groceries) ?? []
        pantry = try c.decodeIfPresent(String.self, forKey: .pantry) ?? ""
    }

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
        plan.removeAll { $0.recipeID == id }
        for i in meals.indices where meals[i].recipeID == id { meals[i].recipeID = nil }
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

    // MARK: Meals

    func meals(on day: Date, calendar: Calendar = .current) -> [Meal] {
        meals.filter { calendar.isDate($0.date, inSameDayAs: day) }.sorted { $0.date < $1.date }
    }

    func plan(on day: Date, calendar: Calendar = .current) -> [PlannedMeal] {
        plan.filter { calendar.isDate($0.date, inSameDayAs: day) }
    }

    /// How often a recipe is still to be cooked, from today on.
    func timesPlanned(_ id: UUID, from today: Date = .now, calendar: Calendar = .current) -> Int {
        plan.count { $0.recipeID == id && $0.date >= calendar.startOfDay(for: today) }
    }

    /// A meal made from a saved recipe also counts as cooking it, and ticks it off that day's plan.
    mutating func log(_ meal: Meal, calendar: Calendar = .current) {
        meals.append(meal)
        guard let id = meal.recipeID else { return }
        markCooked(id, on: meal.date)
        if let i = plan.firstIndex(where: { $0.recipeID == id && calendar.isDate($0.date, inSameDayAs: meal.date) }) {
            plan.remove(at: i)
        }
    }

    mutating func deleteMeal(_ id: UUID) {
        guard let meal = meals.first(where: { $0.id == id }) else { return }
        meals.removeAll { $0.id == id }
        if let i = recipes.firstIndex(where: { $0.id == meal.recipeID }),
           let day = recipes[i].cookedOn.firstIndex(of: meal.date) {
            recipes[i].cookedOn.remove(at: day)
        }
    }
}
