import { useEffect } from 'react';
import { View } from 'react-native';
import Animated, { interpolateColor, useAnimatedStyle, useSharedValue, withDelay, withTiming } from 'react-native-reanimated';
import type { StartCopy } from '../../i18n/start.ts';
import { T } from '../../ui/kit.tsx';
import { c, font } from '../../ui/tokens.ts';

/** An invented message. The words we keep turn black, and the rest fades. */
const WORDS: [string, true?][] = [
  ['Rs.'], ['281', true], ['sent'], ['to'], ['SWIGGY', true], ['on'], ['23 Dec', true], ['UPI'], ['Ref'], ['635712840096', true],
  ['Avl'], ['Bal'], ['Rs.18,240.'], ['Not'], ['you?'], ['Call'], ['1800'], ['000'], ['000'],
];

function Word({ text, keep, i, still }: { text: string; keep?: true; i: number; still: boolean }) {
  const p = useSharedValue(still ? 1 : 0);
  useEffect(() => { if (!still) p.value = withDelay(keep ? 350 + i * 70 : 1000, withTiming(1, { duration: keep ? 420 : 700 })); }, [still, keep, i, p]);
  const back = useAnimatedStyle(() => ({ backgroundColor: interpolateColor(p.value, [0, 1], ['rgba(17,20,19,0)', keep ? 'rgba(17,20,19,1)' : 'rgba(17,20,19,0)']) }));
  const ink = useAnimatedStyle(() => ({ color: interpolateColor(p.value, [0, 1], [c.ink, keep ? '#ffffff' : '#a3aaa6']) }));
  return (
    <Animated.View style={[{ borderRadius: 7, paddingHorizontal: keep ? 6 : 0, paddingVertical: 2 }, back]}>
      <Animated.Text style={[{ fontFamily: keep ? font.s : font.r, fontSize: 16, lineHeight: 22, fontVariant: ['tabular-nums'] }, ink]}>{text}</Animated.Text>
    </Animated.View>
  );
}

export const SampleMessage = ({ t, still }: { t: StartCopy; still: boolean }) => (
  <View style={{ borderRadius: 22, backgroundColor: 'rgba(255,255,255,0.78)', paddingHorizontal: 18, paddingVertical: 16, gap: 8 }}>
    <View style={{ flexDirection: 'row', justifyContent: 'space-between', gap: 12 }}><T color={c.sub} style={{ fontSize: 14 }}>{t.example}</T><T color={c.sub} style={{ fontSize: 14 }}>{t.exampleAt}</T></View>
    <View accessible accessibilityLabel={WORDS.map(([w]) => w).join(' ')} style={{ flexDirection: 'row', flexWrap: 'wrap', columnGap: 5, rowGap: 2 }}>
      {WORDS.map(([text, keep], i) => <Word key={i} text={text} keep={keep} i={i} still={still} />)}
    </View>
  </View>
);
