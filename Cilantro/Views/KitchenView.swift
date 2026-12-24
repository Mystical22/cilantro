import SwiftUI

struct KitchenView: View {
    var body: some View {
        NavigationStack {
            Page {
                Text(Words.kitchen).font(Theme.title)
                link(Words.pantryTitle, "Match your recipes to what's at home") { PantryView() }
                link(Words.planTitle, "Meal prep from your own recipes") { PlanView() }
                link(Words.shopTitle, "One list for everything you're cooking") { GroceryView() }
            }
        }
    }

    private func link(_ title: String, _ detail: String, @ViewBuilder to view: () -> some View) -> some View {
        NavigationLink(destination: view()) {
            VStack(alignment: .leading, spacing: 4) {
                Text(title).font(Theme.heading)
                Text(detail).font(Theme.label)
            }
            .foregroundStyle(Theme.ink)
            .frame(maxWidth: .infinity, alignment: .leading)
            .padding(18)
            .background(Theme.cream, in: CutPaper())
        }
        .buttonStyle(.plain)
    }
}

/// Sorts recipes by how little is missing.
struct PantryView: View {
    @Environment(RecipeStore.self) private var store

    private var matches: [(recipe: Recipe, missing: [String])] {
        store.book.recipes
            .filter { !$0.ingredients.isEmpty }
            .map { ($0, Pantry.missing(for: $0, from: store.book.pantry)) }
            .sorted { ($0.1.count, $1.0.timesCooked) < ($1.1.count, $0.0.timesCooked) }
    }

    var body: some View {
        @Bindable var store = store
        Page {
            Text(Words.pantryTitle).font(Theme.title)
            SpeakableText(label: Words.pantryLabel, example: Words.pantryExample, text: $store.book.pantry)
            if !store.book.pantry.entries.isEmpty {
                let matches = matches
                if matches.isEmpty { Text("Add ingredients to your recipes first.").font(Theme.label) }
                group(Words.ready, matches.filter { $0.missing.isEmpty })
                group(Words.nearly, matches.filter { (1...2).contains($0.missing.count) })
                group(Words.notToday, matches.filter { $0.missing.count > 2 })
            }
        }
    }

    @ViewBuilder
    private func group(_ title: String, _ matches: [(recipe: Recipe, missing: [String])]) -> some View {
        if !matches.isEmpty {
            Text(title).font(Theme.heading)
            ForEach(matches, id: \.recipe.id) { match in
                NavigationLink(destination: RecipeView(id: match.recipe.id)) {
                    VStack(alignment: .leading, spacing: 6) {
                        RecipeRow(recipe: match.recipe)
                        if !match.missing.isEmpty {
                            Text("Need: " + match.missing.joined(separator: ", ")).font(Theme.label)
                        }
                    }
                }
                .buttonStyle(.plain)
            }
        }
    }
}

struct PlanView: View {
    @Environment(RecipeStore.self) private var store
    @State private var days = 5
    @State private var wishes = ""
    @State private var picked: [Recipe] = []
    @State private var isKept = false
    /// Fixed when the plan is made, so the dates don't move at midnight.
    @State private var start = Calendar.current.startOfDay(for: .now)

    private var recipes: [Recipe] { store.book.recipes.filter { !$0.needsRecipe } }

    private func date(_ day: Int) -> Date {
        Calendar.current.date(byAdding: .day, value: day, to: start) ?? start
    }

    var body: some View {
        Page {
            Text(Words.planTitle).font(Theme.title)
            Stepper("\(days) days, starting today", value: $days, in: 1...7)
            SpeakableText(label: "Wishes", example: "Quick dinners, use up the spinach...", text: $wishes, minHeight: 80)
            if recipes.isEmpty {
                Text("Write up a recipe or two first, then I can plan with them.").font(Theme.label)
            } else {
                ChefButton(Words.plan) {
                    // The AI can only read so much, so it plans with the 25 most cooked.
                    let known = recipes.sorted { $0.timesCooked > $1.timesCooked }.prefix(25)
                    picked = try await Chef.plan(days: days, wishes: wishes, pantry: store.book.pantry, recipes: Array(known))
                    start = Calendar.current.startOfDay(for: .now)
                    isKept = false
                }
            }
            ForEach(picked.indices, id: \.self) { i in
                Text(date(i).formatted(.dateTime.weekday(.wide).day().month())).font(Theme.label)
                RecipeRow(recipe: picked[i])
            }
            if !picked.isEmpty {
                let shared = Shopping.shared(in: picked)
                if !shared.isEmpty {
                    Text("Used more than once, so prep it together: " + shared.map { "\($0.name) for \($0.recipes.formatted())" }.joined(separator: "; ") + ".")
                }
                if isKept {
                    Text("Added. Find it in your Harvest.").font(Theme.label)
                } else {
                    Button(Words.keepPlan) {
                        store.book.plan += picked.enumerated().map { PlannedMeal(date: date($0.offset), recipeID: $0.element.id) }
                        isKept = true
                    }
                    .buttonStyle(PaperButton())
                }
            }
        }
    }
}

