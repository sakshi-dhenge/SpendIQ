import { useEffect, useRef, useState } from 'react';
import { View } from 'react-native';
import { bookOf } from '../../core/book.ts';
import { saidInLetters } from '../../ai/agent/letters.ts';
import type { BarPart, Ledger } from '../../core/ask.ts';
import { rupees } from '../../core/format.ts';
import type { Lang } from '../../core/types.ts';
import { talkCopy } from '../../i18n/talk.ts';
import { feedback, Hair, Panel, T, Tap, useReducedMotion, Wide } from '../../ui/kit.tsx';
import { Row } from '../../ui/Row.tsx';
import { c, radius, RING, tall } from '../../ui/tokens.ts';
import { Glide, Turn as Arrow, Unfold } from '../../ui/Unfold.tsx';
import { SpendRow } from '../SpendRow.tsx';
import type { Chart, Way } from './chart.ts';
import { Bars } from './charts/Bars.tsx';
import { Lines } from './charts/Lines.tsx';
import { Pie } from './charts/Pie.tsx';
import { Table } from './charts/Table.tsx';
import { Another, Ways } from './charts/Ways.tsx';
import { Climb } from './Climb.tsx';
import { BAR, Drawn, ends, Named, Said, Title, turnOf, useDraw, Worth } from './draw.tsx';
import { SHOWN, type Figure } from './figure.ts';
import { LineRows, Payments } from './Rows.tsx';
import { Coming, Days } from './Weeks.tsx';

type Of<K extends Figure['is']> = { figure: Extract<Figure, { is: K }>; ledger: Ledger; lang: Lang; still: boolean };

/** Where it went: one bar for all of it, and a row for each part with the largest one set large. A touch on a part opens its row. */
function Whole({ figure: f, ledger, lang, still }: Of<'whole'>) {
  const at = useDraw(still);
  const [open, setOpen] = useState<string>();
  return (
    <View>
      <Drawn at={at} turn={[0, 1]} out="left" style={{ flexDirection: 'row', gap: 2 }}>
        {f.parts.map((x, i) => (
          <Tap key={x.key} accessibilityLabel={`${f.lines[i].title}, ${f.lines[i].right}`} accessibilityState={{ expanded: open === x.key }} onPress={() => setOpen(open === x.key ? undefined : x.key)} style={{ flexGrow: x.size, flexBasis: 0, minWidth: 4, paddingTop: 16, paddingBottom: 8 }}>
            <View style={{ height: BAR, ...ends(i, f.parts.length), backgroundColor: x.colour }} />
          </Tap>
        ))}
      </Drawn>
      <LineRows first lines={f.lines} ledger={ledger} lang={lang} open={open} onOpen={setOpen} colours={f.parts.map((x) => x.colour)} best={f.share} />
    </View>
  );
}

