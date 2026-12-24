import SwiftUI

/// The picture that gets sent in Messages.
struct RecipeCard: View {
    let recipe: Recipe

    private var facts: String {
        [recipe.vibe?.rawValue, recipe.minutes.map { "\($0) min" }].compactMap(\.self).joined(separator: ", ")
    }

    var body: some View {
        VStack(alignment: .leading, spacing: 18) {
            VStack(alignment: .leading, spacing: 6) {
                Text(recipe.title).font(.system(size: 36, design: .serif))
                if !facts.isEmpty { Text(facts).font(.system(size: 15, design: .monospaced)) }
            }
            if !recipe.ingredients.isEmpty {
                VStack(alignment: .leading, spacing: 6) {
                    ForEach(recipe.ingredients.indices, id: \.self) { Text(recipe.ingredients[$0]) }
                }
            }
            if !recipe.steps.isEmpty {
                VStack(alignment: .leading, spacing: 8) {
                    ForEach(recipe.steps.indices, id: \.self) { i in
                        HStack(alignment: .firstTextBaseline) {
                            Text("\(i + 1)").font(.system(size: 20, design: .serif)).foregroundStyle(Theme.stem)
                            Text(recipe.steps[i])
                        }
                    }
                }
            }
            Label("from my Cilantro", systemImage: "leaf")
                .font(.system(size: 13, design: .monospaced))
                .foregroundStyle(Theme.stem)
        }
        .font(.system(size: 17))
        .foregroundStyle(Theme.ink)
        .fixedSize(horizontal: false, vertical: true)
        .padding(28)
        .frame(width: 390, alignment: .leading)
        .background(Theme.cream, in: CutPaper())
        .padding(14)
        .background(Theme.cilantro)
    }

    @MainActor
    static func picture(of recipe: Recipe) -> UIImage {
        let renderer = ImageRenderer(content: RecipeCard(recipe: recipe))
        renderer.scale = 3
        return renderer.uiImage ?? UIImage()
    }
}
