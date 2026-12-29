import { useEffect, useMemo, useState, type ReactNode } from 'react';
import { View, type LayoutChangeEvent } from 'react-native';
import Animated, { interpolateColor, useAnimatedStyle, useSharedValue, withSpring } from 'react-native-reanimated';
import type { AskAnswer, Ledger } from '../../core/ask.ts';
import { longDate, monthName, rupees } from '../../core/format.ts';
import { keptWith, outcomeOf, tried } from '../../core/whatIf.ts';
import type { Lang } from '../../core/types.ts';
import { planCopy } from '../../i18n/plan.ts';
import { whatIfCopy, whatIfSay } from '../../i18n/whatIf.ts';
import { categoryWords } from '../../i18n/words.ts';
import { useDid } from '../../state/did.ts';
import { Button, Chip, COLUMN, feedback, Hair, Panel, SavedBadge, T, Tap, useReducedMotion, Wide } from '../../ui/kit.tsx';
import { Rolling } from '../../ui/Rolling.tsx';
import { Row } from '../../ui/Row.tsx';
import { c, radius, RING } from '../../ui/tokens.ts';
import { colourFor } from './figure.ts';

/** As tall as the dearest payment is drawn, and how far one rises on its way across. */
const TALL = 104;
const LIFT = 16;
/** A payment is never thinner than a finger can find, nor wider than a bar should be. */
const PITCH = { least: 5, most: 28 };
/** So few of them have room for what each one cost. */
const FEW = { count: 4, pitch: 64, bar: 20, words: 20 };
/** Between the ones kept and the rest, and the least the word under the first group needs. */
const APART = 24;
const WORD = 56;
const SPRING = { damping: 18, stiffness: 190, mass: 0.9 };
/** The picture first stands as the month was, and then the change happens in it. */
const BEFORE = 650;
const DOT = 12;

type WhatIfShown = NonNullable<AskAnswer['whatIf']>;
type Bar = { id: string; amount: number; x: number; high: number; out: boolean };

/** One payment. It moves to its group on a spring, so a second tap can turn it round halfway. */
function Mark({ bar, wide, colour, still, few, label, onPress }: { bar: Bar; wide: number; colour: string; still: boolean; few: boolean; label: string; onPress: () => void }) {
  const x = useSharedValue(bar.x);
  const k = useSharedValue(bar.out ? 1 : 0);
  useEffect(() => { x.value = still ? bar.x : withSpring(bar.x, SPRING); }, [bar.x, still, x]);
  useEffect(() => { k.value = still ? Number(bar.out) : withSpring(Number(bar.out), SPRING); }, [bar.out, still, k]);
  const place = useAnimatedStyle(() => ({ transform: [{ translateX: x.value }, { translateY: -LIFT * Math.sin(Math.PI * Math.min(1, Math.max(0, k.value))) }] }));
  const { saved } = c;
  const fill = useAnimatedStyle(() => ({ backgroundColor: interpolateColor(Math.min(1, Math.max(0, k.value)), [0, 1], [colour, saved]) }));
  return (
    <Animated.View style={[{ position: 'absolute', left: 0, bottom: 0, width: wide, height: TALL + LIFT + (few ? FEW.words : 0) }, place]}>
      <Tap accessibilityRole="switch" accessibilityState={{ checked: bar.out }} accessibilityLabel={label} onPress={onPress} style={{ flex: 1, justifyContent: 'flex-end', alignItems: few ? 'flex-start' : 'center' }}>
        <Animated.View style={[{ width: few ? FEW.bar : Math.max(2, wide - Math.min(8, wide * 0.3)), height: bar.high, borderRadius: radius.mark / 2 }, fill]} />
        {few ? <T size="tiny" color={c.sub} numberOfLines={1} style={{ height: FEW.words, paddingTop: 4 }}>{rupees(bar.amount)}</T> : null}
      </Tap>
    </Animated.View>
  );
}

/** Something that slides along a line to where it now belongs. */
function Slid({ to, still, children }: { to: number; still: boolean; children: ReactNode }) {
  const x = useSharedValue(to);
  useEffect(() => { x.value = still ? to : withSpring(to, SPRING); }, [to, still, x]);
  const place = useAnimatedStyle(() => ({ transform: [{ translateX: x.value }] }));
  return <Animated.View style={[{ position: 'absolute', left: 0, top: 0 }, place]}>{children}</Animated.View>;
}

