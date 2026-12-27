import { router } from 'expo-router';
import type { ReactNode } from 'react';
import { clock, rupees, shortDate } from '../core/format.ts';
import { placeFor } from '../core/merchants.ts';
import type { Category, Skip, Spend } from '../core/types.ts';
import { itemWords } from '../i18n/items.ts';
import { knowCopy } from '../i18n/know.ts';
import { useCopy } from '../i18n/useCopy.ts';
import { whereCopy } from '../i18n/where.ts';
import { CategoryBadge, COLUMN, Row, SavedBadge, T } from '../ui/kit.tsx';
import { c } from '../ui/tokens.ts';
import { looseBadge } from './Where.tsx';

const TILE = 40;
const amount = (n: number, colour: string = c.ink) => <T w="s" color={colour} style={COLUMN}>{rupees(n)}</T>;
const name = (x: string) => <T w="s" numberOfLines={1} style={{ letterSpacing: -0.15 }}>{x}</T>;

/** One payment. A tap opens it, to move it to another budget or split it. `plain` is for a list about one budget, under a date: the picture and the day would say the same thing on every row. */
export function SpendRow({ s, category, withDate, plain, first, lead }: { s: Spend; category?: Category; withDate?: boolean; plain?: boolean; first?: boolean; /** Stands where the picture would, such as the day. */ lead?: ReactNode }) {
  const { lang, copy } = useCopy();
  const d = new Date(s.at);
  const plan = s.source === 'plan';
  const note = (
    <>
      <T size="small" color={c.sub}>{[s.item && itemWords(lang, s.item), withDate && shortDate(d, lang), plan ? copy.spend.from.plan : clock(d, lang)].filter(Boolean).join(', ')}</T>
      {s.refunded ? <T size="small" color={c.saved}>{whereCopy[lang].back(s.refunded.amount)}</T> : null}
      {s.shared && s.shared.people > 1 ? <T size="small" color={c.sub}>{knowCopy[lang].part(s.shared.paid, s.shared.people)}</T> : null}
    </>
  );
  const icon = lead ?? (plain ? undefined : category ? <CategoryBadge icon={category.icon} size={TILE} /> : looseBadge(s, TILE));
  return <Row first={first} icon={icon} title={name(plan ? s.merchant : placeFor(s)?.name ?? s.merchant)} note={note} right={amount(s.amount)} onPress={() => router.push({ pathname: '/payment', params: { id: s.id } })} />;
}

export function SkipRow({ s, meta, first }: { s: Skip; meta: string; first?: boolean }) {
  const { lang } = useCopy();
  return <Row first={first} icon={<SavedBadge size={TILE} />} title={name(itemWords(lang, s.item))} note={meta} right={amount(s.amount, c.saved)} />;
}
