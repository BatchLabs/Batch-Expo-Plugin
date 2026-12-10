// swift-tools-version: 6.0

// Used by Expo's Swift Package Manager mode only: CocoaPods builds from
// ios/BatchExpoPlugin.podspec.
//
// Expo links this package through a symlink at
// <app>/ios/build/generated/autolinking/expo/direct/@batch.com/expo-plugin,
// and the relative paths below resolve from there.

import PackageDescription

let package = Package(
    name: "BatchExpoPlugin",
    // ExpoModulesCoreHeaders requires iOS 16.4.
    platforms: [.iOS("16.4")],
    products: [
        // Expo's generated modules provider imports "BatchExpoPlugin".
        .library(name: "BatchExpoPlugin", targets: ["BatchExpoPlugin"]),
    ],
    dependencies: [
        // Depending on it makes Expo use this manifest instead of generating one.
        .package(path: "../../ExpoModulesCoreHeaders"),
        // @batch.com/react-native-plugin, whose module is RNBatchPush.
        .package(name: "ReactNativePlugin", path: "../../../../libs/ReactNativePlugin"),
    ],
    targets: [
        .target(
            name: "BatchExpoPlugin",
            dependencies: [
                .product(name: "ExpoModulesCoreHeaders", package: "ExpoModulesCoreHeaders"),
                .product(name: "ReactNativePlugin", package: "ReactNativePlugin"),
            ],
            path: "ios",
            // rich-notifications/ belongs to the notification service extension.
            sources: ["ExpoBatchAppDelegate.swift"]
        ),
    ],
    swiftLanguageModes: [.v5]
)
