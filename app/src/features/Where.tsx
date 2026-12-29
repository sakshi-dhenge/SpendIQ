import { router } from 'expo-router';
import { useState } from 'react';
import { View } from 'react-native';
import { rupees } from '../core/format.ts';
import type { Apart } from '../core/merchants.ts';
import type { Category, Spend } from '../core/types.ts';
import { looseOf, type Loose, type Split, type SplitPlace } from '../core/where.ts';
import { categoryWords } from '../i18n/words.ts';
import { whereCopy } from '../i18n/where.ts';
import { useCopy } from '../i18n/useCopy.ts';
import { payeeName } from '../i18n/payee.ts';
import { Badge, COLUMN, Dot, T } from '../ui/kit.tsx';
import { Row } from '../ui/Row.tsx';
import type { SolidName } from '../ui/Solid.tsx';
import { c, partColour, radius } from '../ui/tokens.ts';

/** The picture for a payment no budget covers. */
export const looseBadge = (s: Spend) => <Badge icon={looseOf(s) ?? 'unsorted'} />;
/** A budget the person made themselves takes the colour of its icon, as its tile does. */
const colourOf = (id: string, categories: Category[]) => partColour[id] ?? partColour[categories.find((k) => k.id === id)?.icon ?? 'local'] ?? partColour.local;

function useNames(categories: Category[]) {
  const { lang } = useCopy();
  const say = whereCopy[lang];
  return (id: string) => { const k = categories.find((x) => x.id === id); return k ? categoryWords(lang, k).name : say.loose[id as Loose] ?? categoryWords(lang, { id, name: id.charAt(0).toUpperCase() + id.slice(1) }).name; };
}

/** The whole month as one thin line. Parts too small to see still get a sliver, so nothing disappears. */
export function SplitBar({ rows, categories, height = 8 }: { rows: Split; categories: Category[]; height?: number }) {
  const all = rows.reduce((n, r) => n + r.total, 0);
  return (
    <View accessible={false} importantForAccessibility="no-hide-descendants" style={{ flexDirection: 'row', height, gap: 2 }}>
      {rows.map((r) => <View key={r.id} style={{ flexGrow: Math.max(r.total / all, 0.012), flexBasis: 0, borderRadius: radius.full, backgroundColor: colourOf(r.id, categories) }} />)}
    </View>
  );
}

/** What it went on. Opens to the places. */
export function SplitRow({ row, all, categories, first, back }: { row: Split[number]; all?: number; categories: Category[]; first?: boolean; /** How many months ago. */ back?: number }) {
  const { lang } = useCopy();
  const say = whereCopy[lang];
  const [open, setOpen] = useState(false);
  const nameOf = useNames(categories);
  const apart = all === undefined ? row.id as Apart : undefined;
  const name = apart ? say.apart[apart] : nameOf(row.id);
  const icon = apart === 'subscription' ? 'repeat' : apart === 'goal' ? 'target' : apart ?? categories.find((k) => k.id === row.id)?.icon ?? (row.id as SolidName);
  const rest = row.places.length - 2;
  const share = all ? Math.round((row.total / all) * 100) : undefined;
  const percent = share === undefined ? '' : share ? share + '%' : '<1%';
  return (
    <Row
      first={first} open={open} onPress={() => setOpen(!open)} label={[name, rupees(row.total), percent].filter(Boolean).join(', ')}
      icon={<Badge icon={icon} saved={apart === 'invest'} />}
      title={name}
      note={apart ? undefined : <T size="small" color={c.sub} numberOfLines={1}>{row.id === 'unsorted' ? say.included : row.places.slice(0, 2).map((p) => payeeName(p.name, lang)).join(', ') + (rest > 0 ? ' +' + rest : '')}</T>}
      right={(
        <View style={{ alignItems: 'flex-end' }}>
          <T w="s" color={apart === 'invest' ? c.saved : c.ink} style={COLUMN}>{rupees(row.total)}</T>
          {percent ? <T size="small" color={c.sub} style={COLUMN}>{percent}</T> : null}
        </View>
      )}>
      {row.id === 'unsorted' ? <T size="small" color={c.sub}>{say.move.hint}</T> : null}
      {/* The last place already has its own room below. */}
      <View style={{ marginBottom: -12 }}>
        {row.places.map((p) => <PlaceRow key={p.name} p={p} group={row.id} back={back} />)}
        {apart === 'subscription' ? <Row title={say.manage} onPress={() => router.push('/repeats')} /> : null}
      </View>
    </Row>
  );
}

/** One place. It opens the same card as a payment, where everything paid there moves together. */
function PlaceRow({ p, group, back }: { p: SplitPlace; group: string; back?: number }) {
  const { lang } = useCopy();
  const say = whereCopy[lang];
  const note = [say.tag[p.kind ?? 'local'], say.times(p.kind ?? 'local', p.count), p.by === 'ai' && say.move.ai].filter(Boolean).join(', ');
  const name = payeeName(p.name, lang);
  return <Row hint={say.move.to(name)} title={name} note={note} right={<T w="s" style={COLUMN}>{rupees(p.total)}</T>} onPress={() => router.push({ pathname: '/payment', params: { place: p.name, group, ...(back && { back }) } })} />;
}

/** The split at a glance, for a page that is about something else. */
export function SplitTop({ rows, categories }: { rows: Split; categories: Category[] }) {
  const nameOf = useNames(categories);
  const { lang } = useCopy();
  const alone = rows.length > 4 ? rows.slice(0, 3) : rows;
  const rest = rows.slice(alone.length);
  const parts = [...alone.map((r) => ({ id: r.id, name: nameOf(r.id), total: r.total, colours: [colourOf(r.id, categories)] })), ...(rest.length ? [{ id: 'rest', name: whereCopy[lang].rest, total: rest.reduce((n, r) => n + r.total, 0), colours: rest.slice(0, 3).map((r) => colourOf(r.id, categories)) }] : [])];
  return (
    <View style={{ gap: 16 }}>
      <SplitBar rows={rows} categories={categories} />
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', rowGap: 12 }}>
        {parts.map((p) => (
          <View key={p.id} style={{ width: '50%', flexDirection: 'row', gap: 8, paddingRight: 8 }}>
            <View style={{ flexDirection: 'row', height: 20, alignItems: 'center', gap: 2 }}>{p.colours.map((k, i) => <Dot key={i} color={k} />)}</View>
            <View style={{ flex: 1 }}><T size="small" color={c.sub} numberOfLines={1}>{p.name}</T><T w="s" style={COLUMN}>{rupees(p.total)}</T></View>
          </View>
        ))}
      </View>
    </View>
  );
}
