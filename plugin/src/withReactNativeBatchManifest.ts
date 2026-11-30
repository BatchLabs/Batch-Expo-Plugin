import {
  AndroidConfig,
  ConfigPlugin,
  AndroidManifest,
  withAndroidManifest,
} from "expo/config-plugins";

import {
  BATCH_DEFAULT_PROFILE_CUSTOM_DATA_MIGRATION,
  BATCH_DEFAULT_PROFILE_CUSTOM_ID_MIGRATION,
  BATCH_DEFAULT_OPT_OUT_INITIAL_STATE,
  BATCH_DO_NOT_DISTURB_INITIAL_STATE,
} from "./constants";
import { Props } from "./withReactNativeBatch";
import { resolveBooleanProps } from "./helpers";

const { addMetaDataItemToMainApplication, getMainApplicationOrThrow } =
  AndroidConfig.Manifest;

export const modifyAndroidManifest = (
  modResults: AndroidManifest,
  props: Props,
): AndroidManifest => {
  const profileCustomIdMigrationEnabled = resolveBooleanProps(
    props.enableProfileCustomIDMigration,
    BATCH_DEFAULT_PROFILE_CUSTOM_ID_MIGRATION,
  );
  const profileCustomDataMigrationEnabled = resolveBooleanProps(
    props.enableProfileCustomDataMigration,
    BATCH_DEFAULT_PROFILE_CUSTOM_DATA_MIGRATION,
  );
  const defaultOptedOut = resolveBooleanProps(
    props.enableDefaultOptOut,
    BATCH_DEFAULT_OPT_OUT_INITIAL_STATE,
  );
  const doNotDisturb = resolveBooleanProps(
    props.enableDoNotDisturb,
    BATCH_DO_NOT_DISTURB_INITIAL_STATE,
  );
  // addMetaDataItemToMainApplication updates an entry that already exists.
  // Without `--clean`, `expo prebuild` runs on the manifest it generated the
  // last time, so appending would add one more copy on every run.
  const mainApplication = getMainApplicationOrThrow(modResults);
  addMetaDataItemToMainApplication(
    mainApplication,
    "batch.profile_custom_id_migration_enabled",
    String(profileCustomIdMigrationEnabled),
  );
  addMetaDataItemToMainApplication(
    mainApplication,
    "batch.profile_custom_data_migration_enabled",
    String(profileCustomDataMigrationEnabled),
  );
  addMetaDataItemToMainApplication(
    mainApplication,
    "batch_opted_out_by_default",
    String(defaultOptedOut),
  );
  addMetaDataItemToMainApplication(
    mainApplication,
    "batch_do_not_disturb_initial_state",
    String(doNotDisturb),
  );
  if (props.androidSmallIconResourceId) {
    addMetaDataItemToMainApplication(
      mainApplication,
      "com.batch.android.push.smallicon",
      props.androidSmallIconResourceId,
      "resource",
    );
  }
  if (props.androidNotificationsColor) {
    addMetaDataItemToMainApplication(
      mainApplication,
      "com.batch.android.push.color",
      props.androidNotificationsColor,
    );
  }
  return modResults;
};

export const withReactNativeBatchManifest: ConfigPlugin<Props> = (
  config,
  props,
) => {
  return withAndroidManifest(config, (config) => {
    config.modResults = modifyAndroidManifest(config.modResults, props);
    return config;
  });
};
