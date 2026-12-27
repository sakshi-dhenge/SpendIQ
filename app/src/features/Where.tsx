import { router } from 'expo-router';
import { useState } from 'react';
import { View } from 'react-native';
import { rupees } from '../core/format.ts';
import { NO_BUDGET, type Apart, type Finance } from '../core/merchants.ts';
import type { Category, CategoryIcon, Spend } from '../core/types.ts';
import { looseOf, type Loose, type Split, type SplitPlace } from '../core/where.ts';
import { categoryWords } from '../i18n/words.ts';
import { whereCopy } from '../i18n/where.ts';
import { useCopy } from '../i18n/useCopy.ts';
import { Icon, type IconName } from '../ui/Icon.tsx';
import { Badge, T, Tap, useReducedMotion } from '../ui/kit.tsx';
import { c, categoryColour, partColour } from '../ui/tokens.ts';
import { Fold } from './start/Fold.tsx';

const LOOK: Record<Loose, [IconName, CategoryIcon]> = {
  health: ['heart', 'other'], fun: ['ticket', 'other'], bills: ['bills', 'bills'], people: ['user', 'other'], cash: ['cash', 'other'], local: ['store', 'other'], unsorted: ['search', 'other'],
};
/** The picture for a payment no budget covers. */
export const looseBadge = (s: Spend) => { const [icon, look] = LOOK[looseOf(s) ?? 'unsorted']; return <Badge icon={icon} bg={categoryColour[look].bg} fg={categoryColour[look].fg} />; };
const colourOf = (id: string) => partColour[id] ?? partColour.local;

function useNames(categories: Category[]) {
  const { lang } = useCopy();
  const say = whereCopy[lang];
  return (id: string) => { const k = categories.find((x) => x.id === id); return k ? categoryWords(lang, k).name : say.loose[id as Loose] ?? categoryWords(lang, { id, name: id.charAt(0).toUpperCase() + id.slice(1) }).name; };
}

/** The whole month as one line. Parts too thin to see still get a sliver, so nothing disappears. */
export function SplitBar({ rows, height = 14 }: { rows: Split; height?: number }) {
  const all = rows.reduce((n, r) => n + r.total, 0);
  return (
    <View accessible={false} importantForAccessibility="no-hide-descendants" style={{ flexDirection: 'row', height, gap: 2, borderRadius: height / 2, overflow: 'hidden' }}>
      {rows.map((r) => <View key={r.id} style={{ flexGrow: Math.max(r.total / all, 0.012), flexBasis: 0, backgroundColor: colourOf(r.id) }} />)}
    </View>
  );
}

export type Move = (p: SplitPlace, categoryId: string, name: string, kind?: Finance) => void;

const signs: Record<Apart, IconName> = { invest: 'target', loan: 'bank', insurance: 'shield', subscription: 'repeat' };
const finance: Finance[] = ['invest', 'loan', 'insurance'];

/** What it went on. Opens to the places. */
export function SplitRow({ row, all, categories, first, onMove }: { row: Split[number]; all?: number; categories: Category[]; first?: boolean; onMove: Move }) {
  const { lang } = useCopy();
  const say = whereCopy[lang];
  const still = useReducedMotion();
  const [open, setOpen] = useState(false);
  const nameOf = useNames(categories);
  const apart = all === undefined ? row.id as Apart : undefined;
  const name = apart ? say.apart[apart] : nameOf(row.id);
  const icon = categories.find((k) => k.id === row.id)?.icon ?? (row.id in categoryColour ? (row.id as CategoryIcon) : undefined);
  const [sign, look] = apart ? [signs[apart], 'other'] as const : icon ? [icon, icon] as const : LOOK[row.id as Loose];
  const rest = row.places.length - 2;
  const share = all ? Math.round((row.total / all) * 100) : undefined;
  const percent = share === undefined ? '' : share ? share + '%' : '<1%';
  const colour = apart === 'invest' ? { bg: c.savedSoft, fg: c.saved } : categoryColour[look];
  return (
    <View style={{ borderTopWidth: first ? 0 : 1, borderColor: c.line }}>
      <Tap aria-expanded={open} accessibilityLabel={[name, rupees(row.total), percent].filter(Boolean).join(', ')} onPress={() => setOpen(!open)} style={{ flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: apart ? 50 : 60, paddingVertical: 7 }}>
        <View>
          <Badge icon={sign} bg={colour.bg} fg={colour.fg} />
          {!apart ? <View style={{ position: 'absolute', right: -3, bottom: -3, width: 13, height: 13, borderRadius: 7, borderWidth: 2, borderColor: c.card, backgroundColor: colourOf(row.id) }} /> : null}
        </View>
        <View style={{ flex: 1 }}>
          <T w="s">{name}</T>
          {!apart ? <T size="small" color={c.sub} numberOfLines={1}>{row.id === 'unsorted' ? say.included : row.places.slice(0, 2).map((p) => p.name).join(', ') + (rest > 0 ? ' +' + rest : '')}</T> : null}
        </View>
        <View style={{ alignItems: 'flex-end' }}>
          <T w="s" color={apart === 'invest' ? c.saved : c.ink}>{rupees(row.total)}</T>
          {percent ? <T size="small" color={c.sub}>{percent}</T> : null}
        </View>
        <View style={{ marginLeft: -4, transform: [{ rotate: open ? '-90deg' : '90deg' }] }}><Icon name="next" size={16} color={c.sub} /></View>
      </Tap>
      <Fold open={open} still={still}>
        <View style={{ paddingLeft: 48, paddingBottom: 12 }}>
          {row.id === 'unsorted' ? <T size="small" color={c.sub} style={{ paddingBottom: 4 }}>{say.move.hint}</T> : null}
          {row.places.map((p) => <PlaceRow key={p.name} p={p} group={row.id} categories={categories} onMove={onMove} />)}
          {apart === 'subscription' ? (
            <Tap onPress={() => router.push('/repeats')} style={{ flexDirection: 'row', alignItems: 'center', minHeight: 44, gap: 8 }}>
              <T w="s" style={{ flex: 1 }}>{say.manage}</T><Icon name="next" size={16} />
            </Tap>
          ) : null}
        </View>
      </Fold>
    </View>
  );
}

