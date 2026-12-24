import PhotosUI
import SwiftUI

/// Speak, paste or screenshot a recipe, then let the AI lay it out.
struct SmartAddView: View {
    let recipe: Recipe

    @Environment(\.dismiss) private var dismiss
    @State private var text: String
    @State private var screenshot: PhotosPickerItem?
    @State private var problem: String?
    @State private var tidied: Recipe?

    init(recipe: Recipe) {
        self.recipe = recipe
        _text = State(initialValue: recipe.source == .restaurant ? "" : recipe.notes)
    }

    var body: some View {
        if let tidied {
            RecipeEditor(recipe: tidied)
        } else {
            NavigationStack {
                Page {
                    Text(Words.smartAdd).font(Theme.title)
                    if recipe.source == .instagram { Text(Words.reelHint) }
                    SpeakableText(label: "Recipe", example: "Boil 200g spaghetti, melt 3 tbsp butter with garlic...", text: $text, minHeight: 200)
                    PhotosPicker(selection: $screenshot, matching: .images) {
                        Label("Read a screenshot", systemImage: "text.viewfinder")
                    }
                    .buttonStyle(QuietButton())
                    if let problem { Text(problem).font(Theme.label) }
                    ChefButton(Words.tidy) {
                        tidied = try await Chef.tidy(text).fill(recipe)
                    }
                    .disabled(text.entries.isEmpty)
                }
                .toolbar {
                    ToolbarItem(placement: .cancellationAction) { Button("Cancel") { dismiss() } }
                }
            }
            .onChange(of: screenshot) { Task { await read() } }
        }
    }

    private func read() async {
        guard let screenshot else { return }
        problem = nil
        do {
            guard let data = try await screenshot.loadTransferable(type: Data.self) else { return }
            let found = try await Photos.readText(in: data)
            if found.isEmpty { problem = "I couldn't find any words in that picture." }
            text += (text.isEmpty || found.isEmpty ? "" : "\n") + found
        } catch {
            problem = error.localizedDescription
        }
        self.screenshot = nil
    }
}

/// A dish eaten out, to learn at home.
struct RestaurantView: View {
    @Environment(RecipeStore.self) private var store
    @Environment(\.dismiss) private var dismiss
    @State private var recipe = Recipe(shelf: .wantToTry, source: .restaurant)

    private var title: String { recipe.title.trimmingCharacters(in: .whitespacesAndNewlines) }

    var body: some View {
        NavigationStack {
            Form {
                TextField("Dish", text: $recipe.title)
                TextField("Restaurant", text: $recipe.restaurant)
                Section("What did you notice? Flavors, textures, sauces") {
                    TextEditor(text: $recipe.notes)
                        .frame(minHeight: 120)
                        .accessibilityLabel("What you noticed")
                }
            }
            .scrollContentBackground(.hidden)
            .background(Theme.night)
            .toolbar {
                ToolbarItem(placement: .cancellationAction) { Button("Cancel") { dismiss() } }
                ToolbarItem(placement: .confirmationAction) {
                    Button("Save") {
                        recipe.title = title
                        store.book.save(recipe)
                        dismiss()
                    }
                    .disabled(title.isEmpty)
                }
            }
        }
    }
}
