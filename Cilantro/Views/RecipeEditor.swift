import SwiftUI

struct RecipeEditor: View {
    @Environment(RecipeStore.self) private var store
    @Environment(\.dismiss) private var dismiss
    @State private var recipe: Recipe
    @State private var ingredients: String
    @State private var steps: String

    init(recipe: Recipe) {
        _recipe = State(initialValue: recipe)
        _ingredients = State(initialValue: recipe.ingredients.joined(separator: "\n"))
        _steps = State(initialValue: recipe.steps.joined(separator: "\n"))
    }

    private var title: String { recipe.title.trimmingCharacters(in: .whitespacesAndNewlines) }

    var body: some View {
        NavigationStack {
            Form {
                Section {
                    TextField("Name", text: $recipe.title)
                    Picker("List", selection: $recipe.shelf) {
                        Text("My recipes").tag(Recipe.Shelf.mine)
                        Text("Want to try").tag(Recipe.Shelf.wantToTry)
                    }
                }
                Section("Ingredients, one per line") {
                    TextField("2 eggs", text: $ingredients, axis: .vertical).lineLimit(4...)
                }
                Section("Steps, one per line") {
                    TextField("Boil the water", text: $steps, axis: .vertical).lineLimit(4...)
                }
                Section("Notes") {
                    TextField("Less salt next time", text: $recipe.notes, axis: .vertical)
                }
            }
            .scrollContentBackground(.hidden)
            .background(Theme.night)
            .toolbar {
                ToolbarItem(placement: .cancellationAction) {
                    Button("Cancel") { dismiss() }
                }
                ToolbarItem(placement: .confirmationAction) {
                    Button("Save", action: save).disabled(title.isEmpty)
                }
            }
        }
        .interactiveDismissDisabled()
    }

    private func save() {
        recipe.title = title
        recipe.ingredients = ingredients.entries
        recipe.steps = steps.entries
        store.book.save(recipe)
        dismiss()
    }
}
