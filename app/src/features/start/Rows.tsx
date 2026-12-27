import { useEffect, useRef, useState, type ReactNode } from 'react';
import { TextInput, View } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';
import { goalDate } from '../../i18n/about.ts';
import { startCopy, type StartCopy } from '../../i18n/start.ts';
import { rupees } from '../../core/format.ts';
import { dayKey } from '../../core/money.ts';
import type { Lang } from '../../core/types.ts';
import { noOutline, T, Tap } from '../../ui/kit.tsx';
import { c, deva, font } from '../../ui/tokens.ts';
import { Fold } from './Fold.tsx';

export type Row = {
  id: string;
  label: string;
  /** Where it came from, under a stronger label. */
  source?: string;
  /** Empty shows "Add". */
  value?: string;
  edit: ReactNode;
  /** Slides in, with a moment of colour. */
  fresh?: boolean;
  /** Slides away, and can still be brought back. */
  gone?: boolean;
};

function Fresh({ on, children }: { on?: boolean; children: ReactNode }) {
  const p = useSharedValue(on ? 1 : 0);
  useEffect(() => { if (on) p.value = withTiming(0, { duration: 1600 }); }, [on, p]);
  const tint = useAnimatedStyle(() => ({ opacity: p.value }));
  return <View>{on ? <Animated.View pointerEvents="none" style={[{ position: 'absolute', inset: 0, backgroundColor: c.savedSoft }, tint]} /> : null}{children}</View>;
}

/** White rows. Tapping one opens it to be changed by hand. */
export function Rows({ rows, open, onOpen, lang, still }: { rows: Row[]; open?: string; onOpen: (id?: string) => void; lang: Lang; still: boolean }) {
  const first = rows.find((r) => !r.gone)?.id;
  if (!rows.length) return null;
  return (
    <View style={{ borderRadius: 22, overflow: 'hidden', backgroundColor: 'rgba(255,255,255,0.78)' }}>
      {rows.map((r) => {
        const on = open === r.id;
        const strong = r.source !== undefined;
        return (
          <Fold key={r.id} open={!r.gone} appear={r.fresh} still={still}>
            <Fresh on={r.fresh && !still}>
              <View style={{ borderTopWidth: r.id === first ? 0 : 1, borderColor: c.line }}>
                <Tap accessibilityState={{ expanded: on }} onPress={() => onOpen(on ? undefined : r.id)} style={{ minHeight: 56, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12, paddingHorizontal: 18, paddingVertical: strong ? 11 : 14 }}>
                  <View style={{ flexShrink: strong ? 1 : 0, maxWidth: strong ? undefined : '50%' }}>
                    <T w={strong ? 's' : 'r'} color={strong ? c.ink : c.sub} style={strong ? { fontSize: 16, lineHeight: 22 } : { fontSize: 14, lineHeight: 20 }}>{r.label}</T>
                    {strong ? <T color={c.sub} style={{ fontSize: 14, lineHeight: 20 }}>{r.source}</T> : null}
                  </View>
                  <T w={r.value ? 's' : 'm'} color={r.value ? c.ink : c.sub} style={{ fontSize: 16, lineHeight: 22, textAlign: 'right', flexShrink: 1 }}>{r.value ?? startCopy[lang].add}</T>
                </Tap>
                <Fold open={on} still={still}><View style={{ paddingHorizontal: 18, paddingBottom: 16, gap: 8 }}>{r.edit}</View></Fold>
              </View>
            </Fresh>
          </Fold>
        );
      })}
    </View>
  );
}

const box = { minHeight: 48, borderRadius: 15, backgroundColor: '#eceef2' } as const;
const typed = (lang: Lang) => ({ fontFamily: lang === 'en-IN' ? font.s : deva.s, fontSize: 17, color: c.ink });

export const TextEdit = ({ value, onChange, label, max, lang }: { value?: string; onChange: (v?: string) => void; label: string; max: number; lang: Lang }) => (
  <TextInput accessibilityLabel={label} defaultValue={value} maxLength={max} onChangeText={(s) => onChange(s.trim() || undefined)} style={[box, { paddingHorizontal: 16 }, typed(lang), noOutline]} />
);

