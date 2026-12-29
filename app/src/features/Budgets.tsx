import { router } from 'expo-router';
import type { ReactNode } from 'react';
import { ScrollView, View } from 'react-native';
import { monthName } from '../core/format.ts';
import { categoryState } from '../core/money.ts';
import type { Category, Spend } from '../core/types.ts';
import { accountCopy } from '../i18n/accounts.ts';
import { homeCopy } from '../i18n/home.ts';
import { useCopy } from '../i18n/useCopy.ts';
import { categoryWords } from '../i18n/words.ts';
import { Amount, CategoryBadge, Hair, Panel, T, Tap } from '../ui/kit.tsx';
import { c, PAD } from '../ui/tokens.ts';

/** On each side of the line, so the first and the last picture stand as far from the edge as what the cards below hold. */
const SIDE = 4;

/** The budgets on one card: picture, name, and how much is left or over, in words. A fifth one waits just past the edge. `unsure` while the start of the month is missing, so none is called low. */
export function Budgets({ categories, spends, now, width, unsure, left, note, below }: { categories: Category[]; spends: Spend[]; now: Date; width: number; unsure: boolean; /** What all of them have left together. */ left: number; note?: string; /** A row under them on the same card. */ below?: ReactNode }) {
  const { lang, copy } = useCopy();
  const say = homeCopy[lang];
  const states = categories.map((k) => categoryState(k, spends, now));
  // The heading says "left" for all of them, until one of them isn't.
  const mixed = left >= 0 && states.some((b) => b.left < 0);
  const top = accountCopy[lang];
  // One that is over says so under its own amount.
  const low = unsure ? [] : categories.filter((_, i) => states[i].tone === 'low').map((k) => categoryWords(lang, k));
  return (
    <Panel style={{ paddingHorizontal: 0, paddingVertical: 0, overflow: 'hidden' }}>
      <View style={{ paddingHorizontal: PAD }}>
        <View style={{ paddingTop: PAD }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12 }}>
            <T w="m">{left < 0 ? top.over : unsure ? top.first(monthName(now, lang)) : top.spend}</T>
            <Amount value={Math.abs(left)} size="big" w="s" color={left < 0 ? c.over : c.ink} />
          </View>
          {note ? <T size="small" color={c.sub}>{note}</T> : low.length ? <T size="small" color={c.low}>{say.low(low)}</T> : null}
        </View>
      </View>
      <BudgetTiles
        categories={categories} width={width} amounts={states.map((b) => Math.abs(b.left))} onPick={(k) => router.push({ pathname: '/category/[id]', params: { id: k.id } })}
        colour={(i) => (states[i].left < 0 ? c.over : states[i].tone !== 'ok' && !unsure ? c.low : c.ink)} under={mixed || left < 0 ? (i) => (states[i].left < 0 ? copy.over : copy.left) : undefined}
        says={(i) => (states[i].left < 0 ? say.budgetOver(-states[i].left) : say.budgetLeft(states[i].left))} />
      {below ? <View style={{ paddingHorizontal: PAD }}><Hair />{below}</View> : null}
    </Panel>
  );
}

/** The budgets beside each other: picture, name and one amount. A tap opens one. */
export function BudgetTiles({ categories, width, amounts, onPick, colour: colourOf, under, says }: {
  categories: Category[]; width: number; amounts: number[]; onPick: (k: Category) => void;
  colour?: (i: number) => string; /** One word below the amount. */ under?: (i: number) => string; /** For a screen reader. */ says: (i: number) => string;
}) {
  const { lang } = useCopy();
  const room = width - SIDE * 2;
  const each = categories.length > 4 ? room / 4.35 : room / Math.max(1, categories.length);
  const long = amounts.some((n) => n >= 100_000);
  return (
    <ScrollView horizontal scrollEnabled={categories.length > 4} showsHorizontalScrollIndicator={false} contentContainerStyle={{ paddingHorizontal: SIDE }}>
      {categories.map((k, i) => {
        const w = categoryWords(lang, k);
        const colour = colourOf?.(i) ?? c.ink;
        return (
          <View key={k.id} style={{ width: each }}>
            <Tap accessibilityLabel={`${w.name}, ${says(i)}`} onPress={() => onPick(k)} style={{ alignItems: 'center', paddingVertical: 16 }}>
              <CategoryBadge icon={k.icon} size={48} />
              <T size="small" numberOfLines={1} color={c.sub} style={{ marginTop: 8, maxWidth: each - 4 }}>{w.name}</T>
              <Amount value={amounts[i]} size={long ? 'small' : 'body'} w="s" numberOfLines={1} color={colour} />
              {under ? <T size="tiny" color={colour === c.ink ? c.sub : colour}>{under(i)}</T> : null}
            </Tap>
          </View>
        );
      })}
    </ScrollView>
  );
}
