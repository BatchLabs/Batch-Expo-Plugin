<img src="https://static.batch.com/documentation/Readmes/logo_batch_full_178@2x.png" srcset="https://static.batch.com/documentation/Readmes/logo_batch_full_178.png 1x" alt="Batch Logo" />

# Batch Expo Plugin

The Batch Expo Plugin allows you to build meaningful communication experience in your Android/iOS app through highly personalized push notifications & In-App messages.

This is a config plugin for Expo that automatically sets up the native configuration for the [Batch-React-Native-Plugin](https://github.com/BatchLabs/Batch-React-Native-Plugin) during the `expo prebuild`.

Our [📕 setup documentation](https://doc.batch.com/react-native/prerequisites) details the steps to take for an easy and successful integration.

# Prerequisites

As this plugin is built over Batch's Native SDKs, their respective Android and iOS requirements apply.

- Expo SDK 54 or higher
- [Batch-React-Native-Plugin](https://github.com/BatchLabs/Batch-React-Native-Plugin) 12.0.0 or higher

# Swift Package Manager (iOS)

Expo can build your iOS app with Swift Package Manager instead of CocoaPods. Projects created with Expo SDK 59 use it by default, and existing projects keep CocoaPods unless they opt in. The plugin works with both.

With Swift Package Manager, the requirements are higher:

- Expo 58.0.21 or higher
- [Batch-React-Native-Plugin](https://github.com/BatchLabs/Batch-React-Native-Plugin) 12.3.0 or higher

It is turned on in your app config, with a key that depends on your Expo SDK:

| Expo SDK | App config |
| --- | --- |
| 59 | `"ios": { "useCocoaPods": false }` |
| 58 | `"experiments": { "swiftPackageManager": true }` |

Expo SDK 59 ignores the SDK 58 key and goes back to CocoaPods.

The build prints this warning, which you can ignore: `Expo module "@batch.com/expo-plugin" (pod BatchExpoPlugin) depends on 1 CocoaPods dependency with no Swift Package Manager counterpart: RNBatchPush`. The Batch React Native plugin is linked as a Swift package, so don't exclude `@batch.com/expo-plugin` from autolinking as the message suggests.

# Documentation
- [Setup guide](https://doc.batch.com/react-native/prerequisites): start your implementation here!
- [Help center](https://help.batch.com/en/): answers to most questions you may have during the integration
- [API reference](https://batchlabs.github.io/Batch-React-Native-Plugin/): this documents each of the classes and methods in the Batch React-Native Plugin

You may also find this guide useful to review after integration to make sure you're ready to go live: [How can I test the integration on iOS?](https://doc.batch.com/developer/technical-guides/how-to-guides/mobile/ios-specific/how-to-test-the-integration-on-ios) / [How can I test the integration on Android?](https://doc.batch.com/developer/technical-guides/how-to-guides/mobile/android-specific/how-to-test-the-integration-on-android#id-4.-direct-opens-detection)

# Contributing
Please refer to our [contributing guidelines](https://github.com/BatchLabs/Batch-Expo-Plugin/blob/master/CONTRIBUTING.md).

