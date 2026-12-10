import {
  ConfigPlugin,
  ExportedConfigWithProps,
  IOSConfig,
  XcodeProject,
  withPodfile,
  withXcodeProject,
} from "expo/config-plugins";
import fs from "fs";
import path from "path";

import { Props } from "./withReactNativeBatch";
import {
  BATCH_TARGET_NAME,
  BATCH_DEFAULT_IOS_RICH_NOTIFICATIONS,
  BATCH_EXTENSION_PACKAGE_URL,
  BATCH_EXTENSION_PACKAGE_MIN_VERSION,
  BATCH_EXTENSION_PRODUCT_NAME,
  LEGACY_PODFILE_TARGET_REGEX,
} from "./constants";
import { resolveBooleanProps } from "./helpers";

const infoPlistFileName = `${BATCH_TARGET_NAME}-Info.plist`;
const entitlementsFileName = `${BATCH_TARGET_NAME}.entitlements`;
const notificationServiceFileName = "NotificationService.swift";

export const withReactNativeBatchRichNotifications: ConfigPlugin<Props> = (
  config,
  props,
) => {
  const enableIOSRichNotifications = resolveBooleanProps(
    props.enableIOSRichNotifications,
    BATCH_DEFAULT_IOS_RICH_NOTIFICATIONS,
  );
  if (!enableIOSRichNotifications) {
    return config;
  }
  let newConfig = withXcodeProject(config, async (config) => {
    const pbxProject = config.modResults;
    if (pbxProject.pbxGroupByName(BATCH_TARGET_NAME)) {
      console.debug(
        "[Batch] Batch Rich Notifications extension already added. Refreshing its build settings.",
      );
    } else {
      createExtensionTarget(pbxProject, config);
    }
    syncExtensionBuildSettings(pbxProject, config);
    addBatchExtensionPackage(pbxProject);
    config.modResults = pbxProject;
    return config;
  });

  // BatchExtension now comes from SPM: drop the pod added by older versions
  newConfig = withPodfile(newConfig, (config) => {
    const contents = config.modResults.contents;
    if (LEGACY_PODFILE_TARGET_REGEX.test(contents)) {
      // The match starts with the line break ending the previous line: put one
      // back, or whatever follows the block ends up glued to that line.
      config.modResults.contents = `${contents
        .replace(LEGACY_PODFILE_TARGET_REGEX, "\n")
        .trimEnd()}\n`;
    }
    return config;
  });

  return newConfig;
};

/**
 * Copies the extension sources next to the app and registers the extension
 * target, its group and its build phase. Its build settings are applied by
 * syncExtensionBuildSettings, which also runs on later prebuilds.
 */
const createExtensionTarget = (
  pbxProject: XcodeProject,
  config: ExportedConfigWithProps<XcodeProject>,
): void => {
  const templateRoot = path.resolve(
    __dirname,
    "..",
    "..",
    "ios",
    "rich-notifications",
  );
  const extensionSourceRoot = path.join(
    config.modRequest.platformProjectRoot,
    BATCH_TARGET_NAME,
  );

  // Copy extension files to the project directory
  fs.mkdirSync(extensionSourceRoot, { recursive: true });
  for (const fileName of [
    infoPlistFileName,
    entitlementsFileName,
    notificationServiceFileName,
  ]) {
    const sourcePath = path.join(templateRoot, fileName);
    const destinationPath = path.join(extensionSourceRoot, fileName);
    if (!fs.existsSync(destinationPath) && fs.existsSync(sourcePath)) {
      fs.copyFileSync(sourcePath, destinationPath);
    }
  }

  const objects = pbxProject.hash.project.objects;
  // Fix to have the target dependency from the app target
  objects["PBXTargetDependency"] = objects["PBXTargetDependency"] || {};
  objects["PBXContainerItemProxy"] = objects["PBXContainerItemProxy"] || {};

  // Add a new target
  const batchTarget = pbxProject.addTarget(
    BATCH_TARGET_NAME,
    "app_extension",
    BATCH_TARGET_NAME,
    `${config.ios?.bundleIdentifier}.${BATCH_TARGET_NAME}`,
  );

  const batchGroup = pbxProject.addPbxGroup(
    [notificationServiceFileName, infoPlistFileName, entitlementsFileName],
    BATCH_TARGET_NAME,
    BATCH_TARGET_NAME,
  );
  const groups = objects["PBXGroup"];
  for (const groupUUID of Object.keys(groups)) {
    if (
      typeof groups[groupUUID] === "object" &&
      groups[groupUUID].name === undefined &&
      groups[groupUUID].path === undefined
    ) {
      pbxProject.addToPbxGroup(batchGroup.uuid, groupUUID);
    }
  }

  // Add build phase
  pbxProject.addBuildPhase(
    [notificationServiceFileName],
    "PBXSourcesBuildPhase",
    "Sources",
    batchTarget.uuid,
  );
};

