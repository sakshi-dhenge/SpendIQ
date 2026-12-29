import { router } from 'expo-router';
import { ScrollView, View } from 'react-native';
import { monthName } from '../core/format.ts';
import { categoryState } from '../core/money.ts';
import type { Category, Spend } from '../core/types.ts';
import { accountCopy } from '../i18n/accounts.ts';
import { homeCopy } from '../i18n/home.ts';
import { useCopy } from '../i18n/useCopy.ts';
import { categoryWords } from '../i18n/words.ts';
import { Amount, CategoryBadge, COLUMN, Panel, T, Tap } from '../ui/kit.tsx';
import { Level } from '../ui/Level.tsx';
import { c, partColour, tall } from '../ui/tokens.ts';

/** On each side of the line, so the first and the last picture stand as far from the edge as what the cards below hold. */
const SIDE = 4;

/** The budgets on one card: what all of them have left, then each with its picture, its name, and a slim bar as long as what is left in it, or full and red when nothing is. `unsure` while the start of the month is missing, so none is called low. */
export function Budgets({ categories, spends, now, unsure, left, note }: { categories: Category[]; spends: Spend[]; now: Date; unsure: boolean; /** What all of them have left together. */ left: number; note?: string }) {
  const { lang, copy } = useCopy();
  const say = homeCopy[lang];
  const top = accountCopy[lang];
  return (
    <Panel style={{ paddingTop: 12, paddingBottom: 8 }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12, paddingBottom: 8 }}>
        <T size="big" w="s" style={{ flexShrink: 1 }}>{left < 0 ? top.over : unsure ? top.first(monthName(now, lang)) : top.spend}</T>
        <Amount value={Math.abs(left)} size="title" w="s" color={left < 0 ? c.over : c.ink} />
      </View>
      {note ? <T size="small" color={c.sub} style={{ paddingBottom: 8 }}>{note}</T> : null}
      {categories.map((k) => {
        const b = categoryState(k, spends, now);
        const low = b.tone !== 'ok' && !unsure;
        const colour = b.left < 0 ? c.over : low ? c.low : undefined;
        const { name } = categoryWords(lang, k);
        return (
          <Tap key={k.id} accessibilityLabel={`${name}, ${b.left < 0 ? say.budgetOver(-b.left) : say.budgetLeft(b.left)}`} onPress={() => router.push({ pathname: '/category/[id]', params: { id: k.id } })} style={{ flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: tall.row + 4, paddingVertical: 8 }}>
            <CategoryBadge icon={k.icon} />
            <View style={{ flex: 1, gap: 8 }}>
              <T w="m" numberOfLines={1}>{name}</T>
              <Level fraction={b.left < 0 ? 1 : k.limit ? b.left / k.limit : 0} color={b.left < 0 ? c.over : low ? c.fast : partColour[k.icon]} />
            </View>
            <View style={{ minWidth: 72, alignItems: 'flex-end' }}>
              <Amount value={Math.abs(b.left)} w="s" color={colour} style={COLUMN} />
              {b.left < 0 ? <T size="tiny" color={c.over}>{copy.over}</T> : null}
            </View>
          </Tap>
        );
      })}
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
