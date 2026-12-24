import SwiftUI

struct RecipeView: View {
    let id: UUID

    @Environment(RecipeStore.self) private var store
    @Environment(\.dismiss) private var dismiss
    @State private var editing: Recipe?
    @State private var isRanking = false
    @State private var isDeleting = false
    @State private var isWriting = false
    @State private var draft: Recipe?

    var body: some View {
        ScrollView {
            if let recipe = store.book.recipe(id) {
                content(recipe)
            }
        }
        .background(Theme.night)
        .sheet(item: $editing) { RecipeEditor(recipe: $0) }
        .sheet(item: $draft) { RecipeEditor(recipe: $0) }
        .sheet(isPresented: $isWriting) {
            if let recipe = store.book.recipe(id) { SmartAddView(recipe: recipe) }
        }
        .sheet(isPresented: $isRanking) { RankView(id: id) }
        .confirmationDialog(Words.deleteTitle, isPresented: $isDeleting, titleVisibility: .visible) {
            Button("Delete", role: .destructive) {
                store.book.delete(id)
                dismiss()
            }
        } message: {
            Text(Words.deleteWarning)
        }
    }

    private func content(_ recipe: Recipe) -> some View {
        VStack(alignment: .leading, spacing: 24) {
            VStack(alignment: .leading, spacing: 6) {
                Text(recipe.title).font(Theme.title)
                Text(summary(recipe)).font(Theme.label)
                if !facts(recipe).isEmpty { Text(facts(recipe)).font(Theme.label) }
                if let link = recipe.link {
                    Link(recipe.source == .instagram ? "Watch the reel" : "Open the link", destination: link)
                        .buttonStyle(QuietButton())
                }
            }
            if recipe.needsRecipe {
                if recipe.source == .restaurant {
                    Text(Words.recreateHint)
                    ChefButton(Words.recreate) { draft = try await Chef.recreate(recipe).fill(recipe) }
                }
                Button(Words.writeUp) { isWriting = true }.buttonStyle(QuietButton())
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
                Button(Words.cooked) {
                    store.book.markCooked(id)
                    if store.book.rank(of: id) == nil { rank() }
                }
                .buttonStyle(PaperButton())
                if canRank(recipe) {
                    Button(store.book.rank(of: id) == nil ? Words.rank : Words.rankAgain, action: rank)
                        .buttonStyle(QuietButton())
                }
            }
        }
        .foregroundStyle(Theme.cream)
        .frame(maxWidth: .infinity, alignment: .leading)
        .padding(20)
        .toolbar {
            Menu("Share", systemImage: "square.and.arrow.up") {
                let card = Image(uiImage: RecipeCard.picture(of: recipe))
                ShareLink(item: card, preview: SharePreview(recipe.title, image: card)) {
                    Label("Send as a card", systemImage: "photo")
                }
                ShareLink(item: recipe.shareText) { Label("Send as text", systemImage: "text.alignleft") }
            }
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

    private func facts(_ recipe: Recipe) -> String {
        [recipe.restaurant.isEmpty ? nil : "from \(recipe.restaurant)", recipe.vibe?.rawValue, recipe.minutes.map { "\($0) min" }]
            .compactMap(\.self).joined(separator: ", ")
    }

    private func summary(_ recipe: Recipe) -> String {
        Words.summary(
            rank: store.book.rank(of: id),
            timesCooked: recipe.timesCooked,
            isSeedling: recipe.shelf == .wantToTry
        )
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
