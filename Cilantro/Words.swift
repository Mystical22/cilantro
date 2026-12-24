/// The app's cilantro voice, all in one place.
/// Jokes go on titles, lists and fun buttons. Save, Cancel, Delete and form labels stay plain.
enum Words {
    static let mine = "My bunch"
    static let wantToTry = "Seedlings"
    static let mineEmpty = "Your bunch is empty.\nAdd something you cook a lot."
    static let wantToTryEmpty = "Nothing planted yet.\nAdd a dish you want to try."

    static let garden = "Garden"
    static let kitchen = "Kitchen"
    static let harvest = "Harvest"
    static let noVibe = "Nothing growing with that vibe."
    static let fromInstagram = "Picked from Instagram"
    static let fromRestaurants = "Transplanted from restaurants"
    static let fromElsewhere = "Everything else"

    static let thinking = "Sniffing around..."
    static let talk = "Say it out loud"
    static let stopTalking = "Stop listening"
    static let smartAdd = "Toss it all in"
    static let tidy = "Trim it into a recipe"
    static let reelHint = "Copy the reel's caption and paste it here, or read a screenshot of it."
    static let writeUp = "Write up the recipe"
    static let recreate = "Grow it at home"
    static let recreateHint = "I can draft a home version. It's a rough guess, so taste as you go."

    static let pantryTitle = "What can I make?"
    static let pantryLabel = "What's at home"
    static let pantryExample = "Half a bag of spinach, 4 eggs, some rice..."
    static let ready = "Ripe for tonight"
    static let nearly = "Missing a sprig or two"
    static let notToday = "Not in season"
    static let planTitle = "Plan my week"
    static let plan = "Plant a plan"
    static let keepPlan = "Add it to my Harvest"
    static let shopTitle = "Grocery run"
    static let shop = "Bundle my list"
    static let shopEmpty = "Pick what you want to cook."

    static let logMeal = "Log a meal"
    static let deleteMeal = "Compost this meal?"
    static let noMeals = "Nothing harvested this day."
    static let smellsLike = "Smells like"
    static let rightGuess = "Yes, that's it"
    static let wrongGuess = "No, something else"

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
