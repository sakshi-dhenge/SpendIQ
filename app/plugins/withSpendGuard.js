const { AndroidConfig, withAndroidManifest, withAppBuildGradle } = require('expo/config-plugins');

// Expo depends on the autolinked library. Compile the activity in the app so it
// can use Expo's ReactActivityDelegateWrapper without a Gradle dependency cycle.
module.exports = (config) => {
  // Launchers keep an app's old icon until its version code changes, so every build passes its own number.
  config.android = { ...config.android, versionCode: Number(process.env.SPENDIQ_BUILD) || 1 };
  config = withAndroidManifest(config, (config) => {
    const activity = AndroidConfig.Manifest.getMainActivityOrThrow(config.modResults);
    // Expo SDK 58 generates an empty SEND_MULTIPLE filter even for single-share apps.
    activity['intent-filter'] = activity['intent-filter'].filter((f) =>
      !(f.$?.['expo-sharing-intent-filters'] && !f.data?.length && f.action?.[0].$['android:name'] === 'android.intent.action.SEND_MULTIPLE'));
    AndroidConfig.Manifest.addMetaDataItemToMainApplication(activity, 'android.app.shortcuts', '@xml/spend_shortcuts', 'resource');
    return config;
  });
  return withAppBuildGradle(config, (config) => {
    const sources = [
      'android.sourceSets.main.java.srcDir("../../modules/spend-guard/android/activity")',
      'android.sourceSets.main.res.srcDir("../../src/i18n/shortcuts")',
    ];
    for (const source of sources) {
      if (!config.modResults.contents.includes(source)) config.modResults.contents += `\n${source}\n`;
    }
    return config;
  });
};
