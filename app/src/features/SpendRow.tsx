import { View } from 'react-native';
import { clock, rupees, shortDate } from '../core/format.ts';
import type { Category, Skip, Spend } from '../core/types.ts';
import { CategoryBadge, SavedBadge, T } from '../ui/kit.tsx';
import { c } from '../ui/tokens.ts';

const SOURCE: Record<Spend['source'], string> = { sms: 'message', statement: 'statement', upi_lite: 'UPI Lite', receipt: 'receipt', voice: 'voice', manual: 'typed', moment: 'you told me' };
const box = { flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 56, borderTopWidth: 1, borderColor: c.line } as const;

export function SpendRow({ s, category, withDate }: { s: Spend; category?: Category; withDate?: boolean }) {
  const d = new Date(s.at);
  return (
    <View style={box}>
      <CategoryBadge icon={category?.icon ?? 'other'} />
      <View style={{ flex: 1 }}>
        <T w="m" numberOfLines={1}>{s.merchant}</T>
        <T size="small" color={c.sub}>{`${withDate ? `${shortDate(d)}, ` : ''}${clock(d)}, from ${SOURCE[s.source]}`}</T>
      </View>
      <T w="m">{rupees(s.amount)}</T>
    </View>
  );
}

export const SkipRow = ({ s, meta }: { s: Skip; meta: string }) => (
  <View style={box}>
    <SavedBadge />
    <View style={{ flex: 1 }}>
      <T w="m" numberOfLines={1}>{s.item}</T>
      <T size="small" color={c.sub}>{meta}</T>
    </View>
    <T w="m" color={c.saved}>+{rupees(s.amount)}</T>
  </View>
);
