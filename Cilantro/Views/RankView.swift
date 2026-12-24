import SwiftUI

/// Asks which of two recipes was better until the recipe has a place in the ranking.
struct RankView: View {
    let id: UUID

    @Environment(RecipeStore.self) private var store
    @Environment(\.dismiss) private var dismiss
    @State private var ranker: Ranker?

    var body: some View {
        VStack(spacing: 20) {
            Text(Words.compare).font(Theme.title).multilineTextAlignment(.center)
            if let recipe = store.book.recipe(id),
               let opponent = ranker?.opponent.flatMap(store.book.recipe) {
                choice(recipe.title, isNewOne: true).rotationEffect(.degrees(-1.5))
                Text("or").font(Theme.label)
                choice(opponent.title, isNewOne: false).rotationEffect(.degrees(1.5))
            }
            Button(Words.skip) { dismiss() }
                .buttonStyle(QuietButton())
        }
        .padding(24)
        .frame(maxWidth: .infinity, maxHeight: .infinity)
        .foregroundStyle(Theme.cream)
        .background(Theme.night)
        .onAppear { ranker = store.book.ranker(for: id) }
    }

    private func choice(_ title: String, isNewOne: Bool) -> some View {
        Button {
            ranker?.answer(newOneIsBetter: isNewOne)
            if let position = ranker?.position {
                store.book.place(id, at: position)
                dismiss()
            }
        } label: {
            Text(title)
                .font(Theme.heading)
                .foregroundStyle(Theme.ink)
                .padding(24)
                .frame(maxWidth: .infinity, minHeight: 110)
                .background(Theme.cream, in: CutPaper())
        }
        .buttonStyle(.plain)
    }
}
