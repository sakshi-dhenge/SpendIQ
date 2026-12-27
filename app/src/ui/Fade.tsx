import { View } from 'react-native';
import Svg, { Defs, LinearGradient, Rect, Stop } from 'react-native-svg';
import { c } from './tokens.ts';

/** What scrolls away melts into whatever is fixed under it. Goes first inside the fixed part. */
export const Fade = ({ height = 28 }: { height?: number }) => (
  <View pointerEvents="none" accessible={false} importantForAccessibility="no-hide-descendants" style={{ position: 'absolute', left: 0, right: 0, top: -height, height }}>
    <Svg width="100%" height={height}>
      <Defs><LinearGradient id="fade" x1="0" y1="0" x2="0" y2="1"><Stop offset="0" stopColor={c.page} stopOpacity="0" /><Stop offset="1" stopColor={c.page} stopOpacity="1" /></LinearGradient></Defs>
      <Rect width="100%" height={height} fill="url(#fade)" />
    </Svg>
  </View>
);
