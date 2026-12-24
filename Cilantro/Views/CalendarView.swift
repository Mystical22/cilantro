import PhotosUI
import SwiftUI

struct CalendarView: View {
    @Environment(RecipeStore.self) private var store
    @State private var day = Date.now
    @State private var isLogging = false
    @State private var deleting: Meal?

    var body: some View {
        NavigationStack {
            Page {
                Text(Words.harvest).font(Theme.title)
                DatePicker("Day", selection: $day, displayedComponents: .date)
                    .datePickerStyle(.graphical)
                    .labelsHidden()
                Button(Words.logMeal) { isLogging = true }.buttonStyle(PaperButton())

                let meals = store.book.meals(on: day), plan = store.book.plan(on: day)
                if meals.isEmpty && plan.isEmpty { Text(Words.noMeals).font(Theme.label) }
                ForEach(meals) { meal($0) }
                if !plan.isEmpty { Text("Planned").font(Theme.heading) }
                ForEach(plan) { planned in
                    if let recipe = store.book.recipe(planned.recipeID) {
                        NavigationLink(destination: RecipeView(id: recipe.id)) { RecipeRow(recipe: recipe) }
                            .buttonStyle(.plain)
                        Button("Remove from plan") { store.book.plan.removeAll { $0.id == planned.id } }
                            .buttonStyle(QuietButton())
                    }
                }
            }
            .sheet(isPresented: $isLogging) { LogMealView(day: day) }
            .alert(Words.deleteMeal, isPresented: Binding(get: { deleting != nil }, set: { if !$0 { deleting = nil } }), presenting: deleting) { meal in
                Button("Delete", role: .destructive) {
                    store.book.deleteMeal(meal.id)
                    if let name = meal.photo { Photos.delete(name) }
                }
                Button("Cancel", role: .cancel) {}
            } message: { _ in
                Text("The meal and its photo will be gone for good. The recipe stays.")
            }
        }
    }

    private func meal(_ meal: Meal) -> some View {
        VStack(alignment: .leading, spacing: 10) {
            if let name = meal.photo, let photo = Photos.load(name) {
                Image(uiImage: photo).resizable().scaledToFit().accessibilityLabel("Photo of \(meal.title)")
            }
            HStack {
                VStack(alignment: .leading, spacing: 4) {
                    Text(meal.title).font(Theme.heading)
                    if let vibe = meal.vibe { Text(vibe.rawValue).font(Theme.label) }
                }
                Spacer()
                Button("Delete meal", systemImage: "trash") { deleting = meal }
                .labelStyle(.iconOnly)
                .frame(width: 44, height: 44)
            }
        }
        .foregroundStyle(Theme.ink)
        .padding(18)
        .background(Theme.cream, in: CutPaper())
    }
}

/// Photo first, then the AI's guess, then the user has the last word.
struct LogMealView: View {
    @Environment(RecipeStore.self) private var store
    @Environment(\.dismiss) private var dismiss
    @State private var date: Date
    @State private var photo: UIImage?
    @State private var item: PhotosPickerItem?
    @State private var isShooting = false
    @State private var guess: (dish: String, recipe: Recipe?, vibe: Vibe?)?
    @State private var recipeID: UUID?
    @State private var title = ""
    @State private var vibe: Vibe?
    @State private var addsRecipe = true
    @State private var problem: String?
    @State private var isSniffing = false

    init(day: Date) {
        let now = Calendar.current.dateComponents([.hour, .minute], from: .now)
        _date = State(initialValue: Calendar.current.date(bySettingHour: now.hour ?? 12, minute: now.minute ?? 0, second: 0, of: day) ?? day)
    }

    /// Most cooked first, since those are the likeliest match.
    private var recipes: [Recipe] { store.book.recipes.sorted { $0.timesCooked > $1.timesCooked } }
    private var name: String {
        recipeID.flatMap(store.book.recipe)?.title ?? title.trimmingCharacters(in: .whitespacesAndNewlines)
    }

