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
                        Text(Words.mine).tag(Recipe.Shelf.mine)
                        Text(Words.wantToTry).tag(Recipe.Shelf.wantToTry)
                    }
                    Picker("Vibe", selection: $recipe.vibe) {
                        Text("None").tag(Vibe?.none)
                        ForEach(Vibe.allCases, id: \.self) { Text($0.rawValue.capitalized).tag(Vibe?.some($0)) }
                    }
                    LabeledContent("Minutes") {
                        TextField("Minutes", value: $recipe.minutes, format: .number, prompt: Text("30"))
                            .keyboardType(.numberPad)
                            .multilineTextAlignment(.trailing)
                    }
                }
                Section("Ingredients, one per line") {
                    lines($ingredients, label: "Ingredients")
                }
                Section("Steps, one per line") {
                    lines($steps, label: "Steps")
                }
                Section("Notes") {
                    lines($recipe.notes, label: "Notes")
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

    /// A text field closes on Return, so anything with several lines needs an editor.
    private func lines(_ text: Binding<String>, label: String) -> some View {
        TextEditor(text: text)
            .frame(minHeight: 100)
            .accessibilityLabel(label)
    }

    private func save() {
        recipe.title = title
        recipe.ingredients = ingredients.entries
        recipe.steps = steps.entries
        store.book.save(recipe)
        dismiss()
    }
}