/** A line from one end to the other, filled up to a mark that moves. */
function Line({ width, to, colour, still, end }: { width: number; to: number; colour: string; still: boolean; /** An empty mark where it used to end. */ end?: boolean }) {
  const x = useSharedValue(to);
  useEffect(() => { x.value = still ? to : withSpring(to, SPRING); }, [to, still, x]);
  const filled = useAnimatedStyle(() => ({ width: Math.max(0, x.value) }));
  const dot = useAnimatedStyle(() => ({ transform: [{ translateX: Math.max(0, x.value) - DOT / 2 }] }));
  return (
    <View style={{ height: DOT, justifyContent: 'center' }}>
      <View style={{ height: 2, width, borderRadius: radius.mark / 8, backgroundColor: c.track }} />
      <Animated.View style={[{ position: 'absolute', left: 0, height: 4, borderRadius: radius.mark / 4, backgroundColor: colour }, filled]} />
      {end ? <View style={{ position: 'absolute', left: width - DOT / 2, width: DOT, height: DOT, borderRadius: DOT / 3, borderWidth: RING, borderColor: c.faint, backgroundColor: c.page }} /> : null}
      <Animated.View style={[{ position: 'absolute', left: 0, width: DOT, height: DOT, borderRadius: DOT / 3, backgroundColor: colour }, dot]} />
    </View>
  );
}

/**
 * A change to try out: their own payments of that kind, the ones left out standing apart in green, and under them what it
 * does to the goal's day. A tap on a payment leaves it out or puts it back, and the amount and the day follow at once.
 */
