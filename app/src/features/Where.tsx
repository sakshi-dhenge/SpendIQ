import { router } from 'expo-router';
import { useState } from 'react';
import { View } from 'react-native';
import { rupees } from '../core/format.ts';
import { NO_BUDGET, type Apart, type Finance } from '../core/merchants.ts';
import type { Category, Spend } from '../core/types.ts';
import { looseOf, type Loose, type Split, type SplitPlace } from '../core/where.ts';
import { categoryWords } from '../i18n/words.ts';
import { whereCopy } from '../i18n/where.ts';
import { useCopy } from '../i18n/useCopy.ts';
import { type IconName } from '../ui/Icon.tsx';
import { Chip, COLUMN, Row, T, Tap } from '../ui/kit.tsx';
import { c, partColour } from '../ui/tokens.ts';
import { OpenRow, Unfold } from './Open.tsx';

const LOOK: Record<Loose, IconName> = { health: 'heart', fun: 'ticket', bills: 'bills', people: 'user', cash: 'cash', local: 'store', unsorted: 'search' };
/** The picture for a payment no budget covers. */
export const looseIcon = (s: Spend): IconName => LOOK[looseOf(s) ?? 'unsorted'];
const colourOf = (id: string) => partColour[id] ?? partColour.local;

function useNames(categories: Category[]) {
  const { lang } = useCopy();
  const say = whereCopy[lang];
  return (id: string) => { const k = categories.find((x) => x.id === id); return k ? categoryWords(lang, k).name : say.loose[id as Loose] ?? categoryWords(lang, { id, name: id.charAt(0).toUpperCase() + id.slice(1) }).name; };
}

/** The whole month as one thin line. Parts too small to see still get a sliver, so nothing disappears. */
export function SplitBar({ rows, height = 8 }: { rows: Split; height?: number }) {
  const all = rows.reduce((n, r) => n + r.total, 0);
  return (
    <View accessible={false} importantForAccessibility="no-hide-descendants" style={{ flexDirection: 'row', height, gap: 3 }}>
      {rows.map((r) => <View key={r.id} style={{ flexGrow: Math.max(r.total / all, 0.012), flexBasis: 0, borderRadius: height / 2, backgroundColor: colourOf(r.id) }} />)}
    </View>
  );
}

export type Move = (p: SplitPlace, categoryId: string, name: string, kind?: Finance) => void;

const signs: Record<Apart, IconName> = { invest: 'target', loan: 'bank', insurance: 'shield', subscription: 'repeat' };
const finance: Finance[] = ['invest', 'loan', 'insurance'];

/** What it went on. Opens to the places. A part of the bar is named by its colour, and what is kept apart by a picture. */
export function SplitRow({ row, all, categories, first, onMove }: { row: Split[number]; all?: number; categories: Category[]; first?: boolean; onMove: Move }) {
  const { lang } = useCopy();
  const say = whereCopy[lang];
  const [open, setOpen] = useState(false);
  const nameOf = useNames(categories);
  const apart = all === undefined ? row.id as Apart : undefined;
  const name = apart ? say.apart[apart] : nameOf(row.id);
  const rest = row.places.length - 2;
  const share = all ? Math.round((row.total / all) * 100) : undefined;
  const percent = share === undefined ? '' : share ? share + '%' : '<1%';
  return (
    <OpenRow
      first={first} open={open} onPress={() => setOpen(!open)} label={[name, rupees(row.total), percent].filter(Boolean).join(', ')}
      icon={apart ? signs[apart] : <View style={{ width: 10, height: 10, borderRadius: 5, backgroundColor: colourOf(row.id) }} />}
      title={name}
      note={apart ? undefined : <T size="small" color={c.sub} numberOfLines={1}>{row.id === 'unsorted' ? say.included : row.places.slice(0, 2).map((p) => p.name).join(', ') + (rest > 0 ? ' +' + rest : '')}</T>}
      right={(
        <View style={{ alignItems: 'flex-end', gap: 1 }}>
          <T w="m" color={apart === 'invest' ? c.saved : c.ink} style={COLUMN}>{rupees(row.total)}</T>
          {percent ? <T size="small" color={c.sub} style={COLUMN}>{percent}</T> : null}
        </View>
      )}>
      <View style={{ paddingBottom: 10 }}>
        {row.id === 'unsorted' ? <T size="small" color={c.sub} style={{ paddingBottom: 6 }}>{say.move.hint}</T> : null}
        {row.places.map((p) => <PlaceRow key={p.name} p={p} group={row.id} categories={categories} onMove={onMove} />)}
        {apart === 'subscription' ? <Row title={say.manage} onPress={() => router.push('/repeats')} /> : null}
      </View>
    </OpenRow>
  );
}

