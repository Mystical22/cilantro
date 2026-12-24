/// The app's cilantro voice, all in one place.
/// Jokes go on titles, lists and fun buttons. Save, Cancel, Delete and form labels stay plain.
enum Words {
    static let mine = "My bunch"
    static let wantToTry = "Seedlings"
    static let mineEmpty = "Your bunch is empty.\nAdd something you cook a lot."
    static let wantToTryEmpty = "Nothing planted yet.\nAdd a dish you want to try."

    static let cooked = "I cooked a fresh batch"
    static let rank = "Do the sniff test"
    static let rankAgain = "Redo the sniff test"
    static let compare = "Which was more fragrant?"
    static let skip = "Leaf it for now"

    static let deleteTitle = "Compost this recipe?"
    static let deleteWarning = "It will be deleted for good."
    static let problem = "Well, that tasted like soap"

    static func summary(rank: Int?, timesCooked: Int, isSeedling: Bool) -> String {
        if isSeedling { return "seedling, want to try" }
        if timesCooked == 0 { return "not cooked yet" }
        let cooked = "cooked \(timesCooked)x"
        guard let rank else { return cooked }
        return rank == 1 ? "top of the bunch, \(cooked)" : "no. \(rank) in the bunch, \(cooked)"
    }
}
