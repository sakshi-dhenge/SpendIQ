import { useState } from 'react';
import { View, type GestureResponderEvent } from 'react-native';
import { GestureDetector } from 'react-native-gesture-handler';
import Svg, { Path } from 'react-native-svg';
import type { Ledger } from '../../core/ask.ts';
import type { Lang } from '../../core/types.ts';
import { talkCopy } from '../../i18n/talk.ts';
import { useDayDrag } from '../../ui/dayDrag.ts';
import { feedback, T, Tap } from '../../ui/kit.tsx';
import { Reveal } from '../../ui/Reveal.tsx';
import { c, RING } from '../../ui/tokens.ts';
import { Picked, Said, useDraw } from './draw.tsx';
import type { Figure } from './figure.ts';

/** The room for the lines, and over them for two names, one above the other. */
const HIGH = 80;
const ABOVE = 48;
const NAME = 20;
const LINE = 2.5;
/** This month, which is what they asked about. */
const MINE = 3.5;
/** The mark where the line is now. */
const HERE = 12;
/** Half the room of a date under it. */
const DATE = 24;
/** About how wide a small word is. It only has to be enough to keep two of them apart. */
const wide = (text: string) => 16 + text.length * 8;

/** The month as a line that climbs from day to day. A touch, or a finger along it, says what a day came to. */
export function Climb({ figure: f, ledger, lang, still }: { figure: Extract<Figure, { is: 'climb' }>; ledger: Ledger; lang: Lang; still: boolean }) {
  const [width, setWidth] = useState(0);
  const at = useDraw(still);
  const till = f.now.length - 1;
  const [day, setDay] = useState<number>();
  const pick = (to: number) => { const next = Math.min(till, Math.max(1, to)); if (next !== day) { feedback('tick'); setDay(next); } };
  const most = Math.max(1, ...f.now, ...(f.before?.line ?? []), f.ahead?.high ?? 0);
  const x = (d: number) => (d * width) / f.days;
  const y = (n: number) => ABOVE + HIGH * (1 - n / most);
  const path = (line: number[]) => line.map((n, d) => `${d ? 'L' : 'M'}${x(d).toFixed(1)} ${y(n).toFixed(1)}`).join('');
  const drag = useDayDrag(x(till), till, 1, pick);
  const last = f.now[till];
  const on = day ?? till;
  /** Just above both lines, over the whole width the words take. */
  const over = (from: number, to: number) => Math.min(...Array.from({ length: f.days + 1 }, (_, d) => (x(d) < from - 4 || x(d) > to + 4 ? Infinity : Math.min(y(f.now[d] ?? 0), y(f.before?.line[d] ?? 0))))) - NAME - 6;
  const { before, ahead } = f;
  const name = before && { text: before.name, left: Math.max(0, width - wide(before.name)), top: over(width - wide(before.name), width) };
  const gap = before?.gap && (() => {
    const right = Math.max(wide(before.gap.text), Math.min(width, x(till)));
    const left = right - wide(before.gap.text);
    const top = over(left, right);
    const meets = name && right > name.left && Math.abs(top - name.top) < NAME;
    return { ...before.gap, right: width - right, top: meets ? Math.min(top, name.top) - NAME : top };
  })();
  return (
    <View>
      <View style={{ paddingBottom: 12, gap: 8 }}>
        <GestureDetector gesture={drag} touchAction="pan-y">
          <View onLayout={(e) => setWidth(e.nativeEvent.layout.width)}>
            <Tap
              accessibilityRole="adjustable" accessibilityLabel={[f.title, before?.gap?.text, ahead?.text].filter(Boolean).join(', ')} accessibilityValue={{ text: `${f.each[on].name}, ${f.each[on].right}` }}
              accessibilityActions={[{ name: 'increment' }, { name: 'decrement' }]} onAccessibilityAction={(e) => pick(on + (e.nativeEvent.actionName === 'increment' ? 1 : -1))}
              onPress={(e: GestureResponderEvent) => { const { locationX, offsetX } = e.nativeEvent as unknown as { locationX?: number; offsetX?: number }; pick(Math.round(((locationX ?? offsetX ?? 0) * f.days) / Math.max(1, width))); }}
              style={{ height: ABOVE + HIGH + 2 }}>
              {width ? (
                <View pointerEvents="none" style={{ width, height: ABOVE + HIGH + 2 }}>
                  <View style={{ position: 'absolute', left: 0, right: 0, bottom: 0, height: RING, backgroundColor: c.edge }} />
                  {day ? <View style={{ position: 'absolute', left: x(day) - RING / 2, top: y(f.now[day]), bottom: 0, width: RING, backgroundColor: c.faint }} /> : null}
                  <Reveal at={at} width={width + HERE} height={ABOVE + HIGH + 2}>
                    <Svg width={width} height={ABOVE + HIGH + 2}>
                      {ahead ? <Path d={`M${x(till)} ${y(last)}L${width} ${y(ahead.high)}L${width} ${y(ahead.low)}Z`} fill={c.track} /> : null}
                      <Path d={`${path(f.now)}V${y(0)}H0Z`} fill={gap?.more === false ? c.saved : c.ink} opacity={0.07} />
                      {before ? <Path d={path(before.line)} stroke={c.faint} strokeWidth={LINE} strokeLinejoin="round" fill="none" opacity={0.7} /> : null}
                      {ahead ? <Path d={`M${x(till)} ${y(last)}L${width} ${y(ahead.middle)}`} stroke={c.ink} strokeWidth={LINE} strokeDasharray="6 4" fill="none" /> : null}
                      {gap && before ? <Path d={`M${x(till)} ${y(last)}V${y(before.line[till])}`} stroke={gap.more ? c.ink : c.saved} strokeWidth={4} /> : null}
                      <Path d={path(f.now)} stroke={c.ink} strokeWidth={MINE} strokeLinejoin="round" fill="none" />
                    </Svg>
                    <View style={{ position: 'absolute', left: x(on) - HERE / 2, top: y(f.now[on]) - HERE / 2, width: HERE, height: HERE, borderRadius: HERE / 2, backgroundColor: c.ink }} />
                  </Reveal>
                  {name ? <Said at={at} from={0.7} style={{ position: 'absolute', right: 0, top: name.top }}><T size="small" color={c.sub}>{name.text}</T></Said> : null}
                  {gap ? <Said at={at} from={0.7} style={{ position: 'absolute', right: gap.right, top: gap.top }}><T size="small" w="s" color={gap.more ? c.ink : c.saved}>{gap.text}</T></Said> : null}
                  {ahead ? <Said at={at} from={0.7} style={{ position: 'absolute', right: 0, top: y(ahead.high) - NAME - 6 }}><T size="small" w="s">{ahead.text}</T></Said> : null}
                </View>
              ) : null}
            </Tap>
          </View>
        </GestureDetector>
        <View style={{ height: 16 }}>
          {x(till) > 3 * DATE ? <T size="tiny" color={c.sub} style={{ position: 'absolute', left: 0 }}>{f.ends[0]}</T> : null}
          {width ? <T size="tiny" w="s" numberOfLines={1} style={{ position: 'absolute', width: DATE * 2, left: Math.min(width - DATE * 2, Math.max(0, x(till) - DATE)), textAlign: x(till) < DATE ? 'left' : x(till) > width - DATE ? 'right' : 'center' }}>{f.ends[1]}</T> : null}
          {width - x(till) > 3 * DATE ? <T size="tiny" color={c.sub} style={{ position: 'absolute', right: 0 }}>{f.ends[2]}</T> : null}
        </View>
      </View>
      {day ? <Picked key={day} name={f.each[day].name} note={f.each[day].ids.length ? talkCopy[lang].payments(f.each[day].ids.length) : undefined} right={f.each[day].right} ids={f.each[day].ids} ledger={ledger} lang={lang} />
        : <Picked name={talkCopy[lang].all(f.ids.length)} ids={f.ids} ledger={ledger} lang={lang} />}
    </View>
  );
}