/**
 * Applies every build setting the extension target needs. This runs on each
 * prebuild and not only when the target is created, so changing the app version
 * or its deployment target and running `expo prebuild` without `--clean` keeps
 * the extension in sync instead of leaving stale values behind.
 *
 * The extension Info.plist resolves its version from $(MARKETING_VERSION) and
 * $(CURRENT_PROJECT_VERSION). Expo writes the app version to the app Info.plist
 * only and never touches the build settings, so without this the extension is
 * always built as 1.0 (1) and App Store Connect reports an ITMS-90473
 * CFBundleVersion mismatch with its containing application.
 */
const syncExtensionBuildSettings = (
  pbxProject: XcodeProject,
  config: ExportedConfigWithProps<XcodeProject>,
): void => {
  const entitlementsFilePath = path.posix.join(
    BATCH_TARGET_NAME,
    entitlementsFileName,
  );
  const appTargetBuildSettings = getAppTargetBuildSettings(pbxProject);
  const swiftVersion = appTargetBuildSettings["SWIFT_VERSION"];
  const devTeam = appTargetBuildSettings["DEVELOPMENT_TEAM"];
  const deploymentTarget = appTargetBuildSettings["IPHONEOS_DEPLOYMENT_TARGET"];
  // Resolved with Expo's own helpers so the extension always ends up with the
  // exact values written to the app Info.plist, fallbacks included.
  const version = IOSConfig.Version.getVersion(config);
  const buildNumber = IOSConfig.Version.getBuildNumber(config);

  const configs = pbxProject.pbxXCBuildConfigurationSection();
  for (const id in configs) {
    const buildSettings = configs[id].buildSettings;
    if (
      !buildSettings ||
      unquote(buildSettings["PRODUCT_NAME"]) !== BATCH_TARGET_NAME
    ) {
      continue;
    }
    if (devTeam) {
      buildSettings["DEVELOPMENT_TEAM"] = devTeam;
    }
    buildSettings["CODE_SIGN_ENTITLEMENTS"] = `"${entitlementsFilePath}"`;
    buildSettings["CODE_SIGN_STYLE"] = "Automatic";
    buildSettings["CURRENT_PROJECT_VERSION"] = buildNumber;
    buildSettings["MARKETING_VERSION"] = version;
    buildSettings["SWIFT_VERSION"] = swiftVersion || "5.0";
    buildSettings["TARGETED_DEVICE_FAMILY"] = `"1,2"`;
    buildSettings["IPHONEOS_DEPLOYMENT_TARGET"] = deploymentTarget || "15.1";
  }
};

/**
 * Links the BatchExtension Swift package to the extension target. Every object
 * is looked up before being created, so later prebuilds reuse it.
 *
 * The package reference itself is rewritten on each prebuild, so that raising
 * BATCH_EXTENSION_PACKAGE_MIN_VERSION reaches existing projects. A version
 * requirement edited by hand in Xcode is therefore lost on the next prebuild.
 */
