import { router } from 'expo-router';
import { ScrollView, View } from 'react-native';
import { categoryState } from '../core/money.ts';
import type { Category, Spend } from '../core/types.ts';
import { homeCopy } from '../i18n/home.ts';
import { useCopy } from '../i18n/useCopy.ts';
import { categoryWords } from '../i18n/words.ts';
import { Amount, CategoryBadge, feedback, T, Tap } from '../ui/kit.tsx';
import { c } from '../ui/tokens.ts';

/** The budgets in one open row: picture, what is left, name. A fifth one waits just past the edge. `unsure` while the start of the month is missing, so none is called low. */
export function Budgets({ categories, spends, now, width, unsure, onPeek }: { categories: Category[]; spends: Spend[]; now: Date; width: number; unsure: boolean; /** While they hold one, the top of the page shows it. */ onPeek: (id?: string) => void }) {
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
        const low = b.left < 0 || (b.tone !== 'ok' && !unsure);
        return (
          <Tap key={k.id} accessibilityLabel={`${w.name}, ${b.left < 0 ? say.budgetOver(-b.left) : say.budgetLeft(b.left)}`} onPress={() => router.push({ pathname: '/category/[id]', params: { id: k.id } })} delayLongPress={220} onLongPress={() => { feedback('tick'); onPeek(k.id); }} onPressOut={() => onPeek(undefined)} style={{ width: each, minHeight: 96, alignItems: 'center', paddingVertical: 4 }}>
            <CategoryBadge icon={k.icon} size={44} />
            <View style={{ flexDirection: 'row', marginTop: 9 }}>
              {b.left < 0 ? <T w="s" color={c.low} style={{ fontSize: 18, lineHeight: 22 }}>−</T> : null}
              <Amount value={Math.abs(b.left)} w="s" numberOfLines={1} color={low ? c.low : c.ink} style={{ fontSize: long ? 15 : 18, lineHeight: 22, letterSpacing: -0.35 }} />
            </View>
            <T numberOfLines={1} color={c.sub} style={{ fontSize: 13.5, lineHeight: 18, marginTop: 1, maxWidth: each - 4 }}>{w.name}</T>
          </Tap>
        );
      })}
    </ScrollView>
  );
}
