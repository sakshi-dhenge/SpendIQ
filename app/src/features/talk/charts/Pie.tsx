import { useState } from 'react';
import { View } from 'react-native';
import Svg, { Path } from 'react-native-svg';
import type { Ledger } from '../../../core/ask.ts';
import type { Lang } from '../../../core/types.ts';
import { talkCopy } from '../../../i18n/talk.ts';
import { COLUMN, feedback, T, Tap } from '../../../ui/kit.tsx';
import { c } from '../../../ui/tokens.ts';
import type { Chart } from '../chart.ts';
import { Picked, Said, Swatch, useDraw } from '../draw.tsx';

const RING = { size: 136, thick: 24 };
/** The least a slice takes, so the smallest can be seen and hit, and the gap between two, in turns of the ring. */
const LEAST = 0.012;
const GAP = 2 / (Math.PI * (RING.size - RING.thick));
/** For parts with no colour of their own, the largest first. Beside a colour they start lighter, so that it leads. */
const greys = (lead: boolean) => [...(lead ? [] : [c.ink]), c.sub, c.faint, c.step, c.step, c.step];

/** One amount cut into a few slices, flat. Their names and shares stand beside them, and the whole amount in the middle until a slice is touched. */
export function Pie({ chart: f, ledger, lang, still }: { chart: Extract<Chart, { is: 'pie' }>; ledger: Ledger; lang: Lang; still: boolean }) {
  const at = useDraw(still);
  const [key, setKey] = useState<string>();
  const all = f.slices.reduce((n, x) => n + x.size, 0);
  const own = (x: (typeof f.slices)[number]) => (x.rest || x.colour === c.step || x.colour === c.faint ? undefined : x.colour);
  const grey = greys(f.slices.some(own));
  let plain = 0;
  let from = 0;
  const taken = f.slices.map((x) => Math.max(LEAST, x.size / Math.max(1, all)));
  const whole = taken.reduce((n, x) => n + x, 0);
  const shares = sharesOf(f.slices.map((x) => x.size));
  const slices = f.slices.map((x, i) => { const start = from; from += taken[i] / whole; return { ...x, start, end: from, colour: x.rest ? c.track : own(x) ?? grey[plain++], share: shares[i] }; });
  const on = slices.find((x) => x.key === key);
  const pick = (k: string) => { feedback('tick'); setKey(k === key ? undefined : k); };
  return (
    <View>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 16, paddingTop: 4, paddingBottom: 12 }}>
        <Said at={at} from={0} touch style={{ width: RING.size, height: RING.size }}>
          <Svg width={RING.size} height={RING.size}>
            {slices.map((x) => <Path key={x.key} d={arc(x.start + GAP / 2, x.end - GAP / 2)} stroke={x.colour} strokeWidth={RING.thick} fill="none" opacity={!on || on === x ? 1 : 0.3} onPress={() => pick(x.key)} />)}
          </Svg>
          <View pointerEvents="none" style={{ position: 'absolute', top: 0, bottom: 0, left: RING.thick, right: RING.thick, alignItems: 'center', justifyContent: 'center' }}>
            <T w="s" numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.7} style={COLUMN}>{on ? on.right : f.all}</T>
          </View>
        </Said>
        <View style={{ flex: 1 }}>
          {slices.map((x) => (
            <Tap key={x.key} accessibilityLabel={`${x.name}, ${x.share}%, ${x.right}`} accessibilityState={{ selected: on === x }} onPress={() => pick(x.key)} hitSlop={{ top: 2, bottom: 2 }} style={{ minHeight: slices.length > 4 ? 32 : 40, flexDirection: 'row', alignItems: 'center', gap: 8, opacity: !on || on === x ? 1 : 0.55 }}>
              <Swatch colour={x.colour} />
              <T size="small" w={on === x ? 's' : 'm'} numberOfLines={1} style={{ flex: 1 }}>{x.name}</T>
              <T size="small" w="s" style={COLUMN}>{`${x.share}%`}</T>
            </Tap>
          ))}
        </View>
      </View>
      {on ? <Picked key={on.key} name={on.name} note={on.ids.length ? talkCopy[lang].payments(on.ids.length) : undefined} ids={on.ids} ledger={ledger} lang={lang} /> : null}
    </View>
  );
}

/** Whole percents that add up to 100: those cut off most are rounded up first. */
function sharesOf(sizes: number[]) {
  const all = Math.max(1, sizes.reduce((n, x) => n + x, 0));
  const exact = sizes.map((x) => (100 * x) / all);
  const out = exact.map(Math.floor);
  const order = exact.map((x, i) => [x - out[i], i]).sort((a, b) => b[0] - a[0]);
  for (let k = 0, left = 100 - out.reduce((n, x) => n + x, 0); k < left && k < order.length; k++) out[order[k][1]]++;
  return out;
}
/** A piece of the ring, clockwise from the top. */
function arc(from: number, to: number) {
  const [mid, r] = [RING.size / 2, (RING.size - RING.thick) / 2];
  const spot = (turn: number) => { const a = 2 * Math.PI * (turn - 0.25); return `${(mid + r * Math.cos(a)).toFixed(2)} ${(mid + r * Math.sin(a)).toFixed(2)}`; };
  return `M${spot(from)}A${r} ${r} 0 ${to - from > 0.5 ? 1 : 0} 1 ${spot(Math.min(to, from + 0.9999))}`;
}
