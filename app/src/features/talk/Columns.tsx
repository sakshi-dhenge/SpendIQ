import { useState } from 'react';
import { View } from 'react-native';
import type { Ledger } from '../../core/ask.ts';
import type { Lang } from '../../core/types.ts';
import { pictureCopy } from '../../i18n/pictures.ts';
import { talkCopy } from '../../i18n/talk.ts';
import { feedback, Panel, T, Tap } from '../../ui/kit.tsx';
import { c, radius, RING } from '../../ui/tokens.ts';
import { Drawn, hidden, Picked, Said, Title, turnOf, useDraw } from './draw.tsx';
import type { Figure } from './figure.ts';

/** The tallest column, the widest one, and the line its amount stands on. */
const HIGH = 104;
const WIDE = 36;
const LABEL = 20;

/** A few steps of time side by side. The tallest is the answer, so it is dark and says its amount, until another is touched. */
export function Columns({ figure: f, ledger, lang, still }: { figure: Extract<Figure, { is: 'columns' }>; ledger: Ledger; lang: Lang; still: boolean }) {
  const at = useDraw(still);
  const [i, setI] = useState(f.top);
  const on = f.columns[i];
  const high = (n: number) => (HIGH * Math.min(n, f.most)) / Math.max(1, f.most);
  const n = f.columns.length;
  const cut = on.size > f.most;
  /** Where the amount stands: over the column, over what may still come, and never on the line of the usual. */
  const tip = Math.max(high(on.size), on.soft && !cut ? Math.max(high(on.soft), high(on.size) + 8) : 0);
  const usual = f.usual && { ...f.usual, up: high(f.usual.size) };
  return (
    <Panel>
      <View style={{ paddingTop: 12, paddingBottom: 12, gap: 8 }}>
        <Title>{f.title}</Title>
        {f.usual ? (
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
            <Dashes width={24} />
            <T size="small" color={c.sub}>{f.usual.text}</T>
          </View>
        ) : null}
        <View style={{ height: HIGH + LABEL + 4 }}>
          <View style={{ position: 'absolute', left: 0, right: 0, bottom: 0, height: RING, backgroundColor: c.edge }} />
          <View style={{ flex: 1, flexDirection: 'row' }}>
            {f.columns.map((x, j) => (
              <Tap key={x.key} disabled={!x.size} accessibilityLabel={[x.name, x.right, x.size > f.most && pictureCopy[lang].cut].filter(Boolean).join(', ')} accessibilityState={{ selected: j === i }} onPress={() => { feedback('tick'); setI(j); }} style={{ flex: 1, alignItems: 'center', justifyContent: 'flex-end' }}>
                <Drawn at={at} turn={turnOf(j, n)} out="bottom" style={{ width: '72%', maxWidth: WIDE }}>
                  {x.soft && x.size <= f.most ? <View style={{ position: 'absolute', bottom: 0, left: 0, right: 0, height: Math.max(high(x.soft), high(x.size) + 8), borderRadius: radius.mark / 2, borderWidth: RING, borderStyle: 'dashed', borderColor: c.faint }} /> : null}
                  {x.size > f.most ? <View style={{ height: 8, marginBottom: 4, borderRadius: radius.mark / 4, backgroundColor: j === i ? c.ink : c.step }} /> : null}
                  <View style={{ height: x.size ? Math.max(4, high(x.size) - (x.size > f.most ? 12 : 0)) : 0, borderTopLeftRadius: radius.mark / 2, borderTopRightRadius: radius.mark / 2, backgroundColor: j === i ? c.ink : c.step }} />
                </Drawn>
              </Tap>
            ))}
          </View>
          {usual ? <Said at={at} from={0.7} style={{ position: 'absolute', left: 0, right: 0, bottom: usual.up }}><Dashes /></Said> : null}
          <Said at={at} from={0.6} style={{ position: 'absolute', bottom: (usual && usual.up > tip && usual.up - tip < LABEL + 4 ? usual.up : tip) + 4, ...(i < n / 2 ? { left: `${(100 * i) / n}%` } : { right: `${(100 * (n - 1 - i)) / n}%` }), minWidth: `${100 / n}%` }}>
            <T size="small" w="s" numberOfLines={1} style={{ textAlign: 'center' }}>{on.right}</T>
          </Said>
        </View>
        <View {...hidden} style={{ flexDirection: 'row' }}>
          {f.columns.map((x, j) => <T key={x.key} size="tiny" w={j === i ? 's' : 'r'} color={j === i ? c.ink : c.sub} numberOfLines={1} style={{ flex: 1, textAlign: 'center' }}>{x.short}</T>)}
        </View>
      </View>
      <Picked key={on.key} name={on.name} note={cut ? pictureCopy[lang].cut : on.soft ? talkCopy[lang].soFar(talkCopy[lang].payments(on.ids.length)) : talkCopy[lang].payments(on.ids.length)} ids={on.ids} ledger={ledger} lang={lang} />
    </Panel>
  );
}

/** The usual amount: a quiet dashed line, across the columns and in front of its words. */
const Dashes = ({ width }: { width?: number }) => (
  <View style={{ width: width ?? '100%', height: RING, overflow: 'hidden', flexDirection: 'row', gap: 4 }}>{Array.from({ length: width ? 3 : 60 }, (_, i) => <View key={i} style={{ width: 6, height: RING, backgroundColor: c.sub }} />)}</View>
);
