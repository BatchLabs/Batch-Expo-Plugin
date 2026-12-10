UPCOMING
----

**Core**

- The iOS rich notifications extension now gets `BatchExtension` through Swift Package Manager instead of CocoaPods. If you keep your `ios` folder between prebuilds, run `pod install` after the next one.
- Added support for Expo's experimental Swift Package Manager mode (`experiments.swiftPackageManager`). It requires Expo 58.0.21 or higher and `@batch.com/react-native-plugin` 12.3.0 or higher. CocoaPods remains the default.


1.2.1
----

**Core**

- Fixed an issue where the plugin overwrote the `aps-environment` entitlement set in your app configuration. It is now only added when it is missing.
- Fixed an issue where the iOS rich notifications extension was built with a `1.0 (1)` version, which caused an `ITMS-90473` mismatch on App Store Connect. Its build settings are now refreshed from your app configuration on every prebuild.


1.2.0
----

**Core**

- Added iOS rich push notifications support. This can be toggled using the `enableIOSRichNotifications` property in your `app.json`.


1.1.0
----

**Core**

- Introduced `androidSmallIconResourceId` and `androidNotificationsColor` configuration options for enhanced notification customization.
- Fixed an issue where expo prebuild would fail if the Batch API key was not configured.


1.0.0
----

This initial release introduces the Batch-Expo-Plugin, a config plugin designed to automatically set up the native configuration for the Batch React-Native-Plugin during the expo prebuild`.

**Migration**

Previously, Expo support was directly integrated into the Batch-React-Native-Plugin.
This support has now been removed and replaced by this dedicated plugin.
If you were using an older version, please see our [migration guide](https://doc.batch.com/react-native/advanced/11x-migration/) for more info on how to update your current Batch implementation.

**Requirements**

- Expo SDK 54 or higher
- `@batch.com/react-native-plugin` 12.0.0 or higher