/** One place. Tapping it offers to file it elsewhere, which then holds for every payment to it. */
function PlaceRow({ p, group, categories, onMove }: { p: SplitPlace; group: string; categories: Category[]; onMove: Move }) {
  const { lang } = useCopy();
  const say = whereCopy[lang];
  const [open, setOpen] = useState(false);
  const note = [say.tag[p.kind ?? 'local'], say.times(p.kind ?? 'local', p.count), p.by === 'ai' && say.move.ai].filter(Boolean).join(', ');
  const budgets = categories.map((k) => ({ id: k.id, name: categoryWords(lang, k).name }));
  const choices: { id: string; name: string; kind?: Finance }[] = [
    ...budgets.filter((k) => k.id !== group),
    ...finance.filter((kind) => kind !== group).map((kind) => ({ id: NO_BUDGET, name: say.apart[kind], kind })),
    // Something no budget covers has no budget to leave.
    ...(budgets.some((k) => k.id === group) ? [{ id: NO_BUDGET, name: say.move.none }] : []),
  ];
  return (
    <View>
      {/* The amount stands under the one above it, which has an arrow after it. */}
      <Tap aria-expanded={open} accessibilityState={{ expanded: open }} accessibilityHint={say.move.to(p.name)} onPress={() => setOpen(!open)} style={{ flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 52, paddingVertical: 7, paddingRight: 28 }}>
        <View style={{ flex: 1, gap: 1 }}><T style={{ letterSpacing: -0.1 }}>{p.name}</T>{note ? <T size="small" color={c.sub}>{note}</T> : null}</View>
        <T style={COLUMN}>{rupees(p.total)}</T>
      </Tap>
      <Unfold open={open}>
        <View style={{ gap: 4, paddingTop: 2, paddingBottom: 10 }}>
          {group === 'unsorted' ? null : <T size="small" color={c.sub}>{say.move.to(p.name)}</T>}
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', columnGap: 6 }}>
            {choices.map(({ id, name, kind }) => <Chip key={kind ?? id} small label={name} onPress={() => onMove(p, id, name, kind)} />)}
          </View>
        </View>
      </Unfold>
    </View>
  );
}

/** The split at a glance, for a page that is about something else. */
export function SplitTop({ rows, categories }: { rows: Split; categories: Category[] }) {
  const nameOf = useNames(categories);
  const { lang } = useCopy();
  const alone = rows.length > 4 ? rows.slice(0, 3) : rows;
  const rest = rows.slice(alone.length);
  const parts = [...alone.map((r) => ({ id: r.id, name: nameOf(r.id), total: r.total, colours: [colourOf(r.id)] })), ...(rest.length ? [{ id: 'rest', name: whereCopy[lang].rest, total: rest.reduce((n, r) => n + r.total, 0), colours: rest.slice(0, 3).map((r) => colourOf(r.id)) }] : [])];
  return (
    <View style={{ gap: 14 }}>
      <SplitBar rows={rows} />
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', rowGap: 10 }}>
        {parts.map((p) => (
          <View key={p.id} style={{ width: '50%', flexDirection: 'row', gap: 8, paddingRight: 8 }}>
            <View style={{ flexDirection: 'row', marginTop: 6, gap: 2 }}>{p.colours.map((k, i) => <View key={i} style={{ width: 8, height: 8, borderRadius: 4, backgroundColor: k }} />)}</View>
            <View style={{ flex: 1 }}><T size="small" color={c.sub} numberOfLines={1}>{p.name}</T><T w="m" style={COLUMN}>{rupees(p.total)}</T></View>
          </View>
        ))}
      </View>
    </View>
  );
}
