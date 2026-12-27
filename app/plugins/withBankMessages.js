const { withAndroidManifest } = require('expo/config-plugins');

const SMS = ['android.permission.READ_SMS', 'android.permission.RECEIVE_SMS'];

// Google Play Protect blocks an app installed from a file if it asks for SMS, so only a build made with SPENDIQ_SMS=1 does.
// Any other build also takes the permission out, in case the Android folder was kept from one that had it.
module.exports = (config) =>
  withAndroidManifest(config, (config) => {
    const { manifest } = config.modResults;
    manifest['uses-permission'] = (manifest['uses-permission'] ?? []).filter((p) => !SMS.includes(p.$['android:name']));
    if (process.env.SPENDIQ_SMS === '1') manifest['uses-permission'].push({ $: { 'android:name': SMS[0] } });
    return config;
  });
