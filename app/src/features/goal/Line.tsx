import { useId, useState } from 'react';
import { View } from 'react-native';
import Svg, { Defs, LinearGradient, Path, Stop } from 'react-native-svg';
import { rupees, shortDate } from '../../core/format.ts';
import { goalAsOf, type GoalState } from '../../core/goal.ts';
import type { Goal, Lang, Spend } from '../../core/types.ts';
import { goalPageCopy } from '../../i18n/goalPage.ts';
import { T } from '../../ui/kit.tsx';
import { Reveal } from '../../ui/Reveal.tsx';
import { c, RING } from '../../ui/tokens.ts';
import { hidden, Said, useDraw, wide } from '../talk/draw.tsx';

const HIGH = 116;
/** Over the picture for the goal's amount, and under it for the days. */
const TOP = 28, FOOT = 24;
const LINE = 2.5;
const HERE = 12;
const DAY = 86_400_000;

type At = { t: number; size: number };
/** What was there after each time money came or went, the first day and today among them. */
function pathOf(goal: Goal, g: GoalState, spends: Spend[], now: Date): At[] {
  const begins = +new Date(`${goal.startedOn}T00:00:00`);
  const days = [...(goal.wallet ?? []).map((r) => Date.parse(r.at)), ...g.payments.map((s) => Date.parse(s.at))].filter((t) => t <= +now).sort((a, b) => a - b);
  const from = Math.min(begins, days[0] ?? begins, +now);
  // What is there today is what the bank really has.
  return [{ t: from, size: days[0] === from ? goalAsOf(goal, spends, new Date(from)).saved : 0 }, ...days.filter((t) => t > from).map((t) => ({ t, size: goalAsOf(goal, spends, new Date(t)).saved })), { t: +now, size: g.saved }];
}

/**
 * What is saved, solid up to today, and dotted to the day it reaches the goal. The same line as in Chanakya's pictures. `sooner` is the
 * day one of the tips would bring, drawn in green over the plan, which goes quiet behind it.
 */
