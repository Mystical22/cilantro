import Foundation
import Testing
@testable import CilantroCore

@Test func rankerFindsEveryPosition() {
    let ranked = (0..<20).map { _ in UUID() }
    for target in 0...ranked.count {
        var ranker = Ranker(ranked: ranked)
        var questions = 0
        while let opponent = ranker.opponent {
            ranker.answer(newOneIsBetter: target <= ranked.firstIndex(of: opponent)!)
            questions += 1
        }
        #expect(ranker.position == target)
        #expect(questions <= 5)
    }
}

@Test func firstRecipeNeedsNoQuestions() {
    #expect(Ranker(ranked: []).position == 0)
}

@Test func cookingMovesRecipeOffWantToTry() {
    var book = RecipeBook()
    let ramen = Recipe(title: "Ramen", shelf: .wantToTry)
    book.save(ramen)
    book.markCooked(ramen.id)
    #expect(book.recipes(on: .wantToTry).isEmpty)
    #expect(book.recipe(ramen.id)?.timesCooked == 1)
}

@Test func rankedRecipesComeFirst() {
    var book = RecipeBook()
    let a = Recipe(title: "Apple pie"), b = Recipe(title: "Bibimbap"), c = Recipe(title: "Curry")
    [a, b, c].forEach { book.save($0) }
    book.place(b.id, at: 0)
    book.place(c.id, at: 0)
    #expect(book.recipes(on: .mine).map(\.title) == ["Curry", "Bibimbap", "Apple pie"])
    book.place(c.id, at: 1)
    #expect(book.rank(of: c.id) == 2)
}

@Test func leavingMyRecipesClearsRank() {
    var book = RecipeBook()
    var a = Recipe(title: "Apple pie")
    let b = Recipe(title: "Bibimbap")
    book.save(a); book.save(b)
    book.place(a.id, at: 0); book.place(b.id, at: 1)
    a.shelf = .wantToTry
    book.save(a)
    #expect(book.rank(of: a.id) == nil)
    book.delete(b.id)
    #expect(book.ranking.isEmpty)
}

@Test func textBecomesEntries() {
    #expect("2 eggs\n\n  rice \n".entries == ["2 eggs", "rice"])
}

@Test func shareTextReadsLikeARecipe() {
    let r = Recipe(title: "Eggs", ingredients: ["2 eggs"], steps: ["Crack", "Fry"])
    #expect(r.shareText == "Eggs\n\n• 2 eggs\n\n1. Crack\n2. Fry")
}

@MainActor @Test func storeSavesAndReloads() throws {
    let file = URL.temporaryDirectory.appending(path: "\(UUID()).json")
    defer { try? FileManager.default.removeItem(at: file) }
    let store = RecipeStore(file: file)
    store.book.save(Recipe(title: "Dumplings"))
    #expect(RecipeStore(file: file).book == store.book)
}

@MainActor @Test func unreadableFileIsKept() throws {
    let folder = URL.temporaryDirectory.appending(path: UUID().uuidString)
    try FileManager.default.createDirectory(at: folder, withIntermediateDirectories: true)
    defer { try? FileManager.default.removeItem(at: folder) }
    let file = folder.appending(path: "recipes.json")
    try Data("oops".utf8).write(to: file)
    let store = RecipeStore(file: file)
    store.book.save(Recipe(title: "New"))
    #expect(store.problem != nil)
    let kept = try FileManager.default.contentsOfDirectory(atPath: folder.path).filter { $0.contains("unreadable") }
    #expect(kept.count == 1)
    #expect(try String(contentsOf: folder.appending(path: kept[0]), encoding: .utf8) == "oops")
}

@Test func oldBooksStillOpen() throws {
    let id = UUID()
    let old = """
        {"recipes":[{"id":"\(id)","title":"Ramen","shelf":"mine","ingredients":["noodles"],"steps":[],"notes":"","cookedOn":[]}],"ranking":["\(id)"]}
        """
    let book = try JSONDecoder().decode(RecipeBook.self, from: Data(old.utf8))
    #expect(book.recipe(id)?.source == .own)
    #expect(book.meals.isEmpty)
}

