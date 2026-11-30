import { AndroidManifest } from "expo/config-plugins";

import { modifyAndroidManifest } from "../withReactNativeBatchManifest";

const props = {
  androidApiKey: "ANDROID_KEY",
  iosApiKey: "IOS_KEY",
  androidSmallIconResourceId: "@drawable/icon",
  androidNotificationsColor: "#ff0000",
};

/**
 * A manifest as the Expo template ships it: one application, which already
 * carries a meta-data entry of its own.
 */
const manifest = (): AndroidManifest =>
  ({
    manifest: {
      $: { "xmlns:android": "http://schemas.android.com/apk/res/android" },
      application: [
        {
          $: { "android:name": ".MainApplication" },
          "meta-data": [
            {
              $: {
                "android:name": "expo.modules.updates.ENABLED",
                "android:value": "false",
              },
            },
          ],
        },
      ],
    },
  }) as AndroidManifest;

const metaData = (result: AndroidManifest) =>
  result.manifest.application?.[0]["meta-data"]?.map((item) => item.$) ?? [];

describe("modifyAndroidManifest", () => {
  it("writes the Batch meta-data next to the existing entries", () => {
    expect(metaData(modifyAndroidManifest(manifest(), props))).toEqual([
      {
        "android:name": "expo.modules.updates.ENABLED",
        "android:value": "false",
      },
      {
        "android:name": "batch.profile_custom_id_migration_enabled",
        "android:value": "true",
      },
      {
        "android:name": "batch.profile_custom_data_migration_enabled",
        "android:value": "true",
      },
      {
        "android:name": "batch_opted_out_by_default",
        "android:value": "false",
      },
      {
        "android:name": "batch_do_not_disturb_initial_state",
        "android:value": "false",
      },
      {
        "android:name": "com.batch.android.push.smallicon",
        "android:resource": "@drawable/icon",
      },
      {
        "android:name": "com.batch.android.push.color",
        "android:value": "#ff0000",
      },
    ]);
  });

  it("creates the meta-data list when the application has none", () => {
    const bare = manifest();
    delete bare.manifest.application?.[0]["meta-data"];
    expect(metaData(modifyAndroidManifest(bare, props))).toHaveLength(6);
  });

  it("does not duplicate the entries when prebuild runs again", () => {
    const once = modifyAndroidManifest(manifest(), props);
    const expected = metaData(once);
    const twice = modifyAndroidManifest(once, props);
    expect(metaData(twice)).toEqual(expected);
  });

  it("collapses the copies left by a plugin version that appended", () => {
    const legacy = manifest();
    const stale = {
      $: {
        "android:name": "batch_opted_out_by_default",
        "android:value": "false",
      },
    };
    legacy.manifest.application?.[0]["meta-data"]?.push(
      { $: { ...stale.$ } },
      { $: { ...stale.$ } },
      { $: { ...stale.$ } },
    );
    const entries = metaData(
      modifyAndroidManifest(legacy, { ...props, enableDefaultOptOut: true }),
    );
    expect(
      entries.filter((e) => e["android:name"] === "batch_opted_out_by_default"),
    ).toEqual([
      { "android:name": "batch_opted_out_by_default", "android:value": "true" },
    ]);
    expect(entries).toHaveLength(7);
  });

  it("replaces the value of an entry whose option changed", () => {
    const first = modifyAndroidManifest(manifest(), props);
    const second = modifyAndroidManifest(first, {
      ...props,
      enableDefaultOptOut: true,
      androidNotificationsColor: "#00ff00",
    });
    const entries = metaData(second);
    expect(
      entries.filter((e) => e["android:name"] === "batch_opted_out_by_default"),
    ).toEqual([
      { "android:name": "batch_opted_out_by_default", "android:value": "true" },
    ]);
    expect(
      entries.filter(
        (e) => e["android:name"] === "com.batch.android.push.color",
      ),
    ).toEqual([
      {
        "android:name": "com.batch.android.push.color",
        "android:value": "#00ff00",
      },
    ]);
  });
});
