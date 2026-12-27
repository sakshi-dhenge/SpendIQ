import { useState, type ReactNode } from 'react';
import { View } from 'react-native';
import { clock, rupees, shortDate } from '../core/format.ts';
import { placeFor } from '../core/merchants.ts';
import type { Category, Skip, Spend } from '../core/types.ts';
import { knowCopy } from '../i18n/know.ts';
import { useCopy } from '../i18n/useCopy.ts';
import { whereCopy } from '../i18n/where.ts';
import { useStore } from '../state/store.ts';
import { Icon } from '../ui/Icon.tsx';
import { Chip, COLUMN, Row, T } from '../ui/kit.tsx';
import { c } from '../ui/tokens.ts';
import { OpenRow, Turn } from './Open.tsx';
import { looseIcon } from './Where.tsx';

const amount = (n: number, colour: string = c.ink, sign = '') => <T w="m" color={colour} style={COLUMN}>{sign + rupees(n)}</T>;

/** `plain` is for a list about one budget, under a date: the picture, the day and where it was read from would say the same thing on every row. */
export function SpendRow({ s, category, withDate, plain, first, lead }: { s: Spend; category?: Category; withDate?: boolean; plain?: boolean; first?: boolean; /** Stands where the picture would, such as the day. */ lead?: ReactNode }) {
  const { lang, copy } = useCopy();
  const share = useStore((x) => x.share);
  const [open, setOpen] = useState(false);
  const know = knowCopy[lang];
  const d = new Date(s.at);
  const title = <T w="m" numberOfLines={1} style={{ letterSpacing: -0.15 }}>{s.source === 'plan' ? s.merchant : placeFor(s)?.name ?? s.merchant}</T>;
  const note = (
    <>
      <T size="small" color={c.sub}>{[s.item, withDate && shortDate(d, lang), s.source !== 'plan' && clock(d, lang), !plain && !s.item && copy.spend.from[s.source]].filter(Boolean).join(', ')}</T>
      {s.refunded ? <T size="small" color={c.saved}>{whereCopy[lang].back(s.refunded.amount)}</T> : null}
      {s.shared ? <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}><T size="small" color={c.sub}>{know.part(s.shared.paid, s.shared.people)}</T><Turn open={open} /></View> : null}
    </>
  );
  const icon = lead ?? (plain ? undefined : category ? category.icon : looseIcon(s));
  if (!s.shared) return <Row first={first} icon={icon} title={title} note={note} right={amount(s.amount)} />;
  return (
    <OpenRow first={first} icon={icon} title={title} note={note} right={amount(s.amount)} hint={know.whoShared} tucked open={open} onPress={() => setOpen(!open)}>
      <View style={{ paddingBottom: 16, gap: 10 }}>
        <T size="small" color={c.sub}>{know.whoShared}</T>
        <View accessibilityRole="radiogroup" style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
          {[1, 2, 3, 4].map((n) => <Chip key={n} role="radio" label={know.people(n)} on={n === s.shared!.people} onPress={() => share(s.id, n)} />)}
        </View>
      </View>
    </OpenRow>
  );
}

export const SkipRow = ({ s, meta, plain, first }: { s: Skip; meta: string; plain?: boolean; first?: boolean }) => (
  <Row first={first} icon={plain ? undefined : <Icon name="check" size={23} color={c.saved} weight={1.9} />} title={<T w="m" numberOfLines={1} style={{ letterSpacing: -0.15 }}>{s.item}</T>} note={meta} right={amount(s.amount, c.saved, '+')} />
);
