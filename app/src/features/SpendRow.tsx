import { router } from 'expo-router';
import type { ReactNode } from 'react';
import { useWindowDimensions, View } from 'react-native';
import { keptOf } from '../core/accounts.ts';
import { rupees } from '../core/format.ts';
import { sumOf } from '../core/skips.ts';
import type { Category, Skip, Spend } from '../core/types.ts';
import { rowFacts, titleOf, type RowFact } from '../i18n/details.ts';
import { itemWords } from '../i18n/items.ts';
import { skipAmount, skipsCopy } from '../i18n/skips.ts';
import { useCopy } from '../i18n/useCopy.ts';
import { CategoryBadge, COLUMN, SavedBadge, T } from '../ui/kit.tsx';
import { Row } from '../ui/Row.tsx';
import { c } from '../ui/tokens.ts';
import { looseBadge } from './Where.tsx';

const amount = (n: number, colour: string = c.ink) => <T w="s" color={colour} style={COLUMN}>{rupees(n)}</T>;
const name = (x: string) => <T w="m" numberOfLines={1}>{x}</T>;

/** The height of one line of small words, when the phone's own text size is the usual one, and the most `T` lets it grow. */
const LINE = 20;
const MOST = 1.2;
/** One line of facts. A fact is there whole or not at all: what doesn't fit goes to a second line, which isn't shown. */
function Facts({ facts }: { facts: RowFact[] }) {
  const { fontScale } = useWindowDimensions();
  const height = Math.ceil(LINE * Math.min(MOST, Math.max(1, fontScale)));
  return (
    // The signs above Devanagari letters stand a little over their line.
    <View style={{ flexDirection: 'row', flexWrap: 'wrap', alignItems: 'baseline', rowGap: 8, height: height + 2, marginTop: -2, paddingTop: 2, overflow: 'hidden' }}>
      {facts.map((x, i) => <T key={i} size="small" color={x.back ? c.saved : c.sub} numberOfLines={1} style={{ maxWidth: '100%' }}>{(i ? ', ' : '') + x.text}</T>)}
    </View>
  );
}

/**
 * One payment: what it is called, one small line, and its amount. A tap opens it, to see all that is known, move it or split it.
 * `plain` is for a list about one budget, under a date: the picture and the day would say the same thing on every row.
 */
export function SpendRow({ s, category, withDate, plain, whole, inAccount, first, lead }: { s: Spend; category?: Category; withDate?: boolean; plain?: boolean; /** All that was paid, as the bank counts it, and not only their part. */ whole?: boolean; /** The page is about the account it left. */ inAccount?: boolean; first?: boolean; /** Stands where the picture would, such as the day. */ lead?: ReactNode }) {
  const { lang } = useCopy();
  const icon = lead ?? (plain ? undefined : category ? <CategoryBadge icon={category.icon} /> : looseBadge(s));
  const facts = rowFacts(s, lang, { category, withDate, whole, inAccount });
  return <Row first={first} icon={icon} title={name(titleOf(s, lang, category))} note={facts.length ? <Facts facts={facts} /> : undefined} right={amount(whole ? keptOf(s) : s.amount)} onPress={() => router.push({ pathname: '/payment', params: { id: s.id } })} />;
}

/** A purchase that didn't happen. A tap opens it, to change its amount or take it out. */
export function SkipRow({ s, meta, first }: { s: Skip; meta: string; first?: boolean }) {
  const { lang } = useCopy();
  const says = s.amount ? skipAmount(lang, sumOf([s])) : undefined;
  return <Row first={first} icon={<SavedBadge />} title={name(itemWords(lang, s.item))} note={meta} right={says ? <T w="s" color={c.saved} style={COLUMN}>{says}</T> : <T size="small" color={c.sub}>{skipsCopy[lang].noAmount}</T>} onPress={() => router.push({ pathname: '/skip', params: { id: s.id } })} />;
}