/** How much of a card the names of the steps get. The bars share one scale beside them. */
const NAMES = '40%';
const STEP = 8;
/** Last month's amount, everything that went up or down after it, and this month's. Each bar begins where the one before it ended. */
function Steps({ figure: f, ledger, lang, still }: Of<'steps'>) {
  const at = useDraw(still);
  const [open, setOpen] = useState<string>();
  const n = f.steps.length;
  const percent = (x: number) => (100 * x) / f.most;
  return (
    <View>
      {f.steps.map((x, i) => {
        const [from, to] = [Math.min(x.from, x.to), Math.max(x.from, x.to)];
        const whole = x.is === 'before' || x.is === 'now';
        return (
          <View key={`${x.is}${x.key}`}>
            {whole && i ? <Hair /> : null}
            <Tap disabled={!x.ids.length} accessibilityLabel={`${x.name}, ${x.right}`} accessibilityState={{ expanded: open === x.key }} onPress={() => setOpen(open === x.key ? undefined : x.key)} style={{ flexDirection: 'row', alignItems: 'stretch', gap: 12, minHeight: 44 }}>
              <View style={{ width: NAMES, justifyContent: 'center', paddingVertical: 4 }}>
                <T size="small" color={c.sub} numberOfLines={2}>{x.name}</T>
                <T size={x.is === 'now' ? 'big' : 'small'} w={x.is === 'before' ? 'm' : 's'} color={x.is === 'less' ? c.saved : x.is === 'more' ? c.low : x.is === 'now' ? c.ink : c.sub}>{x.right}</T>
              </View>
              <View style={{ flex: 1 }}>
                {i < n - 1 && open !== x.key ? <Said at={at} from={turnOf(i, n)[1] - 0.1} style={{ position: 'absolute', left: `${percent(x.to)}%`, marginLeft: -RING, top: '50%', height: '100%', width: RING }}><View style={{ flex: 1, backgroundColor: c.edge }} /></Said> : null}
                <View style={{ flex: 1, justifyContent: 'center' }}>
                  <View style={{ marginLeft: `${percent(from)}%`, width: `${Math.max(1.5, percent(to - from))}%`, height: whole ? BAR : STEP }}>
                    <Drawn at={at} turn={turnOf(i, n)} out={x.is === 'less' ? 'right' : 'left'} style={{ flex: 1, borderRadius: radius.mark / (whole ? 2 : 4), backgroundColor: x.is === 'before' ? c.step : x.is === 'less' ? c.saved : x.is === 'more' ? c.fast : c.ink }} />
                  </View>
                </View>
              </View>
              <View style={{ width: 16, justifyContent: 'center' }}>{x.ids.length ? <Arrow open={open === x.key} /> : null}</View>
            </Tap>
            {x.ids.length ? <Unfold open={open === x.key}><View style={{ paddingBottom: 12 }}><Payments ids={x.ids} l={ledger} lang={lang} /></View></Unfold> : null}
          </View>
        );
      })}
    </View>
  );
}

/** Two amounts on one scale. What the larger one has more is its own dark piece, with its amount under it. */
function Pair({ figure: f, ledger, lang, still }: Of<'pair'>) {
  const at = useDraw(still);
  const [open, setOpen] = useState<string>();
  const most = Math.max(1, ...f.sides.map((x) => x.size));
  return (
    <View>
      {f.sides.map((x, i) => {
        const more = f.more?.at === i ? f.more : undefined;
        return (
          <View key={x.key}>
            {i ? <Hair /> : null}
            <Tap disabled={!x.ids.length} accessibilityLabel={[x.name, x.right, more?.text].filter(Boolean).join(', ')} accessibilityState={{ expanded: open === x.key }} onPress={() => setOpen(open === x.key ? undefined : x.key)} style={{ paddingVertical: 8, gap: 4 }}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
                <View style={{ flex: 1 }}><Named first={!i}>{x.name}</Named></View><Worth first={!i}>{x.right}</Worth>
                {x.ids.length ? <Arrow open={open === x.key} /> : <View style={{ width: 16 }} />}
              </View>
              <Drawn at={at} turn={turnOf(i, 2)} out="left" style={{ width: `${Math.max(1, (100 * x.size) / most)}%`, height: BAR, flexDirection: 'row', gap: 2 }}>
                {x.size ? <View style={{ flexGrow: x.size - (more?.size ?? 0), flexBasis: 0, borderRadius: radius.mark / 2, backgroundColor: c.step }} /> : null}
                {more ? <View style={{ flexGrow: more.size, flexBasis: 0, minWidth: 4, borderRadius: radius.mark / 2, backgroundColor: c.ink }} /> : null}
              </Drawn>
              {more ? <Said at={at} from={0.6}><T size="small" w="s" style={{ textAlign: 'right' }}>{more.text}</T></Said> : null}
            </Tap>
            {x.ids.length ? <Unfold open={open === x.key}><View style={{ paddingBottom: 12 }}><Payments ids={x.ids} l={ledger} lang={lang} /></View></Unfold> : null}
          </View>
        );
      })}
    </View>
  );
}

