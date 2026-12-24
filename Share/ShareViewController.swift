import UIKit
import UniformTypeIdentifiers

/// The "Cilantro" button in the share sheet. Saves the link, says so, and closes.
final class ShareViewController: UIViewController {
    private let label = UILabel()

    override func viewDidLoad() {
        super.viewDidLoad()
        view.backgroundColor = UIColor(red: 0.08, green: 0.08, blue: 0.07, alpha: 1)
        label.text = "Planting..."
        label.textColor = UIColor(red: 0.94, green: 0.91, blue: 0.86, alpha: 1)
        label.font = .preferredFont(forTextStyle: .title2)
        label.numberOfLines = 0
        label.textAlignment = .center
        label.translatesAutoresizingMaskIntoConstraints = false
        view.addSubview(label)
        NSLayoutConstraint.activate([
            label.centerYAnchor.constraint(equalTo: view.centerYAnchor),
            label.leadingAnchor.constraint(equalTo: view.leadingAnchor, constant: 24),
            label.trailingAnchor.constraint(equalTo: view.trailingAnchor, constant: -24),
        ])
        Task { await save() }
    }

    private func save() async {
        var item = Inbox.Item()
        for input in extensionContext?.inputItems as? [NSExtensionItem] ?? [] {
            item.text = input.attributedContentText?.string ?? item.text
            for provider in input.attachments ?? [] {
                if provider.hasItemConformingToTypeIdentifier(UTType.url.identifier) {
                    item.link = await load(URL.self, from: provider) ?? item.link
                } else if provider.hasItemConformingToTypeIdentifier(UTType.plainText.identifier) {
                    item.text = await load(String.self, from: provider) ?? item.text
                }
            }
        }
        // Some apps share the link as plain text.
        if item.link == nil, let found = item.text.firstMatch(of: /https?:\/\/\S+/) {
            item.link = URL(string: String(found.output))
        }
        do {
            guard item.link != nil || !item.text.isEmpty else { throw Inbox.Unavailable() }
            try Inbox.add(item)
            label.text = "Planted in your Seedlings"
        } catch {
            label.text = "That one didn't take root. Copy the link and add it in Cilantro."
        }
        UIAccessibility.post(notification: .announcement, argument: label.text)
        try? await Task.sleep(for: .seconds(1.2))
        extensionContext?.completeRequest(returningItems: nil)
    }

    private func load<T: _ObjectiveCBridgeable & Sendable>(_ type: T.Type, from provider: NSItemProvider) async -> T?
    where T._ObjectiveCType: NSItemProviderReading {
        await withCheckedContinuation { done in
            _ = provider.loadObject(ofClass: type) { value, _ in done.resume(returning: value) }
        }
    }
}
