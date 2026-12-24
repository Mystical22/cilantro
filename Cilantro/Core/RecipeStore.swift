import Foundation
import Observation

/// Keeps the recipe book in a JSON file on the phone.
@MainActor @Observable
final class RecipeStore {
    var book: RecipeBook {
        didSet { if book != oldValue { write() } }
    }
    var problem: String?

    private let file: URL

    init(file: URL = .documentsDirectory.appending(path: "recipes.json")) {
        self.file = file
        book = RecipeBook()
        guard FileManager.default.fileExists(atPath: file.path) else { return }
        do {
            book = try JSONDecoder().decode(RecipeBook.self, from: Data(contentsOf: file))
        } catch {
            // Move the unreadable file aside so the next save can't overwrite it.
            let backup = file.deletingLastPathComponent().appending(path: "recipes-unreadable-\(UUID().uuidString).json")
            try? FileManager.default.moveItem(at: file, to: backup)
            problem = "Your recipes couldn't be opened. The old file was kept as \(backup.lastPathComponent)."
        }
    }

    private func write() {
        do {
            try JSONEncoder().encode(book).write(to: file, options: .atomic)
        } catch {
            problem = "Your last change couldn't be saved. \(error.localizedDescription)"
        }
    }
}
