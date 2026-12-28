import { useEffect, useState } from 'react';
import { View } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withSpring } from 'react-native-reanimated';
import { Icon } from './Icon.tsx';
import { feedback, T, Tap, useReducedMotion } from './kit.tsx';
import { c, radius, RING, tall } from './tokens.ts';

/** Chosen or not, for a row that can be ticked. */
export const Tick = ({ on }: { on: boolean }) => (
  <Animated.View style={{ width: 24, height: 24, borderRadius: radius.full, borderWidth: RING, borderColor: on ? c.ink : c.step, backgroundColor: on ? c.ink : c.page, alignItems: 'center', justifyContent: 'center', transitionProperty: ['backgroundColor', 'borderColor'], transitionDuration: 160 }}>
    <Animated.View style={{ opacity: on ? 1 : 0, transform: [{ scale: on ? 1 : 0.6 }], transitionProperty: ['opacity', 'transform'], transitionDuration: 180, transitionTimingFunction: 'ease-out' }}><Icon name="check" size={14} color={c.page} weight={2.4} /></Animated.View>
  </Animated.View>
);

/** Around the thumb, which is as tall as a small button. */
const INSET = 4;

/** One of a few, all in view. The white thumb slides to the one that is chosen. */
export function Segments<V extends string | number>({ options, value, onPick }: { options: [V, string][]; value: V; onPick: (v: V) => void }) {
  const still = useReducedMotion();
  const [width, setWidth] = useState(0);
  const found = options.findIndex(([v]) => v === value);
  const at = Math.max(0, found);
  const x = useSharedValue(at);
  useEffect(() => { x.value = still ? at : withSpring(at, { damping: 26, stiffness: 320, mass: 0.8 }); }, [at, still, x]);
  const each = (width - INSET * 2) / options.length;
  const thumb = useAnimatedStyle(() => ({ transform: [{ translateX: x.value * each }] }), [each]);
  return (
    <View accessibilityRole="radiogroup" onLayout={(e) => setWidth(e.nativeEvent.layout.width)} style={{ height: tall.small + INSET * 2, borderRadius: radius.full, backgroundColor: c.soft, padding: INSET, flexDirection: 'row' }}>
      {width && found >= 0 ? <Animated.View style={[{ position: 'absolute', top: INSET, left: INSET, width: each, height: tall.small, borderRadius: radius.full, backgroundColor: c.page, boxShadow: `0 1px 3px ${c.shade}` }, thumb]} /> : null}
      {options.map(([v, name]) => {
        const on = v === value;
        return (
          <Tap key={v} accessibilityRole="radio" accessibilityState={{ selected: on }} onPress={() => { if (!on) feedback('tick'); onPick(v); }} hitSlop={{ top: INSET, bottom: INSET }} style={{ flex: 1, alignItems: 'center', justifyContent: 'center' }}>
            <T size="small" w={on ? 's' : 'm'} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.8}>{name}</T>
          </Tap>
        );
      })}
    </View>
  );
}
