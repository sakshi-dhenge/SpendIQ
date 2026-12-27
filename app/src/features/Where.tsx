import { useState } from 'react';
import { View } from 'react-native';
import { rupees } from '../core/format.ts';
import type { Kind } from '../core/merchants.ts';
import type { Where } from '../core/where.ts';
import { whereCopy } from '../i18n/where.ts';
import { useCopy } from '../i18n/useCopy.ts';
import { Icon, type IconName } from '../ui/Icon.tsx';
import { Badge, Bar, T, Tap, useReducedMotion } from '../ui/kit.tsx';
import { c, categoryColour } from '../ui/tokens.ts';
import type { CategoryIcon } from '../core/types.ts';
import { Fold } from './start/Fold.tsx';

const LOOK: Record<Kind, [IconName, CategoryIcon]> = {
  food_app: ['food', 'food'], eating_out: ['food', 'food'], quick: ['groceries', 'groceries'], grocery: ['groceries', 'groceries'],
  online: ['shopping', 'shopping'], store: ['store', 'shopping'], cab: ['car', 'travel'], travel: ['travel', 'travel'], fuel: ['fuel', 'travel'],
  health: ['heart', 'other'], fun: ['ticket', 'other'], subscription: ['repeat', 'bills'], bills: ['bills', 'bills'], finance: ['bank', 'bills'],
  person: ['user', 'other'], cash: ['cash', 'other'], local: ['pin', 'other'],
};

/** One kind of place. `most` is what the longest bar stands for, so that all of them can be compared. */
export function KindRow({ row, most, first, opened }: { row: Where[number]; most: number; first?: boolean; opened?: boolean }) {
  const { lang } = useCopy();
  const say = whereCopy[lang];
  const still = useReducedMotion();
  const [open, setOpen] = useState(!!opened);
  const [icon, colour] = LOOK[row.kind];
  const names = row.places.slice(0, 2).map((p) => p.name).join(', ');
  const rest = row.places.length - 2;
  return (
    <View style={{ borderTopWidth: first ? 0 : 1, borderColor: c.line }}>
      <Tap aria-expanded={open} accessibilityLabel={`${say.kinds[row.kind]}, ${rupees(row.total)}, ${say.times(row.kind, row.count)}`} onPress={() => setOpen(!open)} style={{ flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 14 }}>
        <Badge icon={icon} bg={categoryColour[colour].bg} fg={categoryColour[colour].fg} />
        <View style={{ flex: 1, gap: 2 }}>
          <View style={{ flexDirection: 'row', gap: 12 }}><T w="m" style={{ flex: 1 }} numberOfLines={1}>{say.kinds[row.kind]}</T><T w="s">{rupees(row.total)}</T></View>
          <T size="small" color={c.sub} numberOfLines={1}>{open ? say.times(row.kind, row.count) : `${names}${rest > 0 ? ` +${rest}` : ''}`}</T>
          <View style={{ marginTop: 5 }}><Bar fraction={row.total / most} color={c.spend} height={5} /></View>
        </View>
        <View style={{ transform: [{ rotate: open ? '-90deg' : '90deg' }] }}><Icon name="next" size={16} color={c.sub} /></View>
      </Tap>
      <Fold open={open} still={still}>
        <View style={{ paddingLeft: 48, paddingRight: 28, paddingBottom: 14, gap: 12 }}>
          {row.places.map((p) => (
            <View key={p.name} style={{ flexDirection: 'row', gap: 12 }}>
              <View style={{ flex: 1 }}>
                <T w="m" numberOfLines={1}>{p.name}</T>
                <T size="small" color={c.sub}>{p.count > 1 ? say.each(say.times(row.kind, p.count), Math.round(p.total / p.count)) : say.times(row.kind, 1)}</T>
              </View>
              <T w="m">{rupees(p.total)}</T>
            </View>
          ))}
        </View>
      </Fold>
    </View>
  );
}

/** The three largest, for a page that is about something else. */
export function WhereTop({ rows }: { rows: Where }) {
  const { lang } = useCopy();
  const say = whereCopy[lang];
  return (
    <View style={{ gap: 12 }}>
      {rows.slice(0, 3).map((r) => (
        <View key={r.kind} style={{ gap: 5 }}>
          <View style={{ flexDirection: 'row', gap: 12 }}>
            <T style={{ flex: 1 }} numberOfLines={1}>{say.kinds[r.kind]}<T color={c.sub}>{`  ${r.places[0].name}`}</T></T>
            <T w="m">{rupees(r.total)}</T>
          </View>
          <Bar fraction={r.total / rows[0].total} color={c.spend} height={5} />
        </View>
      ))}
    </View>
  );
}
