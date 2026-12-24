import SwiftUI
import UIKit
import Vision

/// Meal photos, kept as files so the recipe book stays small.
enum Photos {
    private static let folder = URL.documentsDirectory.appending(path: "photos")

    static func save(_ image: UIImage) throws -> String {
        try FileManager.default.createDirectory(at: folder, withIntermediateDirectories: true)
        let name = "\(UUID().uuidString).jpg"
        guard let data = image.jpegData(compressionQuality: 0.8) else { throw CocoaError(.fileWriteUnknown) }
        try data.write(to: folder.appending(path: name), options: .atomic)
        return name
    }

    static func load(_ name: String) -> UIImage? {
        UIImage(contentsOfFile: folder.appending(path: name).path)
    }

    static func delete(_ name: String) {
        try? FileManager.default.removeItem(at: folder.appending(path: name))
    }

    /// Reads the text in a screenshot of a recipe.
    static func readText(in data: Data) async throws -> String {
        try await RecognizeTextRequest().perform(on: data)
            .compactMap { $0.topCandidates(1).first?.string }
            .joined(separator: "\n")
    }
}

extension UIImage {
    /// Small enough to store and to show the AI, and turned the right way up.
    func resized(to longest: CGFloat = 1200) -> UIImage {
        let scale = min(1, longest / max(size.width, size.height, 1))
        let target = CGSize(width: size.width * scale, height: size.height * scale)
        let format = UIGraphicsImageRendererFormat()
        format.scale = 1
        return UIGraphicsImageRenderer(size: target, format: format).image { _ in
            draw(in: CGRect(origin: .zero, size: target))
        }
    }
}

struct Camera: UIViewControllerRepresentable {
    let onPhoto: (UIImage) -> Void
    @Environment(\.dismiss) private var dismiss

    static var isAvailable: Bool { UIImagePickerController.isSourceTypeAvailable(.camera) }

    func makeUIViewController(context: Context) -> UIImagePickerController {
        let picker = UIImagePickerController()
        picker.sourceType = .camera
        picker.delegate = context.coordinator
        return picker
    }

    func updateUIViewController(_ picker: UIImagePickerController, context: Context) {}
    func makeCoordinator() -> Coordinator { Coordinator(self) }

    final class Coordinator: NSObject, UIImagePickerControllerDelegate, UINavigationControllerDelegate {
        let camera: Camera
        init(_ camera: Camera) { self.camera = camera }

        func imagePickerController(_ picker: UIImagePickerController, didFinishPickingMediaWithInfo info: [UIImagePickerController.InfoKey: Any]) {
            if let image = info[.originalImage] as? UIImage { camera.onPhoto(image) }
            camera.dismiss()
        }

        func imagePickerControllerDidCancel(_ picker: UIImagePickerController) { camera.dismiss() }
    }
}
