// swift-tools-version: 6.2
// Lets the app's core run its tests with `swift test`, without a simulator.
import PackageDescription

let package = Package(
    name: "CilantroCore",
    platforms: [.macOS(.v26), .iOS(.v26)],
    targets: [
        .target(name: "CilantroCore", path: "Cilantro/Core"),
        .testTarget(name: "CilantroCoreTests", dependencies: ["CilantroCore"], path: "Tests"),
    ]
)