    var body: some View {
        NavigationStack {
            Page {
                Text(Words.logMeal).font(Theme.title)
                if let photo {
                    Image(uiImage: photo).resizable().scaledToFit().frame(maxHeight: 260).accessibilityLabel("Your meal")
                }
                HStack {
                    if Camera.isAvailable {
                        Button("Take a photo", systemImage: "camera") { isShooting = true }
                    }
                    PhotosPicker(selection: $item, matching: .images) { Label("Choose a photo", systemImage: "photo") }
                }
                .buttonStyle(QuietButton())
                if isSniffing { ProgressView(Words.thinking).tint(Theme.cilantro) }
                if let problem { Text(problem).font(Theme.label) }
                if let guess { question(guess) } else { form }
            }
            .toolbar {
                ToolbarItem(placement: .cancellationAction) { Button("Cancel") { dismiss() } }
                ToolbarItem(placement: .confirmationAction) { Button("Save", action: save).disabled(name.isEmpty) }
            }
            .onChange(of: item) { Task { await load() } }
            .fullScreenCover(isPresented: $isShooting) {
                Camera { use($0) }.ignoresSafeArea()
            }
        }
    }

    private func question(_ guess: (dish: String, recipe: Recipe?, vibe: Vibe?)) -> some View {
        VStack(alignment: .leading, spacing: 10) {
            Text("\(Words.smellsLike) \(guess.recipe?.title ?? guess.dish).").font(Theme.heading)
            Text(guess.recipe == nil ? "That's not in your bunch yet. Is it a new dish?" : "Is that the one you made?")
            Button(guess.recipe == nil ? "Yes, it's new" : Words.rightGuess) {
                recipeID = guess.recipe?.id
                title = guess.dish
                vibe = guess.recipe?.vibe ?? guess.vibe
                addsRecipe = true
                save()
            }
            .buttonStyle(PaperButton())
            Button(Words.wrongGuess) {
                recipeID = nil
                title = ""
                self.guess = nil
            }
            .buttonStyle(QuietButton())
        }
    }

    @ViewBuilder
    private var form: some View {
        LabeledContent("Dish") {
            Picker("Dish", selection: $recipeID) {
                Text("New dish").tag(UUID?.none)
                ForEach(recipes) { Text($0.title).tag(UUID?.some($0.id)) }
            }
        }
        if recipeID == nil {
            TextField("Name of the dish", text: $title, prompt: Text("Name of the dish").foregroundStyle(Theme.ink.opacity(0.65)))
                .padding(12)
                .foregroundStyle(Theme.ink)
                .background(Theme.cream, in: CutPaper())
                .environment(\.colorScheme, .light)
            Toggle("Add it to my bunch", isOn: $addsRecipe)
        }
        LabeledContent("Vibe") {
            Picker("Vibe", selection: $vibe) {
                Text("None").tag(Vibe?.none)
                ForEach(Vibe.allCases, id: \.self) { Text($0.rawValue.capitalized).tag(Vibe?.some($0)) }
            }
        }
        DatePicker("When", selection: $date)
    }

    private func use(_ image: UIImage) {
        photo = image.resized()
        guess = nil
        problem = nil
        Task { await identify() }
    }

    private func load() async {
        guard let item else { return }
        do {
            guard let data = try await item.loadTransferable(type: Data.self), let image = UIImage(data: data) else {
                throw Chef.Problem("That photo couldn't be opened.")
            }
            problem = nil
            use(image)
        } catch {
            problem = error.localizedDescription
        }
    }

    /// Runs as soon as a photo is added. If it can't tell, the form below still works.
    private func identify() async {
        guard let photo, let picture = photo.cgImage else { return }
        isSniffing = true
        defer { isSniffing = false }
        do {
            let found = try await Chef.identify(picture, among: Array(recipes.prefix(60)))
            if photo === self.photo { guess = found }
        } catch let error as Chef.Problem {
            problem = error.localizedDescription
        } catch {
            problem = "I couldn't tell what this is. Pick the dish below."
        }
    }

    private func save() {
        do {
            let file = try photo.map(Photos.save)
            var id = recipeID
            let name = name
            if id == nil && addsRecipe {
                let recipe = Recipe(title: name, vibe: vibe)
                store.book.save(recipe)
                id = recipe.id
            }
            store.book.log(Meal(date: date, title: name, vibe: vibe, recipeID: id, photo: file))
            dismiss()
        } catch {
            problem = "The photo couldn't be saved. \(error.localizedDescription)"
        }
    }
}
