const { withXcodeProject } = require('expo/config-plugins');

const NAME = 'BudgetWidget';
const SOURCES = '../modules/spend-guard/ios';

// Adds the widget extension that draws the Live Activity, and compiles the Shortcuts actions into the app itself.
// Both use the files in modules/spend-guard/ios directly, so nothing is copied or generated.
module.exports = (config) =>
  withXcodeProject(config, (config) => {
    const project = config.modResults;
    if (project.pbxTargetByName(NAME)) return config;
    const app = project.getFirstTarget().uuid;

    // Without these sections addTarget() skips the dependency, and the app could be packed before its widget exists.
    project.hash.project.objects.PBXTargetDependency ??= {};
    project.hash.project.objects.PBXContainerItemProxy ??= {};
    const widget = project.addTarget(NAME, 'app_extension', NAME, `${config.ios.bundleIdentifier}.widget`);

    const files = ['BudgetAttributes.swift', 'widget/BudgetWidget.swift'];
    const group = project.addPbxGroup(files, 'SpendGuard', `"${SOURCES}"`);
    project.addToPbxGroup(group.uuid, project.getFirstProject().firstProject.mainGroup);
    project.addBuildPhase(files, 'PBXSourcesBuildPhase', 'Sources', widget.uuid);
    project.addBuildPhase([], 'PBXFrameworksBuildPhase', 'Frameworks', widget.uuid);
    project.addSourceFile('app/BudgetIntents.swift', { target: app }, group.uuid);

    const configurations = project.pbxXCBuildConfigurationSection();
    for (const { buildSettings } of Object.values(configurations)) {
      if (buildSettings?.PRODUCT_NAME !== `"${NAME}"`) continue;
      Object.assign(buildSettings, {
        CODE_SIGN_STYLE: 'Automatic',
        CURRENT_PROJECT_VERSION: `"${config.ios.buildNumber ?? '1'}"`,
        GENERATE_INFOPLIST_FILE: 'YES',
        INFOPLIST_FILE: `"${SOURCES}/widget/Info.plist"`,
        INFOPLIST_KEY_CFBundleDisplayName: `"${config.name}"`,
        IPHONEOS_DEPLOYMENT_TARGET: '16.4',
        MARKETING_VERSION: `"${config.version}"`,
        SWIFT_VERSION: '5.0',
        TARGETED_DEVICE_FAMILY: '"1"',
      });
    }
    return config;
  });
