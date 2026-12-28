import { router } from 'expo-router';
import { ScrollView } from 'react-native';
import Animated from 'react-native-reanimated';
import { categoryState } from '../core/money.ts';
import type { Category, Spend } from '../core/types.ts';
import { homeCopy } from '../i18n/home.ts';
import { useCopy } from '../i18n/useCopy.ts';
import { categoryWords } from '../i18n/words.ts';
import { Amount, CategoryBadge, feedback, Panel, T, Tap } from '../ui/kit.tsx';
import { c } from '../ui/tokens.ts';

/** On each side of the line, so the first and the last picture stand as far from the edge as what the cards below hold. */
const SIDE = 4;

/** The budgets on one card: picture, name, and how much is left or over, in words. A fifth one waits just past the edge. `unsure` while the start of the month is missing, so none is called low. */
export function Budgets({ categories, spends, now, width, unsure, held, onPeek }: { categories: Category[]; spends: Spend[]; now: Date; width: number; unsure: boolean; held?: string; /** While they hold one, the top of the page shows it. */ onPeek: (id?: string) => void }) {
  const { lang, copy } = useCopy();
  const say = homeCopy[lang];
  const room = width - SIDE * 2;
  const each = categories.length > 4 ? room / 4.35 : room / Math.max(1, categories.length);
  const states = categories.map((k) => categoryState(k, spends, now));
  const long = states.some((b) => Math.abs(b.left) >= 100_000);
  return (
    <Panel style={{ paddingHorizontal: 0, paddingVertical: 0, overflow: 'hidden' }}>
      <ScrollView horizontal scrollEnabled={categories.length > 4} showsHorizontalScrollIndicator={false} accessibilityLabel={say.budgets} contentContainerStyle={{ paddingHorizontal: SIDE }}>
        {categories.map((k, i) => {
          const b = states[i];
          const w = categoryWords(lang, k);
          const colour = b.left < 0 || (b.tone !== 'ok' && !unsure) ? c.low : c.ink;
          return (
            <Animated.View key={k.id} style={{ width: each, opacity: held && held !== k.id ? 0.32 : 1, transitionProperty: 'opacity', transitionDuration: 180 }}>
              <Tap accessibilityLabel={`${w.name}, ${b.left < 0 ? say.budgetOver(-b.left) : say.budgetLeft(b.left)}`} onPress={() => router.push({ pathname: '/category/[id]', params: { id: k.id } })} delayLongPress={200} onLongPress={() => { feedback('tick'); onPeek(k.id); }} onPressOut={() => onPeek(undefined)} style={{ alignItems: 'center', paddingVertical: 16 }}>
                <CategoryBadge icon={k.icon} size={48} />
                <T size="small" numberOfLines={1} color={c.sub} style={{ marginTop: 8, maxWidth: each - 4 }}>{w.name}</T>
                <Amount value={Math.abs(b.left)} size={long ? 'small' : 'body'} w="s" numberOfLines={1} color={colour} />
                <T size="tiny" color={colour === c.low ? c.low : c.sub}>{b.left < 0 ? copy.over : copy.left}</T>
              </Tap>
            </Animated.View>
          );
        })}
      </ScrollView>
    </Panel>
  );
}
