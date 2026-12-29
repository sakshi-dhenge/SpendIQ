import { useEffect } from 'react';
import { View } from 'react-native';
import Animated, { interpolateColor, useAnimatedStyle, useSharedValue, withDelay, withTiming } from 'react-native-reanimated';
import type { StartCopy } from '../../i18n/start.ts';
import { Card, COLUMN, T, typed } from '../../ui/kit.tsx';
import { c, radius } from '../../ui/tokens.ts';

/** An invented message. The words we keep turn black, and the rest fades. */
const WORDS: [string, true?][] = [
  ['Rs.'], ['281', true], ['sent'], ['to'], ['SWIGGY', true], ['on'], ['23 Dec', true], ['UPI'], ['Ref'], ['635712840096', true],
  ['Avl'], ['Bal'], ['Rs.18,240.'], ['Not'], ['you?'], ['Call'], ['1800'], ['000'], ['000'],
];

function Word({ text, keep, i, still }: { text: string; keep?: true; i: number; still: boolean }) {
  const p = useSharedValue(still ? 1 : 0);
  useEffect(() => { if (!still) p.value = withDelay(keep ? 350 + i * 70 : 1000, withTiming(1, { duration: keep ? 420 : 700 })); }, [still, keep, i, p]);
  const { ink: dark, page, faint } = c;
  const back = useAnimatedStyle(() => ({ backgroundColor: interpolateColor(p.value, [0, 1], ['transparent', keep ? dark : 'transparent']) }));
  const ink = useAnimatedStyle(() => ({ color: interpolateColor(p.value, [0, 1], [dark, keep ? page : faint]) }));
  return (
    <Animated.View style={[{ borderRadius: radius.mark, paddingHorizontal: keep ? 4 : 0, paddingVertical: 2 }, back]}>
      <Animated.Text style={[typed('en-IN', 'body', keep ? 's' : 'r'), COLUMN, ink]}>{text}</Animated.Text>
    </Animated.View>
  );
}

export const SampleMessage = ({ t, still }: { t: StartCopy; still: boolean }) => (
  <Card style={{ gap: 8 }}>
    <View style={{ flexDirection: 'row', justifyContent: 'space-between', gap: 12 }}><T size="small" color={c.sub}>{t.example}</T><T size="small" color={c.sub}>{t.exampleAt}</T></View>
    <View accessible accessibilityLabel={WORDS.map(([w]) => w).join(' ')} style={{ flexDirection: 'row', flexWrap: 'wrap', columnGap: 4, rowGap: 2 }}>
      {WORDS.map(([text, keep], i) => <Word key={i} text={text} keep={keep} i={i} still={still} />)}
    </View>
  </Card>
);