const fillOf = (is: BarPart['is']) => ({ gone: c.ink, kept: c.step, left: c.track, low: c.fast, over: c.over, saved: c.saved })[is];
const wordOf = (is: BarPart['is']) => ({ gone: c.ink, kept: c.sub, left: c.sub, low: c.low, over: c.over, saved: c.saved })[is];
/** One whole in named parts. What they would add to the goal is the light green of a plan. Each part is named under its own end of the bar. `slabs` are the pieces a part is drawn as, when it holds several budgets. */
export function Bar({ title, parts, slabs, still }: { title?: string; parts: BarPart[]; slabs?: { size: number; colour: string }[]; still: boolean }) {
  const at = useDraw(still);
  const drawn = (slabs ?? parts.map((x) => ({ size: x.size, colour: x.is === 'kept' && parts[0].is === 'saved' ? c.plan : fillOf(x.is) }))).filter((x) => x.size > 0);
  return (
    <View accessible accessibilityLabel={[title, ...parts.map((x) => x.text)].filter(Boolean).join(', ')} style={{ gap: 12 }}>
      {title ? <Title>{title}</Title> : null}
      <View style={{ gap: 8 }}>
        <Drawn at={at} turn={[0, 1]} out="left" style={{ flexDirection: 'row', height: BAR, gap: 2 }}>{drawn.map((x, i) => <View key={i} style={{ flexGrow: x.size, flexBasis: 0, minWidth: 4, ...ends(i, drawn.length), backgroundColor: x.colour }} />)}</Drawn>
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', gap: 12 }}>
          {parts.map((x, i) => {
            const amount = rupees(x.size);
            const align = !i ? 'left' : i === parts.length - 1 ? 'right' : 'center';
            return (
              <View key={x.text} style={{ flexShrink: 1 }}>
                <T w="s" color={wordOf(x.is)} style={{ textAlign: align }}>{x.text.includes(amount) ? amount : x.text}</T>
                {x.text.includes(amount) ? <T size="small" color={c.sub} style={{ textAlign: align }}>{x.text.replace(amount, '').trim()}</T> : null}
              </View>
            );
          })}
        </View>
      </View>
    </View>
  );
}

/** "All 50 payments", in the language and the letters of the answer. */
const allOf = (n: number, lang: Lang, letters?: Lang) => (letters ? saidInLetters(talkCopy[letters].all(n), letters) : talkCopy[lang].all(n));
function Few({ ids, ledger, lang, letters, onAll }: { ids: string[]; ledger: Ledger; lang: Lang; letters?: Lang; onAll: () => void }) {
  const { byId } = bookOf(ledger.spends);
  const rows = ids.flatMap((id) => byId.get(id)?.s ?? []);
  // One more than fits is shown too, rather than a row that says there is one more.
  const shown = rows.length <= SHOWN + 1 ? rows : rows.slice(0, SHOWN);
  return (
    <View>
      {shown.map((s, i) => <SpendRow key={s.id} s={s} category={ledger.categories.find((x) => x.id === s.categoryId)} withDate first={!i} />)}
      {shown.length < rows.length ? <Row compact title={<T w="m">{allOf(rows.length, lang, letters)}</T>} onPress={onAll} /> : null}
    </View>
  );
}
function Rows({ figure: f, ledger, lang }: Of<'rows'>) {
  const [open, setOpen] = useState<string>();
  return <LineRows first lines={f.lines} ledger={ledger} lang={lang} open={open} onOpen={setOpen} />;
}

type Rest = { ledger: Ledger; lang: Lang; /** His words are in this language, in English letters. */ letters?: Lang; still: boolean };
function draws(f: Figure | Chart, rest: Rest, onAll: () => void) {
  switch (f.is) {
    case 'bars': return <Bars chart={f} {...rest} />;
    case 'columns': return <Bars chart={{ is: 'bars', title: f.title, lie: false, bars: f.columns, mark: f.top, most: f.most, colour: f.colour, usual: f.usual }} {...rest} />;
    case 'lines': return <Lines chart={f} {...rest} />;
    case 'table': return <Table chart={f} {...rest} />;
    case 'pie': return <Pie chart={f} {...rest} />;
    case 'climb': return <Climb figure={f} {...rest} />;
    case 'days': return <Days figure={f} {...rest} />;
    case 'steps': return <Steps figure={f} {...rest} />;
    case 'pair': return <Pair figure={f} {...rest} />;
    case 'whole': return <Whole figure={f} {...rest} />;
    case 'coming': return <Coming figure={f} {...rest} />;
    case 'bar': return <View style={{ paddingBottom: 12 }}><Bar parts={f.parts} still={rest.still} /></View>;
    case 'rows': return <Rows figure={f} {...rest} />;
    case 'payments': return <Few ids={f.ids} ledger={rest.ledger} lang={rest.lang} letters={rest.letters} onAll={onAll} />;
  }
}

