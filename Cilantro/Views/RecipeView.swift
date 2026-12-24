import SwiftUI

struct RecipeView: View {
    let id: UUID

    @Environment(RecipeStore.self) private var store
    @Environment(\.dismiss) private var dismiss
    @State private var editing: Recipe?
    @State private var isRanking = false
    @State private var isDeleting = false

    var body: some View {
        ScrollView {
            if let recipe = store.book.recipe(id) {
                content(recipe)
            }
        }
        .background(Theme.night)
        .sheet(item: $editing) { RecipeEditor(recipe: $0) }
        .sheet(isPresented: $isRanking) { RankView(id: id) }
        .confirmationDialog("Delete this recipe?", isPresented: $isDeleting, titleVisibility: .visible) {
            Button("Delete", role: .destructive) {
                store.book.delete(id)
                dismiss()
            }
        }
    }

    private func content(_ recipe: Recipe) -> some View {
        VStack(alignment: .leading, spacing: 24) {
            VStack(alignment: .leading, spacing: 6) {
                Text(recipe.title).font(Theme.title)
                Text(summary(recipe)).font(Theme.label)
            }
            if !recipe.ingredients.isEmpty {
                section("Ingredients") {
                    ForEach(recipe.ingredients.indices, id: \.self) { Text(recipe.ingredients[$0]) }
                }
            }
            if !recipe.steps.isEmpty {
                section("Steps") {
                    ForEach(recipe.steps.indices, id: \.self) { i in
                        HStack(alignment: .firstTextBaseline) {
                            Text("\(i + 1).").font(Theme.label)
                            Text(recipe.steps[i])
                        }
                    }
                }
            }
            if !recipe.notes.isEmpty {
                section("Notes") { Text(recipe.notes) }
            }
            VStack(spacing: 10) {
                Button("I cooked this") {
                    store.book.markCooked(id)
                    if store.book.rank(of: id) == nil { rank() }
                }
                .buttonStyle(PaperButton())
                if canRank(recipe) {
                    Button(store.book.rank(of: id) == nil ? "Rank it" : "Rank it again", action: rank)
                        .buttonStyle(QuietButton())
                }
            }
        }
        .foregroundStyle(Theme.cream)
        .frame(maxWidth: .infinity, alignment: .leading)
        .padding(20)
        .toolbar {
            ShareLink(item: recipe.shareText)
            Menu("More", systemImage: "ellipsis") {
                Button("Edit", systemImage: "pencil") { editing = recipe }
                Button("Delete", systemImage: "trash", role: .destructive) { isDeleting = true }
            }
        }
    }

    private func section(_ title: String, @ViewBuilder rows: () -> some View) -> some View {
        VStack(alignment: .leading, spacing: 10) {
            Text(title).font(Theme.heading)
            rows()
        }
    }

    private func summary(_ recipe: Recipe) -> String {
        if let rank = store.book.rank(of: id) { return "no. \(rank), cooked \(recipe.timesCooked)x" }
        if recipe.timesCooked > 0 { return "cooked \(recipe.timesCooked)x" }
        return recipe.shelf == .wantToTry ? "want to try" : "not cooked yet"
    }

    /// Ranking again only makes sense with something else to compare against.
    private func canRank(_ recipe: Recipe) -> Bool {
        recipe.timesCooked > 0 && (store.book.rank(of: id) == nil || store.book.ranking.count > 1)
    }

    /// The first recipe has nothing to compare with, so it goes straight in.
    private func rank() {
        if let position = store.book.ranker(for: id).position {
            store.book.place(id, at: position)
        } else {
            isRanking = true
        }
    }
}