export function WhatIfCard({ whatIf: { is: w, label, about }, ledger, still, lang, onChange }: { whatIf: WhatIfShown; ledger: Ledger; still: boolean; lang: Lang; /** With the payments they left out by hand, and her sentence for it. */ onChange: (whatIf: WhatIfShown, say: string) => void }) {
  const say = whatIfCopy[lang].card;
  const reduced = useReducedMotion();
  const [width, setWidth] = useState(0);
  const [out, setOut] = useState(w.out);
  const [changed, setChanged] = useState(still || reduced);
  useEffect(() => { if (changed) return; const t = setTimeout(() => setChanged(true), BEFORE); return () => clearTimeout(t); }, [changed]);
  const { doIt, undo } = useDid.getState();
  const did = useDid((s) => s.log.findLast((d) => !d.undone && d.steps.some((x) => x.do === 'budgets' && x.month === w.next && !!w.budget && Object.keys(x.limits).join() === w.budget.id)));
  const set = did?.steps.flatMap((x) => (x.do === 'budgets' ? [x.limits[w.budget!.id]] : []))[0];

  const keeps = keptWith(w, out);
  const o = outcomeOf(w, keeps);
  const shown = changed ? o : outcomeOf(w, 0);
  const left = new Set(changed ? out : []);
  const colour = useMemo(() => colourFor(w.payments.map((p) => p.id), ledger), [w, ledger]);
  const n = w.payments.length;
  const few = n <= FEW.count;
  const pitch = Math.max(PITCH.least, Math.min(few ? FEW.pitch : PITCH.most, (width - APART) / Math.max(1, n)));
  const most = Math.max(1, ...w.payments.map((p) => p.amount));
  const rest = left.size ? Math.max(left.size * pitch + APART, n > left.size ? WORD : 0) : 0;
  let [a, b] = [0, 0];
  const bars: Bar[] = w.payments.map((p) => { const isOut = left.has(p.id); return { ...p, out: isOut, high: Math.max(6, (p.amount / most) * TALL), x: isOut ? a++ * pitch : rest + b++ * pitch }; });
  const toggle = (id: string) => {
    feedback('tick');
    setChanged(true);
    const next = out.includes(id) ? out.filter((x) => x !== id) : [...out, id];
    setOut(next);
    const is = tried(w, next);
    if (about) onChange({ is, label, about }, whatIfSay(is, about, lang, true));
  };
  const today = new Date(`${w.today}T00:00:00`);
  const along = shown.goal ? width * Math.min(1, Math.max(0, (+shown.goal.on - +today) / Math.max(1, +shown.goal.was - +today))) : 0;
  const budget = ledger.categories.find((k) => k.id === w.budget?.id);
  const { limit } = o;
  const from = longDate(new Date(`${w.next}-01T00:00:00`), lang);
  const quiet = reduced || !width;

  return (
    <Wide style={{ gap: 12 }}>
      <Panel style={{ paddingVertical: 16, gap: 16 }}>
        <View onLayout={(e: LayoutChangeEvent) => setWidth(e.nativeEvent.layout.width)} style={{ gap: 4 }}>
          <View style={{ flexDirection: 'row', alignItems: 'flex-end', gap: 8 }}>
            {width ? <Rolling value={keeps} size={32} width={width * 0.5} color={c.saved} quick={reduced} /> : null}
            <T color={c.sub} style={{ paddingBottom: 4 }}>{n ? say.aMonth : say.moreAMonth}</T>
          </View>
          {n && !w.charge ? <T size="small" color={c.sub}>{whatIfCopy[lang].basis(w.of, keeps === w.usual ? undefined : w.usual)}</T> : null}
        </View>
        {n && width ? (
          <View style={{ gap: 8, paddingTop: 16 }}>
            <Hair />
            <T size="small" color={c.sub}>{`${say.count(monthName(new Date(`${w.month}-01T00:00:00`), lang), out.length, n)} ${say.hint}`}</T>
            <View style={{ height: TALL + LIFT + (few ? FEW.words : 0) }}>
              {bars.map((bar) => <Mark key={bar.id} bar={bar} wide={pitch} colour={colour} still={quiet} few={few} label={say.payment(bar.amount, bar.out)} onPress={() => toggle(bar.id)} />)}
            </View>
            <View style={{ height: 20 }}>
              {left.size ? <T size="small" w="s" color={c.saved} style={{ position: 'absolute', left: 0 }}>{say.kept}</T> : null}
              {n > left.size ? <Slid to={rest} still={quiet}><T size="small" color={c.sub} numberOfLines={1} style={{ width: Math.max(0, width - rest) }}>{label}</T></Slid> : null}
            </View>
          </View>
        ) : null}
        {shown.goal && width ? (
          <View style={{ gap: 8, paddingTop: 16 }}>
            <Hair />
            <View style={{ flexDirection: 'row', alignItems: 'baseline', justifyContent: 'space-between', gap: 12 }}>
              <T size="small" w="m" color={c.sub} numberOfLines={1} style={{ flexShrink: 1 }}>{shown.goal.name}</T>
              <T w="s" style={COLUMN}>{longDate(shown.goal.on, lang)}</T>
            </View>
            <Line width={width} to={along} colour={c.saved} still={quiet} end />
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', gap: 12 }}>
              <T size="tiny" color={c.sub}>{say.today}</T>
              <T size="tiny" color={c.sub} words={shown.goal.sooner < 1 ? [{ text: say.was(longDate(shown.goal.was, lang)) }] : [{ text: say.sooner(whatIfCopy[lang].span(shown.goal.sooner)), bold: true }, { text: ` · ${say.was(longDate(shown.goal.was, lang))}` }]} />
            </View>
          </View>
        ) : null}
        {shown.short && width ? (
          <View style={{ gap: 8, paddingTop: 16 }}>
            <Hair />
            <View style={{ flexDirection: 'row', alignItems: 'baseline', justifyContent: 'space-between', gap: 12 }}>
              <T size="small" w="m" color={c.sub} style={{ flexShrink: 1 }}>{say.short}</T>
              <T w="s" color={shown.short.now ? c.low : c.saved} style={COLUMN}>{rupees(shown.short.now)}</T>
            </View>
            <Line width={width} to={width * (shown.short.now / shown.short.was)} colour={c.low} still={quiet} />
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', gap: 12 }}>
              <T size="tiny" color={c.sub} style={{ flexShrink: 1 }}>{say.shortNote}</T>
              <T size="tiny" color={c.sub}>{say.was(rupees(shown.short.was))}</T>
            </View>
          </View>
        ) : null}
        {!shown.goal && !shown.short ? (
          <View style={{ flexDirection: 'row', alignItems: 'baseline', justifyContent: 'space-between', gap: 12, paddingTop: 16 }}>
            <Hair />
            <T size="small" w="m" color={c.sub}>{say.year}</T>
            <T w="s" style={COLUMN}>{rupees(o.year)}</T>
          </View>
        ) : null}
      </Panel>
      {did && budget && set ? <Panel><Row first icon={<SavedBadge />} title={say.set(categoryWords(lang, budget), set, from)} act={<Chip label={planCopy[lang].undo} onPress={() => void undo(did.id)} />} /></Panel>
        : limit && budget ? (
          <View style={{ gap: 8 }}>
            <Button label={say.do(monthName(new Date(`${w.next}-01T00:00:00`), lang))} onPress={() => void doIt(budget.id, [{ do: 'budgets', month: w.next, limits: { [budget.id]: limit }, was: { [budget.id]: budget.limit } }])} />
            <T size="small" color={c.onSky} style={{ textAlign: 'center' }}>{say.sets(categoryWords(lang, budget), limit, w.budget!.usual)}</T>
          </View>
        ) : null}
    </Wide>
  );
}