struct GroceryView: View {
    @Environment(RecipeStore.self) private var store
    @State private var chosen: Set<UUID> = []

    private var recipes: [Recipe] { store.book.recipes.filter { !$0.ingredients.isEmpty } }
    private var picked: [Recipe] { recipes.filter { chosen.contains($0.id) } }

    /// "Rice bowl, 2x" when it's planned more than once.
    private func label(_ recipe: Recipe) -> String {
        let times = store.book.timesPlanned(recipe.id)
        return times > 1 ? "\(recipe.title), \(times)x" : recipe.title
    }

    var body: some View {
        @Bindable var store = store
        Page {
            Text(Words.shopTitle).font(Theme.title)
            Text(recipes.isEmpty ? "Add ingredients to your recipes first." : Words.shopEmpty).font(Theme.label)
            ForEach(recipes) { recipe in
                Toggle(label(recipe), isOn: Binding(
                    get: { chosen.contains(recipe.id) },
                    set: { if $0 { chosen.insert(recipe.id) } else { chosen.remove(recipe.id) } }
                ))
            }
            if !picked.isEmpty { tips }
            ChefButton(Words.shop) { try await bundle() }.disabled(picked.isEmpty)

            ForEach(Chef.aisles, id: \.self) { aisle in
                if store.book.groceries.contains(where: { $0.aisle == aisle }) {
                    Text(aisle).font(Theme.heading)
                    ForEach($store.book.groceries) { $item in
                        if item.aisle == aisle { row($item) }
                    }
                }
            }
            if !store.book.groceries.isEmpty {
                ShareLink("Send the list", item: store.book.groceries.filter { !$0.isInCart }.map { "\($0.name) \($0.amount)" }.joined(separator: "\n"))
                    .buttonStyle(QuietButton())
                Button("Clear the list") { store.book.groceries = [] }.buttonStyle(QuietButton())
            }
        }
        .onAppear { if chosen.isEmpty { chosen = Set(recipes.map(\.id).filter { store.book.timesPlanned($0) > 0 }) } }
    }

    @ViewBuilder
    private var tips: some View {
        let shared = Shopping.shared(in: picked)
        if !shared.isEmpty {
            Text("Buy once: " + shared.map { "\($0.name) for \($0.recipes.formatted())" }.joined(separator: "; ") + ".")
        }
        if let match = Shopping.goesWell(with: picked, from: recipes, pantry: store.book.pantry) {
            Text(match.extra.isEmpty
                ? "\(match.recipe.title) needs nothing extra. Add it too?"
                : "\(match.recipe.title) only needs \(match.extra.formatted()) on top. Add it too?")
            Button("Add \(match.recipe.title)") { chosen.insert(match.recipe.id) }.buttonStyle(QuietButton())
        }
    }

    /// The list is right without AI. The AI only sorts it into aisles.
    private func bundle() async throws {
        let batches = picked.flatMap { Array(repeating: $0, count: max(1, store.book.timesPlanned($0.id))) }
        let list = Shopping.list(for: batches, pantry: store.book.pantry)
        store.book.groceries = list
        if list.isEmpty { throw Chef.Problem("You already have everything.") }
        do {
            // Only the aisles change, so anything ticked off meanwhile stays ticked.
            for item in try await Chef.sort(list) {
                if let i = store.book.groceries.firstIndex(where: { $0.id == item.id }) {
                    store.book.groceries[i].aisle = item.aisle
                }
            }
        } catch {
            throw Chef.Problem("Your list is ready, but I couldn't sort it into aisles.")
        }
    }

    private func row(_ item: Binding<GroceryItem>) -> some View {
        Button {
            item.wrappedValue.isInCart.toggle()
        } label: {
            HStack {
                Image(systemName: item.wrappedValue.isInCart ? "checkmark.square.fill" : "square")
                Text(item.wrappedValue.name).strikethrough(item.wrappedValue.isInCart)
                Spacer()
                Text(item.wrappedValue.amount).font(Theme.label)
            }
            .frame(minHeight: 44)
            .contentShape(Rectangle())
        }
        .buttonStyle(.plain)
        .accessibilityAddTraits(item.wrappedValue.isInCart ? .isSelected : [])
    }
}
