import { memo, useMemo, useState } from 'react';
import { View } from 'react-native';
import Svg, { Path } from 'react-native-svg';
import type { Ledger } from '../../core/ask.ts';
import type { PlacedMark, Tone } from '../../core/marks.ts';
import type { Drawn } from '../../core/screen.ts';
import type { Lang } from '../../core/types.ts';
import { c } from '../../ui/tokens.ts';
import { paintingOf, thinned } from './picture.ts';

const TALL = 28;
const CORNER = 2;
const OPACITY: Record<Tone, number> = { answer: 1, near: 0.55, rest: 0.82 };

const block = ({ x, y, w, h }: PlacedMark) => {
  const r = Math.min(CORNER, w / 2, h / 2);
  return `M${x + r} ${y}h${w - 2 * r}a${r} ${r} 0 0 1 ${r} ${r}v${h - 2 * r}a${r} ${r} 0 0 1 ${-r} ${r}h${2 * r - w}a${r} ${r} 0 0 1 ${-r} ${-r}v${2 * r - h}a${r} ${r} 0 0 1 ${r} ${-r}z`;
};

/** The payments of an earlier answer, low and at rest. One drawing for all of them, so a long conversation stays light. */
export const Thin = memo(function Thin({ d, ledger, now, lang }: { d: Drawn; ledger: Ledger; now: Date; lang: Lang }) {
  const [width, setWidth] = useState(0);
  const drawn = useMemo(() => {
    const painting = paintingOf(d, ledger, now, lang);
    if (!painting || !width) return undefined;
    const { marks, height } = thinned(painting.picture, { width, height: TALL });
    const by = new Map<string, PlacedMark[]>();
    for (const m of marks) { const k = `${m.tone}${m.soft ? '-soft' : ''}`; by.set(k, [...(by.get(k) ?? []), m]); }
    return { height, paths: [...by.values()].map((ms) => ({ d: ms.map(block).join(''), fill: ms[0].tone === 'rest' ? c.page : painting.colour, opacity: OPACITY[ms[0].tone] * (ms[0].soft ? 0.55 : 1) })) };
  }, [d, ledger, +now, lang, width]);
  return (
    <View accessible={false} importantForAccessibility="no-hide-descendants" aria-hidden onLayout={(e) => setWidth(e.nativeEvent.layout.width)} style={{ height: drawn?.height ?? TALL }}>
      {drawn ? <Svg width={width} height={drawn.height}>{drawn.paths.map((p, i) => <Path key={i} {...p} />)}</Svg> : null}
    </View>
  );
});
