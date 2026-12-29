import { useState } from 'react';
import { View, type GestureResponderEvent } from 'react-native';
import { GestureDetector } from 'react-native-gesture-handler';
import Svg, { Path } from 'react-native-svg';
import type { Ledger } from '../../../core/ask.ts';
import type { Lang } from '../../../core/types.ts';
import { talkCopy } from '../../../i18n/talk.ts';
import { feedback, T, Tap } from '../../../ui/kit.tsx';
import { Reveal } from '../../../ui/Reveal.tsx';
import { c, RING } from '../../../ui/tokens.ts';
import type { Chart } from '../chart.ts';
import { hidden, Kinds, Picked, Said, useDraw, useSlide, wide } from '../draw.tsx';

const HIGH = 128;
const LABEL = 28;
const LINE = 2.5;
const HERE = 10;
/** With more steps than this only the first, the last and the chosen one are named. */
const FEW = 12;

/** One line, or a few on one scale from zero. A finger along them says what each came to at that step. */
export function Lines({ chart: f, ledger, lang, still }: { chart: Extract<Chart, { is: 'lines' }>; ledger: Ledger; lang: Lang; still: boolean }) {
  const at = useDraw(still);
  const [width, setWidth] = useState(0);
  const n = f.steps.length;
  const [i, setI] = useState(Math.max(0, f.mark));
  const pick = (j: number) => { if (j !== i && j >= 0 && j < n && f.lines.some((l) => l.points[j])) { feedback('tick'); setI(j); } };
  const slot = width / n;
  const slide = useSlide(0, slot, n, pick);
  const x = (j: number) => slot * (j + 0.5);
  const y = (size: number) => LABEL + HIGH * (1 - Math.min(1, size / Math.max(1, f.most)));
  /** A step nobody saw breaks the line instead of falling to nothing. */
  const path = (points: ({ size: number } | undefined)[]) => points.map((p, j) => (p ? `${points[j - 1] ? 'L' : 'M'}${x(j).toFixed(1)} ${y(p.size).toFixed(1)}` : '')).join('');
  /** Up to the last whole step, and the way from there to the one that isn't over. */
  const ends = (points: ({ size: number } | undefined)[]) => { const [a, b] = points.slice(-2); return f.open && a && b ? [path(points.slice(0, -1)), `M${x(n - 2).toFixed(1)} ${y(a.size).toFixed(1)}L${x(n - 1).toFixed(1)} ${y(b.size).toFixed(1)}`] : [path(points)]; };
  const step = f.steps[i];
  const here = f.lines.flatMap((l) => { const p = l.points[i]; return p ? [{ ...l, p }] : []; });
  const one = f.lines.length === 1;
  const counted = (count: number) => { const text = talkCopy[lang].payments(count); return f.open && i === n - 1 ? talkCopy[lang].soFar(text) : text; };
  const lead = here[0];
  const top = Math.min(...here.map((l) => y(l.p.size)));
  const words = lead ? wide(lead.p.right, 'small') : 0;
  /** The names of steps that fit, the chosen one always among them. */
  const every = n > FEW ? n : Math.ceil((Math.max(...f.steps.map((s) => wide(s.short, 'tiny'))) + 4) / Math.max(1, slot));
  // The line on show goes over the others.
  const drawn = [...f.lines].reverse();
  return (
    <View>
      <View style={{ paddingBottom: 12, gap: 8 }} onLayout={(e) => setWidth(Math.round(e.nativeEvent.layout.width))}>
        <GestureDetector gesture={slide.gesture} touchAction="pan-y">
          <View>
            <Tap accessibilityRole="adjustable" accessibilityLabel={f.title} accessibilityValue={{ text: [step.name, ...here.map((l) => (one ? l.p.right : `${l.name} ${l.p.right}`))].join(', ') }}
              accessibilityActions={[{ name: 'increment' }, { name: 'decrement' }]} onAccessibilityAction={(e) => pick(i + (e.nativeEvent.actionName === 'increment' ? 1 : -1))}
              onPress={(e: GestureResponderEvent) => { const { locationX, offsetX } = e.nativeEvent as unknown as { locationX?: number; offsetX?: number }; slide.press(Math.min(n - 1, Math.floor((locationX ?? offsetX ?? 0) / Math.max(1, slot)))); }}
              style={{ height: LABEL + HIGH + 2 }}>
              {width ? (
                <View pointerEvents="none" style={{ width, height: LABEL + HIGH + 2 }}>
                  <View style={{ position: 'absolute', left: 0, right: 0, bottom: 0, height: RING, backgroundColor: c.edge }} />
                  {here.length ? <View style={{ position: 'absolute', left: x(i) - RING / 2, top: one ? top : LABEL, bottom: 0, width: RING, backgroundColor: c.edge }} /> : null}
                  <Reveal at={at} width={width + HERE} height={LABEL + HIGH + 2}>
                    <Svg width={width} height={LABEL + HIGH + 2}>
                      {drawn.flatMap((l) => ends(l.points).map((d, k) => <Path key={`${l.key}${k}`} d={d} stroke={l.colour} strokeWidth={LINE} strokeLinejoin="round" strokeLinecap={k ? 'butt' : 'round'} strokeDasharray={k ? '6 4' : undefined} fill="none" />))}
                    </Svg>
                    {[...here].reverse().map((l) => <View key={l.key} style={{ position: 'absolute', left: x(i) - HERE / 2, top: y(l.p.size) - HERE / 2, width: HERE, height: HERE, borderRadius: HERE / 3, backgroundColor: l.colour, borderWidth: 2, borderColor: c.page }} />)}
                  </Reveal>
                  {one && lead ? <Said at={at} from={0.7} style={{ position: 'absolute', width: words, left: Math.min(width - words, Math.max(0, x(i) - words / 2)), top: y(lead.p.size) - LABEL }}><T size="small" w="s" numberOfLines={1} style={{ textAlign: 'center' }}>{lead.p.right}</T></Said> : null}
                </View>
              ) : null}
            </Tap>
          </View>
        </GestureDetector>
        <View {...hidden} style={{ height: 16 }}>
          {width ? f.steps.map((s, j) => {
            const room = Math.max(slot, wide(s.short, 'tiny'));
            const shown = every === 1 || j === i || (n > FEW ? (j === 0 || j === n - 1) && Math.abs(x(j) - x(i)) > room + 8 : j % every === i % every);
            return shown ? <T key={s.key} size="tiny" w={j === i ? 's' : 'r'} color={j === i ? c.ink : c.sub} numberOfLines={1} style={{ position: 'absolute', width: room, left: Math.min(width - room, Math.max(0, x(j) - room / 2)), textAlign: 'center' }}>{s.short}</T> : null;
          }) : null}
        </View>
      </View>
      {one && lead ? <Picked key={step.key} name={step.name} note={lead.p.ids.length ? counted(lead.p.ids.length) : undefined} ids={lead.p.ids} ledger={ledger} lang={lang} />
        : <Kinds key={step.key} name={step.name} rows={here.map((l) => ({ key: l.key, name: l.name, right: l.p.right, ids: l.p.ids, colour: l.colour }))} ledger={ledger} lang={lang} />}
    </View>
  );
}
