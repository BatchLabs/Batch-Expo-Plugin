// Default config plugin
export const BATCH_DO_NOT_DISTURB_INITIAL_STATE = false;
export const BATCH_DEFAULT_OPT_OUT_INITIAL_STATE = false;
export const BATCH_DEFAULT_PROFILE_CUSTOM_ID_MIGRATION = true;
export const BATCH_DEFAULT_PROFILE_CUSTOM_DATA_MIGRATION = true;
export const BATCH_DEFAULT_IOS_RICH_NOTIFICATIONS = false;

// Batch Rich Push
export const BATCH_TARGET_NAME = "ExpoBatchRichNotifications";
export const BATCH_EXTENSION_PACKAGE_URL =
  "https://github.com/BatchLabs/Batch-iOS-SDK-Extension";
export const BATCH_EXTENSION_PACKAGE_MIN_VERSION = "4.0.0";
export const BATCH_EXTENSION_PRODUCT_NAME = "BatchExtension";
// Podfile block added by plugin versions up to 1.2.1, removed on prebuild
export const LEGACY_PODFILE_TARGET_REGEX = new RegExp(
  `\\n*^target '${BATCH_TARGET_NAME}' do$[\\s\\S]*?^end$\\n?`,
  "m",
);
