import { useRef, useState, type ReactNode } from 'react';
import { View } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withSpring, type SharedValue } from 'react-native-reanimated';
import { Strip, type Mark } from '../moment/Strip.tsx';
import { stripHeight, type StripMode } from '../moment/strip.ts';
import { T } from '../ui/kit.tsx';
import { Rise } from '../ui/night.tsx';
import { c } from '../ui/tokens.ts';
import { useTone } from '../ui/tone.ts';

const GAP = 20;
const SPRING = { damping: 24, stiffness: 260, mass: 0.9 };

export type CoachView = { line?: [string, string?]; title?: ReactNode; strip?: StripMode; marks?: Mark[]; labels?: string[]; levels?: SharedValue<number[]>; below?: ReactNode };

export const Big = ({ children, size = 32, color = c.ink }: { children: string; size?: number; color?: string }) => <T w="s" accessibilityRole="header" color={color} style={{ fontSize: size, lineHeight: Math.round(size * 1.2), letterSpacing: -size * 0.032 }}>{children}</T>;
export const Small = ({ children }: { children: string }) => <T color={useTone().sub} style={{ fontSize: 17, lineHeight: 25 }}>{children}</T>;

/** What the coach says, straight on the sky. `at` names the thought, so its words rise again only when it changes, while the same bars carry on from the voice into the answer. */
export function Coach({ at, line, title, strip = { m: 'none' }, marks, labels, levels, below, still }: CoachView & { at: string; still: boolean }) {
  const tone = useTone();
  const [width, setWidth] = useState(0);
  const stripY = useSharedValue(0);
  const shown = useRef(false);
  const slide = useAnimatedStyle(() => ({ transform: [{ translateY: stripY.value }] }));
  return (
    <View accessibilityLiveRegion="polite" onLayout={(e) => setWidth(e.nativeEvent.layout.width)}>
      <View
        onLayout={(e) => {
          const y = e.nativeEvent.layout.height + GAP;
          stripY.value = still || !shown.current ? y : withSpring(y, SPRING);
          shown.current = strip.m !== 'none';
        }}>
        <Rise key={at} still={still}>
          {line ? (
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', gap: 12, marginBottom: 10 }}>
              <T w="m" color={tone.ink} numberOfLines={1} style={{ fontSize: 15, lineHeight: 20, flexShrink: 1 }}>{line[0]}</T>
              {line[1] ? <T w="m" color={tone.ink} style={{ fontSize: 15, lineHeight: 20 }}>{line[1]}</T> : null}
            </View>
          ) : null}
          {title}
        </Rise>
      </View>
      {/* The bars float over the room kept for them, so they slide to their next place instead of jumping there. */}
      <View style={{ height: strip.m === 'none' ? 0 : GAP + stripHeight(strip) }} />
      {width ? (
        <Animated.View pointerEvents="none" style={[{ position: 'absolute', top: 0, left: 0, right: 0, opacity: strip.m === 'none' ? 0 : 1 }, slide]}>
          <Strip mode={strip} width={width} levels={levels} labels={labels} marks={marks} still={still} />
        </Animated.View>
      ) : null}
      {below ? <Rise key={`${at}-below`} still={still} gap={18}>{below}</Rise> : null}
    </View>
  );
}
