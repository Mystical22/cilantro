import SwiftUI

/// Runs something slow, shows that it's working, and says so if it fails.
struct ChefButton: View {
    let title: String
    let action: () async throws -> Void

    @State private var isWorking = false
    @State private var problem: String?

    init(_ title: String, action: @escaping () async throws -> Void) {
        self.title = title
        self.action = action
    }

    var body: some View {
        VStack(alignment: .leading, spacing: 8) {
            Button {
                Task { await run() }
            } label: {
                HStack(spacing: 10) {
                    if isWorking { ProgressView().tint(Theme.ink) }
                    Text(isWorking ? Words.thinking : title)
                }
            }
            .buttonStyle(PaperButton())
            .disabled(isWorking)
            if let problem { Text(problem).font(Theme.label) }
        }
    }

    private func run() async {
        isWorking = true
        problem = nil
        defer { isWorking = false }
        do { try await action() } catch { problem = error.localizedDescription }
    }
}

/// A text box with a microphone.
struct SpeakableText: View {
    let label: String
    let example: String
    @Binding var text: String
    var minHeight: CGFloat = 120

    @State private var dictation = Dictation()

    var body: some View {
        VStack(alignment: .leading, spacing: 8) {
            TextEditor(text: $text)
                .scrollContentBackground(.hidden)
                .padding(10)
                .frame(minHeight: minHeight)
                .foregroundStyle(Theme.ink)
                .background(Theme.cream, in: CutPaper())
                .overlay(alignment: .topLeading) {
                    if text.isEmpty {
                        Text(example)
                            .foregroundStyle(Theme.ink.opacity(0.65))
                            .padding(.horizontal, 15)
                            .padding(.vertical, 18)
                            .allowsHitTesting(false)
                            .accessibilityHidden(true)
                    }
                }
                .environment(\.colorScheme, .light)
                .accessibilityLabel(label)
            Button(dictation.isListening ? Words.stopTalking : Words.talk, systemImage: dictation.isListening ? "stop.fill" : "mic") {
                toggle()
            }
            .buttonStyle(QuietButton())
            if let problem = dictation.problem { Text(problem).font(Theme.label) }
        }
        .onDisappear { dictation.stop() }
    }

    private func toggle() {
        if dictation.isListening { return dictation.stop() }
        let before = text.isEmpty ? "" : text + "\n"
        Task { await dictation.start { text = before + $0 } }
    }
}

/// The dark page every screen sits on.
struct Page<Content: View>: View {
    @ViewBuilder let content: Content

    var body: some View {
        ScrollView {
            VStack(alignment: .leading, spacing: 20) { content }
                .frame(maxWidth: .infinity, alignment: .leading)
                .padding(20)
        }
        .scrollDismissesKeyboard(.interactively)
        .foregroundStyle(Theme.cream)
        .background(Theme.night)
    }
}
