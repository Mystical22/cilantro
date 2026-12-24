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
