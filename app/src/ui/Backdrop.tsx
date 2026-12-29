import { useId } from 'react';
import { StyleSheet, View } from 'react-native';
import Svg, { Defs, LinearGradient, Rect, Stop } from 'react-native-svg';
import { c } from './tokens.ts';

/** Colour behind every page, from its top edge down to the page's own colour, so it ends without a line. It never moves. */
export function Backdrop() {
  // On the web a name is looked up in the whole document, and the one on a hidden page draws nothing.
  const id = `backdrop${useId().replace(/\W/g, '')}`;
  return (
    <View pointerEvents="none" accessible={false} importantForAccessibility="no-hide-descendants" style={StyleSheet.absoluteFill}>
      <Svg width="100%" height="100%">
        <Defs><LinearGradient id={id} x1="0" y1="0" x2="0" y2="1">{c.blend.map((colour, i) => <Stop key={i} offset={String(i / (c.blend.length - 1))} stopColor={colour} />)}</LinearGradient></Defs>
        <Rect width="100%" height="100%" fill={`url(#${id})`} />
      </Svg>
    </View>
  );
}
