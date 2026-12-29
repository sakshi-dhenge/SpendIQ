// Enable Metro graph optimization and tree shaking for production exports (works automatically in `expo export`).
if (process.env.NODE_ENV === 'production' || process.argv.includes('export')) {
  process.env.EXPO_UNSTABLE_METRO_OPTIMIZE_GRAPH ??= '1';
  process.env.EXPO_UNSTABLE_TREE_SHAKING ??= '1';
}

const { getDefaultConfig } = require('expo/metro-config');

const config = getDefaultConfig(__dirname);
config.transformer.minifierConfig = {
  ...config.transformer.minifierConfig,
  compress: {
    ...(typeof config.transformer.minifierConfig?.compress === 'object' ? config.transformer.minifierConfig.compress : {}),
    passes: 2,
  },
};

module.exports = config;
