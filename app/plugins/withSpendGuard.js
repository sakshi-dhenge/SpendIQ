const { withAppBuildGradle } = require('expo/config-plugins');

// Expo depends on the autolinked library. Compile the activity in the app so it
// can use Expo's ReactActivityDelegateWrapper without a Gradle dependency cycle.
module.exports = (config) =>
  withAppBuildGradle(config, (config) => {
    const source = 'android.sourceSets.main.java.srcDir("../../modules/spend-guard/android/activity")';
    if (!config.modResults.contents.includes(source)) {
      config.modResults.contents += `\n${source}\n`;
    }
    return config;
  });
