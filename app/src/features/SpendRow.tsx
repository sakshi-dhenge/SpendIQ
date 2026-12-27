import { useState } from 'react';
import { View } from 'react-native';
import { clock, rupees, shortDate } from '../core/format.ts';
import { placeFor } from '../core/merchants.ts';
import type { Category, Skip, Spend } from '../core/types.ts';
import { knowCopy } from '../i18n/know.ts';
import { useCopy } from '../i18n/useCopy.ts';
import { whereCopy } from '../i18n/where.ts';
import { useStore } from '../state/store.ts';
import { Icon } from '../ui/Icon.tsx';
import { CategoryBadge, SavedBadge, T, Tap, useReducedMotion } from '../ui/kit.tsx';
import { c } from '../ui/tokens.ts';
import { Fold } from './start/Fold.tsx';
import { looseBadge } from './Where.tsx';
import { Chips } from './start/Rows.tsx';

const box = { flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 56, paddingVertical: 8, borderTopWidth: 1, borderColor: c.line } as const;

/** `plain` leaves the picture out, for a list where every row would have the same one. */
export function SpendRow({ s, category, withDate, plain }: { s: Spend; category?: Category; withDate?: boolean; plain?: boolean }) {
  const { lang, copy } = useCopy();
  const share = useStore((x) => x.share);
  const still = useReducedMotion();
  const [open, setOpen] = useState(false);
  const know = knowCopy[lang];
  const d = new Date(s.at);
  const inside = (
    <>
      {plain ? null : category ? <CategoryBadge icon={category.icon} /> : looseBadge(s)}
      <View style={{ flex: 1 }}>
        <T w="m" numberOfLines={1}>{s.source === 'plan' ? s.merchant : placeFor(s)?.name ?? s.merchant}</T>
        <T size="small" color={c.sub}>{[s.item, withDate && shortDate(d, lang), s.source !== 'plan' && clock(d, lang), !s.item && copy.spend.from[s.source]].filter(Boolean).join(', ')}</T>
        {s.refunded ? <T size="small" color={c.saved}>{whereCopy[lang].back(s.refunded.amount)}</T> : null}
        {s.shared ? <T size="small" color={c.sub}>{know.part(s.shared.paid, s.shared.people)}</T> : null}
      </View>
      <T w="m">{rupees(s.amount)}</T>
    </>
  );
  if (!s.shared) return <View style={box}>{inside}</View>;
  return (
    <View>
      <Tap aria-expanded={open} accessibilityHint={know.whoShared} onPress={() => setOpen(!open)} style={box}>
        {inside}
        <View style={{ marginLeft: -4, transform: [{ rotate: open ? '-90deg' : '90deg' }] }}><Icon name="next" size={16} color={c.sub} /></View>
      </Tap>
      <Fold open={open} still={still}>
        <View style={{ paddingLeft: plain ? 0 : 48, paddingBottom: 14, gap: 8 }}>
          <T size="small" color={c.sub}>{know.whoShared}</T>
          <Chips quiet value={s.shared.people} options={[1, 2, 3, 4].map((n) => [n, know.people(n)])} onPick={(n) => share(s.id, n)} />
        </View>
      </Fold>
    </View>
  );
}

export const SkipRow = ({ s, meta, plain }: { s: Skip; meta: string; plain?: boolean }) => (
  <View style={box}>
    {plain ? null : <SavedBadge />}
    <View style={{ flex: 1 }}>
      <T w="m" numberOfLines={1}>{s.item}</T>
      <T size="small" color={c.sub}>{meta}</T>
    </View>
    <T w="m" color={c.saved}>+{rupees(s.amount)}</T>
  </View>
);
