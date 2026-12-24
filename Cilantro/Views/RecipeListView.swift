import SwiftUI

struct RecipeListView: View {
    private enum Adding: String, Identifiable {
        case typed, spoken, restaurant
        var id: Self { self }
    }

    @Environment(RecipeStore.self) private var store
    @State private var shelf = Recipe.Shelf.mine
    @State private var vibe: Vibe?
    @State private var adding: Adding?

    private var recipes: [Recipe] {
        store.book.recipes(on: shelf).filter { vibe == nil || $0.vibe == vibe }
    }

    var body: some View {
        NavigationStack {
            Page {
                Text("Cilantro").font(Theme.title)
                Picker("List", selection: $shelf) {
                    Text(Words.mine).tag(Recipe.Shelf.mine)
                    Text(Words.wantToTry).tag(Recipe.Shelf.wantToTry)
                }
                .pickerStyle(.segmented)
                .labelsHidden()

                if recipes.isEmpty {
                    Text(vibe != nil ? Words.noVibe : shelf == .mine ? Words.mineEmpty : Words.wantToTryEmpty)
                        .font(Theme.label)
                        .multilineTextAlignment(.center)
                        .padding(.top, 40)
                        .frame(maxWidth: .infinity)
                }
                if shelf == .mine {
                    rows(recipes)
                } else {
                    group(Words.fromInstagram, recipes.filter { $0.source == .instagram })
                    group(Words.fromRestaurants, recipes.filter { $0.source == .restaurant })
                    group(Words.fromElsewhere, recipes.filter { $0.source == .own || $0.source == .link })
                }
            }
            .navigationDestination(for: UUID.self) { RecipeView(id: $0) }
            .toolbar {
                Menu("Filter by vibe", systemImage: vibe == nil ? "line.3.horizontal.decrease" : "line.3.horizontal.decrease.circle.fill") {
                    Picker("Vibe", selection: $vibe) {
                        Text("Any vibe").tag(Vibe?.none)
                        ForEach(Vibe.allCases, id: \.self) { Text($0.rawValue.capitalized).tag(Vibe?.some($0)) }
                    }
                }
                Menu("Add recipe", systemImage: "plus") {
                    Button("Say it or paste it", systemImage: "mic") { adding = .spoken }
                    Button("Type it", systemImage: "keyboard") { adding = .typed }
                    Button("From a restaurant", systemImage: "fork.knife") {
                        shelf = .wantToTry
                        adding = .restaurant
                    }
                }
            }
            .sheet(item: $adding) { kind in
                switch kind {
                case .typed: RecipeEditor(recipe: Recipe(shelf: shelf))
                case .spoken: SmartAddView(recipe: Recipe(shelf: shelf))
                case .restaurant: RestaurantView()
                }
            }
        }
    }

    @ViewBuilder
    private func group(_ title: String, _ recipes: [Recipe]) -> some View {
        if !recipes.isEmpty {
            Text(title).font(Theme.heading)
            rows(recipes)
        }
    }

    private func rows(_ recipes: [Recipe]) -> some View {
        ForEach(recipes) { recipe in
            NavigationLink(value: recipe.id) {
                RecipeRow(recipe: recipe, rank: store.book.rank(of: recipe.id))
            }
            .buttonStyle(.plain)
        }
    }
}

struct RecipeRow: View {
    let recipe: Recipe
    var rank: Int?

    private var facts: String {
        [
            recipe.restaurant.isEmpty ? nil : recipe.restaurant,
            recipe.vibe?.rawValue,
            recipe.minutes.map { "\($0) min" },
            recipe.timesCooked > 0 ? "cooked \(recipe.timesCooked)x" : nil,
        ].compactMap(\.self).joined(separator: ", ")
    }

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
                if !facts.isEmpty { Text(facts).font(Theme.label) }
            }
            Spacer(minLength: 0)
        }
        .foregroundStyle(Theme.ink)
        .padding(18)
        .background(Theme.cream, in: CutPaper())
        .contentShape(Rectangle())
    }
}
