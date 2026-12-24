import Foundation

/// Links shared from other apps wait here until Cilantro is opened.
/// The share button runs as a separate program, so the two meet in a shared folder.
enum Inbox {
    struct Item: Codable, Equatable {
        var link: URL?
        var text = ""
    }

    struct Unavailable: Error {}

    private static func folder() throws -> URL {
        guard let group = FileManager.default.containerURL(forSecurityApplicationGroupIdentifier: "group.com.isabellawu.cilantro") else {
            throw Unavailable()
        }
        let folder = group.appending(path: "inbox")
        try FileManager.default.createDirectory(at: folder, withIntermediateDirectories: true)
        return folder
    }

    static func add(_ item: Item) throws {
        let file = try folder().appending(path: "\(UUID().uuidString).json")
        try JSONEncoder().encode(item).write(to: file, options: .atomic)
    }

    /// Hands over each waiting item, then removes it.
    static func empty(into save: (Item) -> Void) {
        guard let files = try? FileManager.default.contentsOfDirectory(at: folder(), includingPropertiesForKeys: nil) else { return }
        for file in files where file.pathExtension == "json" {
            guard let item = try? JSONDecoder().decode(Item.self, from: Data(contentsOf: file)) else { continue }
            save(item)
            try? FileManager.default.removeItem(at: file)
        }
    }
}
