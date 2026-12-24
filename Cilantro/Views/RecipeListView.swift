import SwiftUI

struct RecipeListView: View {
    @Environment(RecipeStore.self) private var store
    @State private var shelf = Recipe.Shelf.mine
    @State private var newRecipe: Recipe?

    private var recipes: [Recipe] { store.book.recipes(on: shelf) }

    var body: some View {
        @Bindable var store = store
        NavigationStack {
            ScrollView {
                LazyVStack(alignment: .leading, spacing: 14) {
                    Text("Cilantro").font(Theme.title)
                    Picker("List", selection: $shelf) {
                        Text(Words.mine).tag(Recipe.Shelf.mine)
                        Text(Words.wantToTry).tag(Recipe.Shelf.wantToTry)
                    }
                    .pickerStyle(.segmented)
                    .labelsHidden()

                    if recipes.isEmpty {
                        Text(shelf == .mine ? Words.mineEmpty : Words.wantToTryEmpty)
                            .font(Theme.label)
                            .multilineTextAlignment(.center)
                            .padding(.top, 40)
                            .frame(maxWidth: .infinity)
                    }
                    ForEach(recipes) { recipe in
                        NavigationLink(value: recipe.id) {
                            RecipeRow(recipe: recipe, rank: store.book.rank(of: recipe.id))
                        }
                        .buttonStyle(.plain)
                    }
                }
                .padding(20)
            }
            .foregroundStyle(Theme.cream)
            .background(Theme.night)
            .navigationDestination(for: UUID.self) { RecipeView(id: $0) }
            .toolbar {
                Button("Add recipe", systemImage: "plus") { newRecipe = Recipe(shelf: shelf) }
            }
            .sheet(item: $newRecipe) { RecipeEditor(recipe: $0) }
            .alert(Words.problem, isPresented: Binding(
                get: { store.problem != nil },
                set: { if !$0 { store.problem = nil } }
            )) {
                Button("OK") {}
            } message: {
                Text(store.problem ?? "")
            }
        }
    }
}

private struct RecipeRow: View {
    let recipe: Recipe
    let rank: Int?

    var body: some View {
        HStack(alignment: .firstTextBaseline, spacing: 12) {
            if let rank {
                Text("\(rank)")
                    .font(Theme.title)
                    .foregroundStyle(Theme.stem)
                    .accessibilityLabel("Ranked number \(rank)")
            }
            VStack(alignment: .leading, spacing: 4) {
                Text(recipe.title).font(Theme.heading)
                if recipe.timesCooked > 0 {
                    Text("cooked \(recipe.timesCooked)x").font(Theme.label)
                }
            }
            Spacer(minLength: 0)
        }
        .foregroundStyle(Theme.ink)
        .padding(18)
        .background(Theme.cream, in: CutPaper())
        .contentShape(Rectangle())
    }
}