/** One place. Tapping it offers to file it elsewhere, which then holds for every payment to it. */
function PlaceRow({ p, group, categories, onMove }: { p: SplitPlace; group: string; categories: Category[]; onMove: Move }) {
  const { lang } = useCopy();
  const say = whereCopy[lang];
  const still = useReducedMotion();
  const [open, setOpen] = useState(false);
  const note = [say.tag[p.kind ?? 'local'], say.times(p.kind ?? 'local', p.count), p.by === 'ai' && say.move.ai].filter(Boolean).join(', ');
  const budgets = categories.map((k) => ({ id: k.id, name: categoryWords(lang, k).name }));
  // Something no budget covers has no budget to leave.
  const moveToBudget = budgets.some((k) => k.id === group) ? [...budgets.filter((k) => k.id !== group), { id: NO_BUDGET, name: say.move.none }] : budgets;
  const choices: { id: string; name: string; kind?: Finance }[] = [
    ...finance.filter((kind) => kind !== group).map((kind) => ({ id: NO_BUDGET, name: say.apart[kind], kind })),
    ...moveToBudget,
  ];
  return (
    <View>
      <Tap aria-expanded={open} accessibilityHint={say.move.to(p.name)} onPress={() => setOpen(!open)} style={{ flexDirection: 'row', gap: 12, minHeight: 48, paddingVertical: 6, paddingRight: 28 }}>
        <View style={{ flex: 1 }}><T w="m">{p.name}</T><T size="small" color={c.sub}>{note}</T></View>
        <T w="m">{rupees(p.total)}</T>
      </Tap>
      <Fold open={open} still={still}>
        <View style={{ gap: 8, paddingBottom: 14 }}>
          <T size="small" color={c.sub}>{say.move.to(p.name)}</T>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
            {choices.map(({ id, name, kind }) => (
              <Tap key={kind ?? id} onPress={() => onMove(p, id, name, kind)} style={{ minHeight: 44, paddingHorizontal: 16, borderRadius: 22, backgroundColor: c.page, justifyContent: 'center' }}>
                <T w="s" style={{ fontSize: 14 }}>{name}</T>
              </Tap>
            ))}
          </View>
        </View>
      </Fold>
    </View>
  );
}

/** The split at a glance, for a page that is about something else. */
export function SplitTop({ rows, categories }: { rows: Split; categories: Category[] }) {
  const nameOf = useNames(categories);
  return (
    <View style={{ gap: 14 }}>
      <SplitBar rows={rows} height={12} />
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', rowGap: 10 }}>
        {rows.slice(0, 4).map((r) => (
          <View key={r.id} style={{ width: '50%', flexDirection: 'row', gap: 8, paddingRight: 8 }}>
            <View style={{ width: 9, height: 9, borderRadius: 5, marginTop: 6, backgroundColor: colourOf(r.id) }} />
            <View style={{ flex: 1 }}><T size="small" color={c.sub} numberOfLines={1}>{nameOf(r.id)}</T><T w="s">{rupees(r.total)}</T></View>
          </View>
        ))}
      </View>
    </View>
  );
}