@Test func pantryMatchesLooseWords() {
    let recipe = Recipe(title: "x", ingredients: ["2 salmon fillets", "3 tomatoes", "1 tbsp soy sauce", "pinch of salt", "200g rice"])
    #expect(Pantry.missing(for: recipe, from: "salmon, a few tomatoes and tomato sauce") == ["1 tbsp soy sauce", "200g rice"])
    #expect(Pantry.missing(for: recipe, from: "").count == 4)
}

@Test func loggingAMealCountsAsCooking() {
    var book = RecipeBook()
    let tacos = Recipe(title: "Tacos", shelf: .wantToTry)
    book.save(tacos)
    let day = Date.now
    book.plan = [PlannedMeal(date: day, recipeID: tacos.id)]
    let meal = Meal(date: day, title: "Tacos", recipeID: tacos.id)
    book.log(meal)
    #expect(book.recipe(tacos.id)?.timesCooked == 1)
    #expect(book.recipe(tacos.id)?.shelf == .mine)
    #expect(book.plan.isEmpty)
    #expect(book.meals(on: day) == [meal])
    book.deleteMeal(meal.id)
    #expect(book.recipe(tacos.id)?.timesCooked == 0)
}

@Test func deletingARecipeKeepsItsMeals() {
    var book = RecipeBook()
    let tacos = Recipe(title: "Tacos")
    book.save(tacos)
    book.log(Meal(date: .now, title: "Tacos", recipeID: tacos.id))
    book.delete(tacos.id)
    #expect(book.meals.count == 1)
    #expect(book.meals[0].recipeID == nil)
}

@Test func amountsAreRead() {
    #expect(Shopping.parse("1 1/2 cups of milk") == .init(number: 1.5, unit: "cup", name: "milk"))
    #expect(Shopping.parse("200g flour") == .init(number: 200, unit: "g", name: "flour"))
    #expect(Shopping.parse("½ onion") == .init(number: 0.5, unit: "", name: "onion"))
    #expect(Shopping.parse("parmesan") == .init(number: nil, unit: "", name: "parmesan"))
}

@Test func shoppingListAddsUp() {
    let ramen = Recipe(title: "Ramen", ingredients: ["2 eggs", "2 scallions", "1 pack noodles"])
    let cake = Recipe(title: "Cake", ingredients: ["3 eggs", "200g flour", "300 ml milk"])
    let list = Shopping.list(for: [ramen, cake], pantry: "milk")
    #expect(list.map { "\($0.name) \($0.amount)" } == ["eggs 5", "scallions 2", "noodles 1 pack", "flour 200 g"])
    #expect(Shopping.shared(in: [ramen, cake]).map(\.name) == ["eggs"])
}

@Test func suggestsARecipeForLeftovers() {
    let ramen = Recipe(title: "Ramen", ingredients: ["2 eggs", "2 scallions"])
    let rice = Recipe(title: "Egg fried rice", ingredients: ["2 eggs", "1 scallion", "200g rice"])
    let steak = Recipe(title: "Steak", ingredients: ["1 steak"])
    let match = Shopping.goesWell(with: [ramen], from: [ramen, steak, rice], pantry: "")
    #expect(match?.recipe.title == "Egg fried rice")
    #expect(match?.extra == ["200g rice"])
}

@Test func countsOnlyWhatIsStillPlanned() {
    let ramen = Recipe(title: "Ramen", ingredients: ["2 eggs"])
    let today = Date(timeIntervalSince1970: 1_800_000_000), day: TimeInterval = 86_400
    var book = RecipeBook()
    book.save(ramen)
    book.plan = [-2, 0, 3].map { PlannedMeal(date: today + $0 * day, recipeID: ramen.id) }
    #expect(book.timesPlanned(ramen.id, from: today) == 2)
    #expect(Shopping.list(for: [ramen, ramen], pantry: "").map(\.amount) == ["4"])
}