export function GoalLine({ goal, g, spends, now, lang, still, sooner }: { goal: Goal; g: GoalState; spends: Spend[]; now: Date; lang: Lang; still: boolean; sooner?: Date }) {
  const at = useDraw(still);
  const say = goalPageCopy[lang];
  const [width, setWidth] = useState(0);
  const id = `goal${useId().replace(/\W/g, '')}`;
  const past = pathOf(goal, g, spends, now);
  const from = past[0].t;
  const lands = !goal.paused && g.left ? g.arrivesOn : undefined;
  // With no day to reach, the dots go on level: that is what nothing more coming in looks like.
  const until = !g.left ? +now : lands ? +lands : +now + Math.max(30 * DAY, +now - from);
  const x = (t: number) => HERE / 2 + (width - HERE) * Math.min(1, (t - from) / Math.max(DAY, until - from));
  const y = (size: number) => TOP + HIGH * (1 - Math.min(1, size / goal.target));
  const line = past.map((p, i) => `${i ? 'L' : 'M'}${x(p.t).toFixed(1)} ${y(p.size).toFixed(1)}`).join('');
  const [hx, hy] = [x(+now), y(g.saved)];
  const ahead = (day?: Date) => `M${hx.toFixed(1)} ${hy.toFixed(1)}L${(day ? x(+day) : x(until)).toFixed(1)} ${(day ? y(goal.target) : hy).toFixed(1)}`;
  const amount = rupees(g.saved), full = rupees(goal.target);
  const [aw, fw] = [wide(amount, 'small') + 8, wide(full, 'small') + 8];
  // The amount ends over the point, clear of the dots, and over whatever part of the line is higher there. Close to the top it stands beside the goal's own amount, and in its place once all of it is there.
  const beside = Math.min(width - aw, Math.max(0, hx + HERE - aw));
  const top = Math.min(...past.filter((p) => x(p.t) > beside - 8).map((p) => y(p.size))) - 28;
  const high = top < TOP;
  const left = !high ? beside : g.left ? Math.max(0, Math.min(beside, width - fw - 12 - aw)) : width - aw;
  const end = sooner ?? lands;
  const [today, day] = [say.today, end && shortDate(end, lang)];
  const [tw, dw] = [wide(today, 'tiny') + 4, day ? wide(day, 'tiny') + 4 : 0];
  const inside = (mid: number, w: number) => Math.min(width - w, Math.max(0, mid - w / 2));
  const [tx, dx] = [inside(hx, tw), end ? inside(x(+end), dw) : 0];
  const apart = !day || tx + tw + 8 <= dx;
  return (
    <View accessible accessibilityRole="image" accessibilityLabel={say.line(g.saved, goal.target, end && shortDate(end, lang))} style={{ height: TOP + HIGH + FOOT }} onLayout={(e) => setWidth(Math.round(e.nativeEvent.layout.width))}>
      {width ? (
        <View {...hidden} style={{ width, height: TOP + HIGH + FOOT }}>
          <View style={{ position: 'absolute', left: 0, right: 0, top: TOP, height: RING, backgroundColor: c.edge }} />
          <View style={{ position: 'absolute', left: 0, right: 0, top: TOP + HIGH, height: RING, backgroundColor: c.edge }} />
          <Reveal at={at} width={width} height={TOP + HIGH + 2}>
            <Svg width={width} height={TOP + HIGH + 2}>
              <Defs><LinearGradient id={id} x1="0" y1="0" x2="0" y2="1"><Stop offset="0" stopColor={c.saved} stopOpacity="0.2" /><Stop offset="1" stopColor={c.saved} stopOpacity="0" /></LinearGradient></Defs>
              <Path d={`${line}L${hx.toFixed(1)} ${TOP + HIGH}L${x(from).toFixed(1)} ${TOP + HIGH}Z`} fill={`url(#${id})`} />
              <Path d={line} stroke={c.saved} strokeWidth={LINE} strokeLinejoin="round" strokeLinecap="round" fill="none" />
              {g.left ? <Path d={ahead(lands)} stroke={sooner || !lands ? c.faint : c.saved} strokeOpacity={sooner ? 0.5 : 1} strokeWidth={LINE} strokeLinecap="round" strokeDasharray="0.1 7" fill="none" /> : null}
            </Svg>
            {lands && !sooner ? <End x={x(+lands)} /> : null}
          </Reveal>
          {sooner ? <Sooner key={+sooner} d={ahead(sooner)} x={x(+sooner)} width={width} still={still} /> : null}
          <Said at={at} from={0.4} style={{ position: 'absolute', left: hx - HERE / 2, top: hy - HERE / 2, width: HERE, height: HERE, borderRadius: HERE / 2, backgroundColor: c.saved, borderWidth: 2, borderColor: c.page }}>{null}</Said>
          {g.saved ? <Said at={at} from={0.5} style={{ position: 'absolute', width: aw, left, top: high ? 4 : top }}><T size="small" w="s" color={c.saved} numberOfLines={1} style={{ textAlign: 'center' }}>{amount}</T></Said> : null}
          {g.left ? <T size="small" color={c.sub} numberOfLines={1} style={{ position: 'absolute', right: 0, top: 4, width: fw, textAlign: 'right' }}>{full}</T> : null}
          {apart ? <T size="tiny" color={c.sub} numberOfLines={1} style={{ position: 'absolute', left: tx, width: tw, top: TOP + HIGH + 8, textAlign: 'center' }}>{today}</T> : null}
          {day ? <T size="tiny" w="s" color={sooner ? c.saved : c.ink} numberOfLines={1} style={{ position: 'absolute', left: dx, width: dw, top: TOP + HIGH + 8, textAlign: 'center' }}>{day}</T> : null}
        </View>
      ) : null}
    </View>
  );
}

const End = ({ x }: { x: number }) => <View style={{ position: 'absolute', left: x - HERE / 2, top: TOP - HERE / 2 + RING / 2, width: HERE, height: HERE, borderRadius: HERE / 2, backgroundColor: c.page, borderWidth: LINE, borderColor: c.saved }} />;
/** The way there with the tip, drawn by itself when it is tapped. */
function Sooner({ d, x, width, still }: { d: string; x: number; width: number; still: boolean }) {
  const at = useDraw(still);
  return (
    <Reveal at={at} width={width} height={TOP + HIGH + 2}>
      <Svg width={width} height={TOP + HIGH + 2}><Path d={d} stroke={c.saved} strokeWidth={LINE} strokeLinecap="round" strokeDasharray="0.1 7" fill="none" /></Svg>
      <End x={x} />
    </Reveal>
  );
}
