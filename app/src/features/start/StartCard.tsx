import { useRef, useState, type ReactNode } from 'react';
import { View } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withSpring, type SharedValue } from 'react-native-reanimated';
import { Strip, type Mark } from '../../moment/Strip.tsx';
import { stripHeight, type StripMode } from '../../moment/strip.ts';
import { T } from '../../ui/kit.tsx';
import { Rise } from '../../ui/night.tsx';
import { night } from '../../ui/tokens.ts';

const GAP = 14;
const SIDE = 22;
const SPRING = { damping: 24, stiffness: 260, mass: 0.9 };

export type CardView = { line?: [string, string?]; title?: ReactNode; strip?: StripMode; marks?: Mark[]; labels?: string[]; levels?: SharedValue<number[]>; below?: ReactNode };

/** What the coach says. `at` names the thought, so its words rise again only when it changes. */
export const Big = ({ children }: { children: string }) => <T w="s" accessibilityRole="header" color={night.ink} style={{ fontSize: 25, lineHeight: 32, letterSpacing: -0.6 }}>{children}</T>;
export const Small = ({ children }: { children: string }) => <T color={night.sub} style={{ fontSize: 15, lineHeight: 22 }}>{children}</T>;

/** The coach's one card. It stays for the whole first run, and the same bars carry each answer into the next question. */
export function StartCard({ at, line, title, strip = { m: 'none' }, marks, labels, levels, below, still }: CardView & { at: string; still: boolean }) {
  const [full, setFull] = useState(0);
  const tall = useSharedValue(0);
  const stripY = useSharedValue(0);
  const seen = useRef(false);
  const stripShown = useRef(false);
  const shell = useAnimatedStyle(() => ({ height: tall.value }));
  const slide = useAnimatedStyle(() => ({ transform: [{ translateY: stripY.value }] }));
  return (
    <Animated.View onLayout={(e) => setFull(e.nativeEvent.layout.width)} style={[{ backgroundColor: night.bg, borderRadius: 30, overflow: 'hidden' }, shell]}>
      {full ? (
        <View
          accessibilityLiveRegion="polite"
          onLayout={(e) => {
            const h = e.nativeEvent.layout.height;
            tall.value = still || !seen.current ? h : withSpring(h, SPRING);
            seen.current = true;
          }}
          style={{ position: 'absolute', top: 0, left: SIDE, width: full - 2 * SIDE, paddingTop: 18, paddingBottom: 20 }}>
          {/* The drawing floats over the room kept for it, so it slides to its next place instead of jumping there. */}
          <View>
            <View
              onLayout={(e) => {
                const y = e.nativeEvent.layout.height + GAP;
                stripY.value = still || !stripShown.current ? y : withSpring(y, SPRING);
                stripShown.current = strip.m !== 'none';
              }}>
              <Rise key={at} still={still}>
                {line ? (
                  <View style={{ flexDirection: 'row', justifyContent: 'space-between', gap: 12, marginBottom: 12 }}>
                    <T color={night.sub} numberOfLines={1} style={{ fontSize: 14, lineHeight: 20, flexShrink: 1 }}>{line[0]}</T>
                    {line[1] ? <T color={night.sub} style={{ fontSize: 14, lineHeight: 20 }}>{line[1]}</T> : null}
                  </View>
                ) : null}
                {title}
              </Rise>
            </View>
            <View style={{ height: strip.m === 'none' ? 0 : GAP + stripHeight(strip) }} />
            <Animated.View pointerEvents="none" style={[{ position: 'absolute', top: 0, left: 0, right: 0, opacity: strip.m === 'none' ? 0 : 1 }, slide]}>
              <Strip mode={strip} width={full - 2 * SIDE} levels={levels} labels={labels} marks={marks} still={still} />
            </Animated.View>
          </View>
          {below ? <Rise key={`${at}-below`} still={still} gap={10}>{below}</Rise> : null}
        </View>
      ) : null}
    </Animated.View>
  );
}
