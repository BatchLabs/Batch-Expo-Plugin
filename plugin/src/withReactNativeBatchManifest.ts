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

type MainApplication = ReturnType<typeof getMainApplicationOrThrow>;

/**
 * Writes a meta-data entry so that it is the only one with its name.
 *
 * Without `--clean`, `expo prebuild` runs on the manifest it generated the last
 * time. Versions of this plugin up to 1.2.1 appended their entries on every
 * run, so such a manifest can hold several copies of one entry, and
 * addMetaDataItemToMainApplication only updates the first. Every copy is
 * dropped first, then the entry is added back once.
 */
const setMetaData = (
  mainApplication: MainApplication,
  name: string,
  value: string,
  type: "value" | "resource" = "value",
): void => {
  if (mainApplication["meta-data"]) {
    mainApplication["meta-data"] = mainApplication["meta-data"].filter(
      (item) => item.$["android:name"] !== name,
    );
  }
  addMetaDataItemToMainApplication(mainApplication, name, value, type);
};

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
  const mainApplication = getMainApplicationOrThrow(modResults);
  setMetaData(
    mainApplication,
    "batch.profile_custom_id_migration_enabled",
    String(profileCustomIdMigrationEnabled),
  );
  setMetaData(
    mainApplication,
    "batch.profile_custom_data_migration_enabled",
    String(profileCustomDataMigrationEnabled),
  );
  setMetaData(
    mainApplication,
    "batch_opted_out_by_default",
    String(defaultOptedOut),
  );
  setMetaData(
    mainApplication,
    "batch_do_not_disturb_initial_state",
    String(doNotDisturb),
  );
  if (props.androidSmallIconResourceId) {
    setMetaData(
      mainApplication,
      "com.batch.android.push.smallicon",
      props.androidSmallIconResourceId,
      "resource",
    );
  }
  if (props.androidNotificationsColor) {
    setMetaData(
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
