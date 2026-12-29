import { useEffect, useState } from 'react';
import { View } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withSpring } from 'react-native-reanimated';
import type { Lang } from '../../../core/types.ts';
import { wayCopy } from '../../../i18n/charts.ts';
import { Icon, type IconName } from '../../../ui/Icon.tsx';
import { feedback, T, Tap, useReducedMotion } from '../../../ui/kit.tsx';
import { c, radius } from '../../../ui/tokens.ts';
import { Turn } from '../../../ui/Unfold.tsx';
import type { Form, Way } from '../chart.ts';

const picture: Record<Form, IconName> = { bars: 'bars', line: 'line', parts: 'parts', pie: 'pie', table: 'table', calendar: 'calendar', steps: 'steps', list: 'bills', none: 'other' };

/** In the corner of a picture. One tap shows it the next way. With more than two ways it wears the one on show, and the choice of all of them opens too. */
export const Another = ({ form, open, onPress, lang }: { form: Form; /** Left out when there is only one other way. */ open?: boolean; onPress: () => void; lang: Lang }) => (
  <Tap accessibilityLabel={wayCopy[lang].other} accessibilityState={open === undefined ? undefined : { expanded: open }} onPress={onPress} hitSlop={8} style={{ height: 32, marginVertical: -4, marginRight: -4, borderRadius: radius.full, backgroundColor: c.soft, paddingHorizontal: 12, flexDirection: 'row', alignItems: 'center', gap: 4 }}>
    <Icon name={picture[form]} size={18} color={c.ink} />
    {open === undefined ? null : <Turn open={open} />}
  </Tap>
);

const HIGH = 64;
const INSET = 4;
/** Every way the same money can be drawn, in one line. The thumb slides to the one that is chosen, as it does for a budget. */
export function Ways({ ways, at, onPick, lang }: { ways: Way[]; at: number; onPick: (i: number) => void; lang: Lang }) {
  const still = useReducedMotion();
  const [width, setWidth] = useState(0);
  const each = width / ways.length;
  const x = useSharedValue(at);
  useEffect(() => { x.value = still ? at : withSpring(at, { damping: 24, stiffness: 290, mass: 0.8 }); }, [at, still, x]);
  const thumb = useAnimatedStyle(() => ({ transform: [{ translateX: x.value * each }] }), [each]);
  return (
    <View style={{ borderRadius: radius.inner + INSET, backgroundColor: c.soft, padding: INSET }}>
      <View accessibilityRole="radiogroup" accessibilityLabel={wayCopy[lang].other} onLayout={(e) => setWidth(e.nativeEvent.layout.width)} style={{ flexDirection: 'row', height: HIGH }}>
        {width && at >= 0 ? <Animated.View style={[{ position: 'absolute', left: 0, top: 0, width: each, height: HIGH, borderRadius: radius.inner, backgroundColor: c.page }, thumb]} /> : null}
        {ways.map((w, i) => (
          <Tap key={w.key} accessibilityRole="radio" accessibilityState={{ selected: i === at, checked: i === at }} onPress={() => { if (i === at) return; feedback('tick'); onPick(i); }} style={{ flex: 1, alignItems: 'center', justifyContent: 'center', gap: 4, paddingHorizontal: 2 }}>
            <Icon name={picture[w.form]} size={20} color={i === at ? c.ink : c.sub} />
            <T size="tiny" w={i === at ? 's' : 'm'} color={i === at ? c.ink : c.sub} numberOfLines={2} style={{ textAlign: 'center' }}>{w.name || (w.form === 'none' ? '' : wayCopy[lang].name[w.form])}</T>
          </Tap>
        ))}
      </View>
    </View>
  );
}