const addBatchExtensionPackage = (pbxProject: XcodeProject): void => {
  const objects = pbxProject.hash.project.objects;
  const targetId = Object.keys(pbxProject.pbxNativeTargetSection()).find(
    (id) =>
      unquote(pbxProject.pbxNativeTargetSection()[id]?.name) ===
      BATCH_TARGET_NAME,
  );
  if (!targetId) {
    return;
  }
  const target = pbxProject.pbxNativeTargetSection()[targetId];

  objects["XCRemoteSwiftPackageReference"] ??= {};
  const packageRefs = objects["XCRemoteSwiftPackageReference"];
  let packageRefId = Object.keys(packageRefs).find(
    (id) =>
      normalizeRepositoryUrl(unquote(packageRefs[id]?.repositoryURL)) ===
      normalizeRepositoryUrl(BATCH_EXTENSION_PACKAGE_URL),
  );
  const packageComment = `XCRemoteSwiftPackageReference "${path.basename(
    BATCH_EXTENSION_PACKAGE_URL,
  )}"`;
  if (!packageRefId) {
    packageRefId = pbxProject.generateUuid();
    packageRefs[`${packageRefId}_comment`] = packageComment;
  }
  packageRefs[packageRefId] = {
    isa: "XCRemoteSwiftPackageReference",
    repositoryURL: `"${BATCH_EXTENSION_PACKAGE_URL}"`,
    requirement: {
      kind: "upToNextMajorVersion",
      minimumVersion: BATCH_EXTENSION_PACKAGE_MIN_VERSION,
    },
  };

  const project = pbxProject.getFirstProject().firstProject;
  project.packageReferences ??= [];
  if (
    !project.packageReferences.some((ref: any) => ref.value === packageRefId)
  ) {
    project.packageReferences.push({
      value: packageRefId,
      comment: packageComment,
    });
  }

  objects["XCSwiftPackageProductDependency"] ??= {};
  const productDeps = objects["XCSwiftPackageProductDependency"];
  target.packageProductDependencies ??= [];
  let productDepId = target.packageProductDependencies
    .map((dep: any) => dep.value)
    .find(
      (id: string) =>
        unquote(productDeps[id]?.productName) === BATCH_EXTENSION_PRODUCT_NAME,
    );
  if (!productDepId) {
    productDepId = pbxProject.generateUuid();
    productDeps[productDepId] = {
      isa: "XCSwiftPackageProductDependency",
      package: packageRefId,
      package_comment: packageComment,
      productName: BATCH_EXTENSION_PRODUCT_NAME,
    };
    productDeps[`${productDepId}_comment`] = BATCH_EXTENSION_PRODUCT_NAME;
    target.packageProductDependencies.push({
      value: productDepId,
      comment: BATCH_EXTENSION_PRODUCT_NAME,
    });
  }

  // Not pbxFrameworksBuildPhaseObj: it falls back to the app's phase
  const findFrameworksPhase = (): any => {
    const phases = objects["PBXFrameworksBuildPhase"] ?? {};
    const phaseRef = target.buildPhases?.find((ref: any) => phases[ref.value]);
    return phaseRef && phases[phaseRef.value];
  };
  if (!findFrameworksPhase()) {
    pbxProject.addBuildPhase(
      [],
      "PBXFrameworksBuildPhase",
      "Frameworks",
      targetId,
    );
  }
  const frameworksPhase = findFrameworksPhase();
  const buildFiles = objects["PBXBuildFile"];
  const isLinked = frameworksPhase.files.some(
    (file: any) => buildFiles[file.value]?.productRef === productDepId,
  );
  if (!isLinked) {
    const buildFileId = pbxProject.generateUuid();
    const buildFileComment = `${BATCH_EXTENSION_PRODUCT_NAME} in Frameworks`;
    buildFiles[buildFileId] = {
      isa: "PBXBuildFile",
      productRef: productDepId,
      productRef_comment: BATCH_EXTENSION_PRODUCT_NAME,
    };
    buildFiles[`${buildFileId}_comment`] = buildFileComment;
    frameworksPhase.files.push({
      value: buildFileId,
      comment: buildFileComment,
    });
  }
};

/**
 * Build settings keep the quotes they were written with, and the tools that
 * rewrite the project after us (CocoaPods and Xcode) drop the ones they judge
 * unneeded. PRODUCT_NAME must therefore be compared without them, otherwise the
 * extension configurations go unnoticed on every prebuild but the first one.
 */
const unquote = (value: unknown): string =>
  typeof value === "string" ? value.replace(/^"(.*)"$/, "$1") : "";

/**
 * Xcode accepts a package URL with or without ".git" and a trailing slash, and
 * reads them as the same package: adding ours next to such a reference would
 * make the project declare it twice.
 */
const normalizeRepositoryUrl = (url: string): string =>
  url
    .toLowerCase()
    .replace(/\/+$/, "")
    .replace(/\.git$/, "");

const getAppTargetBuildSettings: any = (pbxProject: XcodeProject): object => {
  const nativeTargets = pbxProject.pbxNativeTargetSection();
  const appTarget: any = Object.entries(nativeTargets).find(
    ([, value]: any) => {
      return (
        value &&
        typeof value === "object" &&
        value.productType === '"com.apple.product-type.application"'
      );
    },
  )?.[1];
  const appConfigListId = appTarget?.buildConfigurationList;
  const configList = pbxProject.pbxXCConfigurationList()?.[appConfigListId];
  const buildConfigs = configList?.buildConfigurations || [];
  const allConfigs = pbxProject.pbxXCBuildConfigurationSection();
  return allConfigs[buildConfigs[0]?.value]?.buildSettings || {};
};
