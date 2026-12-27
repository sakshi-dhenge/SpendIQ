import { router } from 'expo-router';
import { ScrollView, View } from 'react-native';
import { rupees } from '../core/format.ts';
import { categoryState } from '../core/money.ts';
import type { Category, Spend } from '../core/types.ts';
import { homeCopy } from '../i18n/home.ts';
import { useCopy } from '../i18n/useCopy.ts';
import { categoryWords } from '../i18n/words.ts';
import { Icon } from '../ui/Icon.tsx';
import { Amount, feedback, T, Tap } from '../ui/kit.tsx';
import { Level } from '../ui/Level.tsx';
import { c } from '../ui/tokens.ts';

/** The budgets in one open row: picture, what is left, name. A fifth one waits just past the edge. */
export function Budgets({ categories, spends, now, width, onPeek }: { categories: Category[]; spends: Spend[]; now: Date; width: number; /** While they hold one, the top of the page shows it. */ onPeek: (id?: string) => void }) {
  const { lang } = useCopy();
  const say = homeCopy[lang];
  const room = width - 24;
  const each = categories.length > 4 ? room / 4.35 : room / Math.max(1, categories.length);
  const states = categories.map((k) => categoryState(k, spends, now));
  const long = states.some((b) => Math.abs(b.left) >= 100_000);
  return (
    <ScrollView horizontal scrollEnabled={categories.length > 4} showsHorizontalScrollIndicator={false} accessibilityLabel={say.budgets} contentContainerStyle={{ paddingHorizontal: 12 }} style={{ flexGrow: 0 }}>
      {categories.map((k, i) => {
        const b = states[i];
        const w = categoryWords(lang, k);
        const low = b.tone !== 'ok';
        return (
          <Tap key={k.id} accessibilityLabel={`${w.name}, ${b.left < 0 ? say.budgetOver(-b.left) : say.budgetLeft(b.left)}`} onPress={() => router.push({ pathname: '/category/[id]', params: { id: k.id } })} delayLongPress={220} onLongPress={() => { feedback('tick'); onPeek(k.id); }} onPressOut={() => onPeek(undefined)} style={{ width: each, minHeight: 96, alignItems: 'center', paddingVertical: 4 }}>
            <Icon name={k.icon} size={25} color={low ? c.low : c.ink} />
            <View style={{ flexDirection: 'row', marginTop: 11 }}>
              {b.left < 0 ? <T w="s" color={c.low} style={{ fontSize: 18, lineHeight: 22 }}>−</T> : null}
              <Amount value={Math.abs(b.left)} w="s" numberOfLines={1} color={low ? c.low : c.ink} style={{ fontSize: long ? 15 : 18, lineHeight: 22, letterSpacing: -0.35 }} />
            </View>
            <T numberOfLines={1} color={c.sub} style={{ fontSize: 13.5, lineHeight: 18, marginTop: 1, maxWidth: each - 4 }}>{w.name}</T>
            <View style={{ marginTop: 9 }}><Level fraction={b.left < 0 ? 1 : b.fraction} width={34} height={3} color={low ? '#b8690f' : '#3a3d46'} delay={260 + i * 60} /></View>
          </Tap>
        );
      })}
    </ScrollView>
  );
}
