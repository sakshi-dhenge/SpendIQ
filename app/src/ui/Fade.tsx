import { useId } from 'react';
import { View } from 'react-native';
import Svg, { Defs, LinearGradient, Rect, Stop } from 'react-native-svg';
import { c } from './tokens.ts';

/** What scrolls away melts into whatever is fixed under it. Goes first inside the fixed part. */
export function Fade({ height = 28, color = c.page }: { height?: number; color?: string }) {
  // On the web a name is looked up in the whole document, and the one on a hidden page draws nothing.
  const id = `fade${useId().replace(/\W/g, '')}`;
  return (
    <View pointerEvents="none" accessible={false} importantForAccessibility="no-hide-descendants" style={{ position: 'absolute', left: 0, right: 0, top: -height, height }}>
      <Svg width="100%" height={height}>
        <Defs><LinearGradient id={id} x1="0" y1="0" x2="0" y2="1"><Stop offset="0" stopColor={color} stopOpacity="0" /><Stop offset="1" stopColor={color} stopOpacity="1" /></LinearGradient></Defs>
        <Rect width="100%" height={height} fill={`url(#${id})`} />
      </Svg>
    </View>
  );
}
