import { useState } from 'react';
import { View } from 'react-native';
import { T } from './kit.tsx';
import { Rolling } from './Rolling.tsx';
import { c } from './tokens.ts';

/** A page's one big amount, with what it is underneath. A longer amount is set smaller, never cut. */
export function Total({ value, label, color, quick, note }: { value: number; label: string; color?: string; /** Follows a finger. */ quick?: boolean; note?: string }) {
  const [width, setWidth] = useState(0);
  return (
    <View onLayout={(e) => setWidth(e.nativeEvent.layout.width)}>
      {/* The rupee sign has a little air on its left, so it is moved out to stand on the line of the words. */}
      <View style={{ height: 56, marginLeft: -2 }}>{width ? <Rolling value={value} size={48} width={width} color={color} quick={quick} /> : null}</View>
      <T w="m">{label}</T>
      {note ? <T size="small" color={c.onSky}>{note}</T> : null}
    </View>
  );
}
