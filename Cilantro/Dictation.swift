import AVFAudio
import Observation
import Speech

/// Turns speech into text while the microphone is on.
@MainActor @Observable
final class Dictation {
    private(set) var isListening = false
    var problem: String?

    private let engine = AVAudioEngine()
    private var request: SFSpeechAudioBufferRecognitionRequest?
    private var task: SFSpeechRecognitionTask?

    /// Calls `update` with everything heard so far, each time more is understood.
    func start(update: @escaping @MainActor (String) -> Void) async {
        problem = nil
        guard await Self.askForSpeech(), await AVAudioApplication.requestRecordPermission() else {
            problem = "Allow the microphone and speech recognition for Cilantro in Settings."
            return
        }
        guard let recognizer = SFSpeechRecognizer(), recognizer.isAvailable else {
            problem = "Speech recognition isn't available right now."
            return
        }
        let request = SFSpeechAudioBufferRecognitionRequest()
        request.addsPunctuation = true
        request.requiresOnDeviceRecognition = recognizer.supportsOnDeviceRecognition
        do {
            let session = AVAudioSession.sharedInstance()
            try session.setCategory(.record, mode: .measurement, options: .duckOthers)
            try session.setActive(true, options: .notifyOthersOnDeactivation)
            guard engine.inputNode.outputFormat(forBus: 0).sampleRate > 0 else {
                problem = "No microphone was found."
                return
            }
            Self.feed(request, from: engine.inputNode)
            engine.prepare()
            try engine.start()
        } catch {
            engine.inputNode.removeTap(onBus: 0)
            problem = "The microphone couldn't start. \(error.localizedDescription)"
            return
        }
        self.request = request
        isListening = true
        task = Self.listen(recognizer, request) { [weak self] text, isDone in
            Task { @MainActor in
                if let text { update(text) }
                if isDone { self?.stop() }
            }
        }
    }

    func stop() {
        guard isListening else { return }
        isListening = false
        engine.stop()
        engine.inputNode.removeTap(onBus: 0)
        request?.endAudio()
        request = nil
        task = nil
        try? AVAudioSession.sharedInstance().setActive(false, options: .notifyOthersOnDeactivation)
    }

    // These callbacks arrive on background threads, so they're kept off the main actor.

    private nonisolated static func askForSpeech() async -> Bool {
        await withCheckedContinuation { done in
            SFSpeechRecognizer.requestAuthorization { done.resume(returning: $0 == .authorized) }
        }
    }

    private nonisolated static func feed(_ request: SFSpeechAudioBufferRecognitionRequest, from input: AVAudioInputNode) {
        nonisolated(unsafe) let request = request
        input.installTap(onBus: 0, bufferSize: 1024, format: input.outputFormat(forBus: 0)) { buffer, _ in
            request.append(buffer)
        }
    }

    private nonisolated static func listen(
        _ recognizer: SFSpeechRecognizer,
        _ request: SFSpeechAudioBufferRecognitionRequest,
        heard: @escaping @Sendable (String?, Bool) -> Void
    ) -> SFSpeechRecognitionTask {
        recognizer.recognitionTask(with: request) { result, error in
            heard(result?.bestTranscription.formattedString, error != nil || result?.isFinal == true)
        }
    }
}
