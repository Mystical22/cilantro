import SwiftUI

struct RootView: View {
    @Environment(RecipeStore.self) private var store
    @Environment(\.scenePhase) private var phase

    var body: some View {
        @Bindable var store = store
        TabView {
            Tab(Words.garden, systemImage: "leaf") { RecipeListView() }
            Tab(Words.kitchen, systemImage: "frying.pan") { KitchenView() }
            Tab(Words.harvest, systemImage: "calendar") { CalendarView() }
        }
        .onChange(of: phase, initial: true) {
            if phase == .active { Inbox.empty { store.book.save(Recipe(shared: $0)) } }
        }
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

extension Recipe {
    /// Something sent from another app's share button.
    init(shared item: Inbox.Item) {
        let isInstagram = item.link?.host()?.hasSuffix("instagram.com") == true
        self.init(
            title: isInstagram ? "Instagram reel" : item.link?.host() ?? "Shared recipe",
            shelf: .wantToTry,
            notes: item.text == item.link?.absoluteString ? "" : item.text,
            source: isInstagram ? .instagram : .link,
            link: item.link
        )
    }
}
