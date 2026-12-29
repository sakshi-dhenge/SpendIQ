// Tree shaking for the website only: `expo export`. Android is bundled by `expo export:embed`, and its app stays built the way it was tested.
if (process.argv.includes('export')) {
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

const path = require('node:path');
// Reanimated marks its barrel as having side effects, so Metro keeps unused presets, sensors, screen transitions, and Jest helpers on web.
// Drop only modules that SpendIQ never imports or animates (web export only; Android stays untouched).
const UNUSED_REANIMATED = /react-native-reanimated\/lib\/module\/(?:layoutReanimation\/(?:(?:defaultAnimations|web\/animation)\/(?:Bounce|Flip|Lightspeed|Pinwheel|Roll|Rotate|Stretch)|defaultTransitions\/(?:CurvedTransition|EntryExitTransition|FadingTransition|JumpingTransition|SequencedTransition))|screenTransition\/.+|jestUtils|component\/(?:PerformanceMonitor|SharedTransitionBoundary|ReducedMotionConfig|LayoutAnimationConfig)|hook\/(?:useAnimatedKeyboard|useAnimatedSensor|useScrollOffset|useTimestamp)|common\/style\/processors\/(?:backgroundImage|filter))\.js$/;
// Files imported with `.ts` so Node tests resolve them natively, swapped to lean web implementations by Metro.
const WEB_SWAPS = new Map([
  [path.resolve(__dirname, 'src/guard/intent.ts'), path.resolve(__dirname, 'src/guard/intentWeb.ts')],
  [path.resolve(__dirname, 'src/state/placesSort.ts'), path.resolve(__dirname, 'src/state/placesSortWeb.ts')],
  [path.resolve(__dirname, 'src/state/mailLoader.ts'), path.resolve(__dirname, 'src/state/mailLoaderWeb.ts')],
]);
const prevResolve = config.resolver.resolveRequest;
config.resolver.resolveRequest = (context, moduleName, platform) => {
  const res = prevResolve ? prevResolve(context, moduleName, platform) : context.resolveRequest(context, moduleName, platform);
  if (platform === 'web' && res.type === 'sourceFile') {
    const swap = WEB_SWAPS.get(path.resolve(res.filePath));
    if (swap) return { type: 'sourceFile', filePath: swap };
    if (UNUSED_REANIMATED.test(res.filePath.replace(/\\/g, '/'))) return { type: 'empty' };
  }
  return res;
};

module.exports = config;