/**
 * Any picture of `figure.ts` or `chart.ts`, on a card with what it found on top, unless his words have said that. At its foot
 * is the way to see the same money another way: a tap changes the picture in its place.
 */
export function FigureView({ figure: f, ways, way, onWay, onAll, still, ledger, lang, letters, told = '' }: Rest & { figure: Figure | Chart; /** What he said over it. */ told?: string; /** With the one on show, always in the same order. */ ways?: Way[]; way?: string; onWay?: (key: string) => void; onAll: () => void }) {
  const reduced = useReducedMotion();
  const [choosing, setChoosing] = useState(false);
  /** While they choose, a smaller picture keeps the room of the tallest one, so the choices stay under the finger. */
  const [tallest, setTallest] = useState(0);
  const at = ways?.findIndex((x) => x.key === way) ?? -1;
  const was = useRef(at);
  const from = was.current;
  useEffect(() => { was.current = at; }, [at]);
  /** Another picture than it came with, so it is new again and draws itself. */
  const [first] = useState(way);
  const live = way !== first;
  const many = !!ways && ways.length > 1 && !!onWay;
  const few = ways?.length === 2;
  const next = ways ? (at + 1) % ways.length : 0;
  const another = () => {
    if (few || !choosing) { feedback('tick'); onWay?.(ways![next].key); }
    if (!few) setChoosing(!choosing);
  };
  if (f.is === 'payments' && !f.ids.some((id) => bookOf(ledger.spends).byId.has(id))) return null;
  // "Food took the most" goes when his words have named it. Any other finding is news.
  const most = f.is === 'whole' ? f.lines[0].title : f.is === 'bars' && !f.sides ? f.bars[f.mark]?.name : f.is === 'columns' ? f.columns[f.top]?.name : undefined;
  // A language may bend the name, and the share is written the same in all of them.
  const title = (most && told.toLowerCase().includes(most.toLowerCase())) || (f.is === 'whole' && told.includes(f.share)) ? undefined : 'title' in f ? f.title : many ? allOf((f.is === 'payments' ? f.ids : f.lines.flatMap((x) => x.ids)).length, lang, letters) : undefined;
  return (
    <Wide>
      <Panel>
        {title ? (
          <View style={{ flexDirection: 'row', alignItems: 'flex-start', gap: 12, paddingTop: 8, paddingBottom: 4 }}>
            <View style={{ flex: 1 }}><Title>{title}</Title></View>
          </View>
        ) : null}
        <View style={{ minHeight: choosing ? tallest : undefined, paddingTop: title || !['bars', 'columns', 'lines', 'pie', 'days', 'climb'].includes(f.is) ? 0 : 12 }}>
          <View onLayout={(e) => { const { height } = e.nativeEvent.layout; setTallest((was) => Math.max(was, height)); }}><Glide at={way ?? f.is} way={at < from ? -1 : 1}>{draws(f, { ledger, lang, letters, still: reduced || (still && !live) }, onAll)}</Glide></View>
        </View>
        {many ? <View style={{ justifyContent: 'center' }}><Another form={ways[few ? next : Math.max(0, at)].form} open={few ? undefined : choosing} onPress={another} lang={lang} /></View> : null}
        {many && !few ? <Unfold open={choosing}><View style={{ paddingTop: 4, paddingBottom: 12 }}><Ways ways={ways} at={at} onPick={(i) => onWay(ways[i].key)} lang={lang} /></View></Unfold> : null}
      </Panel>
    </Wide>
  );
}