function Sides({ less, more, children }: { less: [string, () => void]; more: [string, () => void]; children: ReactNode }) {
  const side = (sign: string, [label, press]: [string, () => void]) => (
    <Tap accessibilityLabel={label} onPress={press} style={{ width: 52, height: 46, borderRadius: 12, backgroundColor: c.page, alignItems: 'center', justifyContent: 'center' }}><T w="m" style={{ fontSize: 22, lineHeight: 28 }}>{sign}</T></Tap>
  );
  return <View style={[box, { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', padding: 4 }]}>{side('−', less)}{children}{side('+', more)}</View>;
}

const stepOf = (n: number) => (n >= 100_000 ? 5000 : n >= 10_000 ? 1000 : 500);
const MOST = 99_99_999;
/** Type the amount, or nudge it with the buttons at its sides. */
export function AmountEdit({ value, onChange, label, lang }: { value: number; onChange: (n: number) => void; label: string; lang: Lang }) {
  const t = startCopy[lang];
  const [text, setText] = useState(rupees(value));
  const set = (n: number) => { setText(rupees(n)); onChange(n); };
  const by = (sign: 1 | -1) => () => set(Math.min(MOST, Math.max(500, value + sign * stepOf(value - (sign < 0 ? 1 : 0)))));
  return (
    <Sides less={[`${label}, ${t.less}`, by(-1)]} more={[`${label}, ${t.more}`, by(1)]}>
      <TextInput
        accessibilityLabel={label}
        value={text}
        keyboardType="number-pad"
        selectTextOnFocus
        onChangeText={(s) => { const n = Number(s.replace(/\D/g, '').slice(0, 7)); setText(n ? rupees(n) : ''); if (n) onChange(n); }}
        onBlur={() => setText(rupees(value))}
        style={[{ flex: 1, minWidth: 0, height: 46, padding: 0, textAlign: 'center' }, typed('en-IN'), { fontSize: 18 }, noOutline]}
      />
    </Sides>
  );
}

const DAYS = [...Array.from({ length: 31 }, (_, i) => i + 1), 'last' as const];
/** Goes round, so the 28th is a few taps back from the 1st. */
export function DayEdit<D extends number | 'last'>({ value, onChange, last, t }: { value: D; onChange: (d: D) => void; /** Payday can also be the last working day. */ last: boolean; t: StartCopy }) {
  const days = (last ? DAYS : DAYS.slice(0, 31)) as D[];
  const by = (n: number) => () => onChange(days[(days.indexOf(value) + n + days.length) % days.length]);
  return <Sides less={[t.less, by(-1)]} more={[t.more, by(1)]}><T w="s" style={{ fontSize: 16, textAlign: 'center', flex: 1 }}>{t.day(value)}</T></Sides>;
}

const at = (day: string) => new Date(`${day}T00:00:00`);
/** The end of the month `by` months away, but never one that has passed. */
export function monthEnd(day: string, by: number): string {
  const d = at(day);
  const end = new Date(d.getFullYear(), d.getMonth() + by + 1, 0);
  return end > new Date() ? dayKey(end) : day;
}
export const DateEdit = ({ value, onChange, lang }: { value: string; onChange: (d: string) => void; lang: Lang }) => {
  const t = startCopy[lang];
  return <Sides less={[t.less, () => onChange(monthEnd(value, -1))]} more={[t.more, () => onChange(monthEnd(value, 1))]}><T w="s" style={{ fontSize: 16, textAlign: 'center', flex: 1 }}>{goalDate(value, new Date(), lang)}</T></Sides>;
};

export function Chips<V extends string | number>({ options, value, onPick, quiet }: { options: [V, string][]; value?: V; onPick: (v: V) => void; /** Inside a white surface. */ quiet?: boolean }) {
  return (
    <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
      {options.map(([v, label]) => {
        const on = v === value;
        return (
          <Tap key={v} accessibilityState={value === undefined ? undefined : { selected: on }} onPress={() => onPick(v)} style={{ minHeight: quiet ? 44 : 46, borderRadius: 23, paddingHorizontal: quiet ? 14 : 18, paddingVertical: 8, justifyContent: 'center', backgroundColor: on ? c.ink : quiet ? '#eceef2' : 'rgba(255,255,255,0.78)' }}>
            <T w="m" color={on ? '#fff' : c.ink} style={{ fontSize: 15.5, lineHeight: 22 }}>{label}</T>
          </Tap>
        );
      })}
    </View>
  );
}

/** Set once when a row opens with nothing in it, so the person nudges a number instead of starting from none. */
export function useStart<V>(value: V | undefined, start: V, set: (v: V) => void) {
  const did = useRef(false);
  useEffect(() => {
    if (did.current || value !== undefined) return;
    did.current = true;
    set(start);
  });
  return value ?? start;
}
