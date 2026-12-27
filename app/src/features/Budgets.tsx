import { router } from 'expo-router';
import { useEffect } from 'react';
import { ScrollView, View } from 'react-native';
import Animated, { Easing, useAnimatedStyle, useSharedValue, withDelay, withTiming } from 'react-native-reanimated';
import { rupees } from '../core/format.ts';
import { categoryState } from '../core/money.ts';
import type { Category, Spend } from '../core/types.ts';
import { homeCopy } from '../i18n/home.ts';
import { useCopy } from '../i18n/useCopy.ts';
import { categoryWords } from '../i18n/words.ts';
import { Icon } from '../ui/Icon.tsx';
import { Amount, T, Tap, useReducedMotion } from '../ui/kit.tsx';
import { c } from '../ui/tokens.ts';

const LEVEL = 34;

/** What is left in one budget, as a level that drops when money is spent. */
function Level({ fraction, low, delay }: { fraction: number; low: boolean; delay: number }) {
  const still = useReducedMotion();
  const at = useSharedValue(still ? fraction : 0);
  useEffect(() => { at.value = still ? fraction : withDelay(delay, withTiming(fraction, { duration: 700, easing: Easing.out(Easing.cubic) })); }, [fraction, still, delay, at]);
  const style = useAnimatedStyle(() => ({ transform: [{ translateX: LEVEL * (at.value - 1) }] }));
  return (
    <View style={{ width: LEVEL, height: 3, borderRadius: 2, backgroundColor: c.track, overflow: 'hidden', marginTop: 9 }}>
      <Animated.View style={[{ width: LEVEL, height: 3, borderRadius: 2, backgroundColor: low ? '#b8690f' : '#3a3d46' }, style]} />
    </View>
  );
}

/** The budgets in one open row: picture, what is left, name. A fifth one waits just past the edge. */
export function Budgets({ categories, spends, now, width }: { categories: Category[]; spends: Spend[]; now: Date; width: number }) {
  const { lang } = useCopy();
  const say = homeCopy[lang];
  const room = width - 24;
  const each = categories.length > 4 ? room / 4.35 : room / Math.max(1, categories.length);
  return (
    <ScrollView horizontal scrollEnabled={categories.length > 4} showsHorizontalScrollIndicator={false} accessibilityLabel={say.budgets} contentContainerStyle={{ paddingHorizontal: 12 }} style={{ flexGrow: 0 }}>
      {categories.map((k, i) => {
        const b = categoryState(k, spends, now);
        const w = categoryWords(lang, k);
        const low = b.tone !== 'ok';
        const long = Math.abs(b.left) >= 100_000;
        return (
          <Tap key={k.id} accessibilityLabel={`${w.name}, ${b.left < 0 ? say.budgetOver(-b.left) : say.budgetLeft(b.left)}`} onPress={() => router.push({ pathname: '/category/[id]', params: { id: k.id } })} style={{ width: each, minHeight: 96, alignItems: 'center', paddingVertical: 4 }}>
            <Icon name={k.icon} size={25} color={low ? c.low : c.ink} />
            <View style={{ flexDirection: 'row', marginTop: 11 }}>
              {b.left < 0 ? <T w="s" color={c.low} style={{ fontSize: 18, lineHeight: 22 }}>−</T> : null}
              <Amount value={Math.abs(b.left)} w="s" numberOfLines={1} color={low ? c.low : c.ink} style={{ fontSize: long ? 15 : 18, lineHeight: 22, letterSpacing: -0.35 }} />
            </View>
            <T numberOfLines={1} color={c.sub} style={{ fontSize: 13.5, lineHeight: 18, marginTop: 1, maxWidth: each - 4 }}>{w.name}</T>
            <Level fraction={b.fraction} low={low} delay={260 + i * 60} />
          </Tap>
        );
      })}
    </ScrollView>
  );
}
