import { useEffect, useRef, useState, type ReactNode } from 'react';
import { TextInput, View } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';
import { goalDate } from '../../i18n/about.ts';
import { startCopy, type StartCopy } from '../../i18n/start.ts';
import { rupees } from '../../core/format.ts';
import { dayKey } from '../../core/money.ts';
import type { Lang } from '../../core/types.ts';
import { Chip, Panel, T, typed } from '../../ui/kit.tsx';
import { Row as Line } from '../../ui/Row.tsx';
import { Step } from '../../ui/Stepper.tsx';
import { c, PAD, radius, tall } from '../../ui/tokens.ts';
import { Unfold } from '../../ui/Unfold.tsx';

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
  return <View>{on ? <Animated.View pointerEvents="none" style={[{ position: 'absolute', top: 0, bottom: 0, left: -PAD, right: -PAD, backgroundColor: c.savedSoft }, tint]} /> : null}{children}</View>;
}

/** White rows. Tapping one opens it to be changed by hand. */
export function Rows({ rows, open, onOpen, lang, still }: { rows: Row[]; open?: string; onOpen: (id?: string) => void; lang: Lang; still: boolean }) {
  const first = rows.find((r) => !r.gone)?.id;
  if (!rows.length) return null;
  return (
    <Panel style={{ overflow: 'hidden' }}>
      {rows.map((r) => {
        const on = open === r.id;
        const strong = r.source !== undefined;
        return (
          <Unfold key={r.id} open={!r.gone} appear={r.fresh}>
            <Fresh on={r.fresh && !still}>
              <Line
                first={r.id === first} open={on} onPress={() => onOpen(on ? undefined : r.id)}
                title={strong ? r.label : <T color={c.sub}>{r.label}</T>} note={r.source}
                right={<T w={r.value ? 's' : 'm'} color={r.value ? c.ink : c.sub} style={{ textAlign: 'right', maxWidth: '60%' }}>{r.value ?? startCopy[lang].add}</T>}>
                {r.edit}
              </Line>
            </Fresh>
          </Unfold>
        );
      })}
    </Panel>
  );
}

/** A field on a card. */
const box = () => ({ minHeight: tall.button, backgroundColor: c.soft });

export const TextEdit = ({ value, onChange, label, max, lang }: { value?: string; onChange: (v?: string) => void; label: string; max: number; lang: Lang }) => (
  <TextInput accessibilityLabel={label} defaultValue={value} maxLength={max} onChangeText={(s) => onChange(s.trim() || undefined)} style={[typed(lang, 'body', 's'), box(), { borderRadius: radius.inner, paddingHorizontal: PAD }]} />
);

function Sides({ less, more, children }: { less: [string, () => void]; more: [string, () => void]; children: ReactNode }) {
  return (
    <View style={[box(), { borderRadius: radius.full, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 8 }]}>
      <Step label={less[0]} onPress={less[1]} fill={c.page} />{children}<Step plus label={more[0]} onPress={more[1]} fill={c.page} />
    </View>
  );
}

const stepOf = (n: number) => (n >= 100_000 ? 5000 : n >= 10_000 ? 1000 : 500);
const MOST = 99_99_999;
/** Type the amount, or nudge it with the buttons at its sides. */
export function AmountEdit({ value, start = 0, onChange, label, lang, onNone }: { value?: number; /** Where the buttons begin while there is no amount. It is never filled in for them. */ start?: number; onChange: (n: number) => void; label: string; lang: Lang; /** Nothing to pay is an answer here, one tap away. */ onNone?: () => void }) {
  const t = startCopy[lang];
  const [text, setText] = useState(value === undefined ? '' : rupees(value));
  const set = (n: number) => { setText(rupees(n)); onChange(n); };
  const by = (sign: 1 | -1) => () => set(value === undefined ? start : Math.min(MOST, Math.max(onNone ? 0 : 500, value + sign * stepOf(value - (sign < 0 ? 1 : 0)))));
  const field = (
    <Sides less={[`${label}, ${t.less}`, by(-1)]} more={[`${label}, ${t.more}`, by(1)]}>
      <TextInput
        accessibilityLabel={label}
        value={text}
        keyboardType="number-pad"
        selectTextOnFocus
        onChangeText={(s) => { const n = Number(s.replace(/\D/g, '').slice(0, 7)); setText(n || (onNone && /0/.test(s)) ? rupees(n) : ''); if (n || (onNone && /0/.test(s))) onChange(n); }}
        placeholder="₹"
        placeholderTextColor={c.sub}
        onBlur={() => setText(value === undefined ? '' : rupees(value))}
        style={[typed('en-IN', 'body', 's'), { flex: 1, minWidth: 0, height: tall.button, textAlign: 'center' }]}
      />
    </Sides>
  );
  if (!onNone) return field;
  return <View style={{ gap: 12 }}>{field}<Chips quiet options={[[0, t.none]]} value={value === 0 ? 0 : undefined} onPick={() => { set(0); onNone(); }} /></View>;
}

const DAYS = [...Array.from({ length: 31 }, (_, i) => i + 1), 'last' as const];
/** Goes round, so the 28th is a few taps back from the 1st. */
export function DayEdit<D extends number | 'last'>({ value, onChange, last, t }: { value: D; onChange: (d: D) => void; /** Payday can also be the last working day. */ last: boolean; t: StartCopy }) {
  const days = (last ? DAYS : DAYS.slice(0, 31)) as D[];
  const by = (n: number) => () => onChange(days[(days.indexOf(value) + n + days.length) % days.length]);
  return <Sides less={[t.less, by(-1)]} more={[t.more, by(1)]}><T w="s" style={{ textAlign: 'center', flex: 1 }}>{t.day(value)}</T></Sides>;
}

const at = (day: string) => new Date(`${day}T00:00:00`);
/** The end of the month `by` months away, but never one that has passed. */
export function monthEnd(day: string, by: number, now = new Date()): string {
  const d = at(day);
  const end = new Date(d.getFullYear(), d.getMonth() + by + 1, 0);
  return end > now ? dayKey(end) : day;
}
export const DateEdit = ({ value, onChange, lang, now }: { value: string; onChange: (d: string) => void; lang: Lang; /** The sample month has its own clock. */ now?: Date }) => {
  const t = startCopy[lang];
  return <Sides less={[t.less, () => onChange(monthEnd(value, -1, now))]} more={[t.more, () => onChange(monthEnd(value, 1, now))]}><T w="s" style={{ textAlign: 'center', flex: 1 }}>{goalDate(value, now ?? new Date(), lang)}</T></Sides>;
};

export const Chips = <V extends string | number>({ options, value, onPick, quiet }: { options: [V, string][]; value?: V; onPick: (v: V) => void; /** On a card, not on the backdrop. */ quiet?: boolean }) => (
  <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
    {options.map(([v, label]) => <Chip key={v} label={label} on={v === value} pick={value !== undefined} sky={!quiet} onPress={() => onPick(v)} />)}
  </View>
);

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
