import SwiftUI

@main
struct CilantroApp: App {
    @State private var store = RecipeStore()

    var body: some Scene {
        WindowGroup {
            RecipeListView()
                .environment(store)
                .tint(Theme.cilantro)
                .preferredColorScheme(.dark)
        }
    }
}
