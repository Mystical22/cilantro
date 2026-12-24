import Foundation

/// Finds a recipe's place in a best-first ranking by asking "which was better?"
/// Each answer halves the range, so even 100 recipes take at most 7 questions.
struct Ranker {
    private let ranked: [UUID]
    private var low = 0
    private var high: Int

    init(ranked: [UUID]) {
        self.ranked = ranked
        high = ranked.count
    }

    private var middle: Int { (low + high) / 2 }

    /// The recipe to compare against next, or nil once the place is known.
    var opponent: UUID? { low < high ? ranked[middle] : nil }

    /// Where the recipe belongs, once there is nothing left to ask.
    var position: Int? { low < high ? nil : low }

    mutating func answer(newOneIsBetter: Bool) {
        guard low < high else { return }
        if newOneIsBetter {
            high = middle
        } else {
            low = middle + 1
        }
    }
}
