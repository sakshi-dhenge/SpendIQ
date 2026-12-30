import { router, type Href } from 'expo-router';
import { memo, useEffect, useMemo, useState, type ReactNode } from 'react';
import { Linking, useWindowDimensions, View } from 'react-native';
import Animated, { LinearTransition } from 'react-native-reanimated';
import { blocksOf, ledBy, plainOf, rowOf, type Block, type Line } from '../../ai/agent/words.ts';
import { saidInLetters } from '../../ai/agent/letters.ts';
import { canTakeBack, takeBack } from '../../ai/agent/undo.ts';
import type { Card, Turn } from '../../ai/agent/types.ts';
import type { AskAnswer, Ledger } from '../../core/ask.ts';
import type { Category, Lang } from '../../core/types.ts';
import { accountCopy } from '../../i18n/accounts.ts';
import { coachCopy } from '../../i18n/coach.ts';
import { coach } from '../../services/coach.ts';
import { homeCopy } from '../../i18n/home.ts';
import { knowCopy } from '../../i18n/know.ts';
import { itemText, packText, productName, shoppingCopy } from '../../i18n/shopping.ts';
import { talkCopy } from '../../i18n/talk.ts';
import { waysCopy } from '../../i18n/ways.ts';
import { categoryWords } from '../../i18n/words.ts';
import { whereCopy } from '../../i18n/where.ts';
import { rupees } from '../../core/format.ts';
import { useAI } from '../../state/ai.ts';
import { useChats } from '../../state/chats.ts';
import { Icon } from '../../ui/Icon.tsx';
import { Button, CategoryBadge, Chip, Dot, Hair, lifted, Panel, SavedBadge, T, Tap, Wide, type Words } from '../../ui/kit.tsx';
import { Rise } from '../../ui/night.tsx';
import { SplitCard, type SplitDrawn } from './SplitCard.tsx';
import { Voice } from './Voice.tsx';
import { Row } from '../../ui/Row.tsx';
import { c, PAD, radius, tall, TEXT } from '../../ui/tokens.ts';
import { Unfold } from '../../ui/Unfold.tsx';
import { shopPage } from '../shopFacts.ts';
import { FigureView } from './Figure.tsx';
import { Fold, Named, wide, Worth } from './draw.tsx';
import { changedTo, shownOf } from './figure.ts';
import { leadOf } from './lead.ts';
import { offersIn, timeOf } from './look.ts';
import { MonthCard } from './MonthCard.tsx';
import { PlanCard } from './PlanCard.tsx';
import { WhatIfCard } from './WhatIfCard.tsx';
import { proofOf, sitesOf } from './proof.ts';
import { doTap } from './tap.ts';

/** A first sentence up to this long is set larger, because it is the answer. */
const LEAD = 130;
/** An amount longer than this is set a step smaller, so it stays on one line. */
const WIDEST = 10;
/** The reason under it is shown in whole paragraphs, up to about this many lines. What is more waits. */
const LINES = 6;
/** His words come one after another, all of them within this many steps. */
const PACE = { ms: 40, steps: 26 };
const count = (text: string) => text.match(/\S+/g)?.length ?? 0;
/** How many of `all` words are there by now. */
function useComing(all: number, still: boolean) {
  const [n, setN] = useState(still ? Infinity : 0);
  useEffect(() => {
    if (n >= all) return undefined;
    const timer = setTimeout(() => setN(n + Math.max(1, Math.ceil(all / PACE.steps))), PACE.ms);
    return () => clearTimeout(timer);
  }, [n, all]);
  return n >= all ? Infinity : n;
}

/** What they asked, on their side of the page and in the blue of the sky. The one corner that isn't round points at them. */
export const Bubble = ({ children, spoken }: { children: string; spoken?: boolean }) => (
  <Wide>
    <View accessibilityRole="header" style={{ alignSelf: 'flex-end', maxWidth: '86%', flexDirection: 'row', gap: 8, marginBottom: 8, borderRadius: radius.card, borderBottomRightRadius: radius.mark, backgroundColor: c.mine, paddingHorizontal: PAD, paddingVertical: 8 }}>
      {spoken ? <View style={{ height: 24, justifyContent: 'center' }}><Icon name="mic" size={16} color={c.sub} /></View> : null}
      <T style={{ flexShrink: 1 }}>{children}</T>
    </View>
  </Wide>
);

/** An amount in a sentence stands out a little, so the eye finds it without reading. */
const AMOUNT = /(₹\s?\d+(?:,\d+)*(?:\.\d+)?(?:\s?(?:lakh|crore|लाख|करोड़|कोटी))?)/;
const standing = (text: string): Words[] => text.split(AMOUNT).flatMap((x, i) => (x ? [{ text: x, stands: i % 2 === 1 }] : []));

/** His words in the order they matter: the amount or the sentence that is the answer, then the reason, small and quiet, then lists. An amount in the reason opens what it was made of. */
function Said({ turn, categories, still, quiet, listed, held, onProof }: { turn: Turn; categories: Category[]; still: boolean; /** A card under it leads with the amount, so his words are the quiet line over it. */ quiet: boolean; /** The picture has every line of his list, so the list waits. */ listed: boolean; /** The amounts that stand in the rows of a card under his words. */ held: ReadonlySet<string>; onProof: (card: string) => void }) {
  const [all, setAll] = useState(false);
  const width = Math.min(useWindowDimensions().width, 430) - 2 * TEXT;
  // Ideas, limits and steps with their amounts are easier to compare as rows than inside sentences.
  const parts = useMemo(() => {
    const all: { block: Block; rows?: Line[] }[] = [];
    for (const block of ledBy(blocksOf(turn.say), LEAD)) {
      const row = rowOf(block);
      const before = all.at(-1)?.rows;
      if (row && before) before.push(row);
      else all.push({ block, ...(row && { rows: [row] }) });
    }
    // A card under them that has the same rows can be tapped, so it stays and the list goes, with the line that opens it.
    const list = all.flatMap((x) => x.rows ?? []);
    if (list.length < 2 || !list.every((x) => x.amount && held.has(x.amount))) return all;
    return all.filter((x, i) => !x.rows && !(all[i + 1]?.rows && /[:：]\s*$/.test(x.block.spans.map((s) => s.text).join(''))));
  }, [turn.say, [...held].join()]);
  const linkOf = (text: string) => { const amount = Object.keys(turn.links ?? {}).find((x) => text.includes(x)); return amount && turn.links![amount]; };
  const sizeOf = (b?: Block) => b?.spans.reduce((n, x) => n + x.text.length, 0) ?? 0;
  const first = parts[0]?.block;
  const lead = !quiet && first?.is === 'text' && sizeOf(first) <= LEAD ? leadOf(turn, first.spans) : undefined;
  const textOf = (b: Block) => b.spans.map((x) => x.text).join('');
  // What follows the answer up to the first list. A sentence that opens a list stays with it.
  const reasons = lead ? parts.slice(1, parts.findIndex((x, i) => i > 0 && (x.block.is === 'item' || /[:：]\s*$/.test(textOf(x.block)))) >>> 0) : [];
  // Whole paragraphs only: a sentence cut in the middle is no reason.
  const lines = reasons.map((x) => Math.max(1, Math.ceil((wide(textOf(x.block), 'small') * 16) / 14 / width)));
  const fits = Math.max(1, lines.findIndex((_, i) => lines.slice(0, i + 1).reduce((n, x) => n + x, 0) > LINES) >>> 0);
  const folds = reasons.length > fits;
  const came = useComing(parts.reduce((n, x) => n + (x.rows && x.rows.length > 1 ? 0 : count(textOf(x.block))), 0), still);
  const waits = listed && parts.some((x) => x.block.is === 'item');
  const fold = <Fold label={all ? homeCopy[turn.lang].less : accountCopy[turn.lang].page.more} open={all} onPress={() => setAll(!all)} />;
  let said = 0;
  return (
    <View accessibilityLiveRegion="polite" style={{ gap: 12 }}>
      {parts.map(({ block: b, rows }, i) => {
        if (waits && !all && b.is === 'item') return null;
        const about = rows?.flatMap((r) => categories.find((k) => { const w = categoryWords(turn.lang, k); return [w.name, w.owner].some((x) => r.name.toLowerCase().startsWith(x.toLowerCase())); }) ?? []);
        // A list of budgets wears their pictures, and any other list none, so the rows always line up.
        const budgets = about?.length === rows?.length ? about : undefined;
        if (rows && rows.length > 1) {
          // The first one leads when it is the largest. In any other order it is only the first.
          const sizes = rows.map((r) => Number(r.amount?.replace(/\D/g, '')) || 0);
          const best = sizes[0] > 0 && sizes.every((n) => n <= sizes[0]);
          return (
            <Rise key={i} still={still} wait={240 + i * 90}>
              <Wide style={{ paddingVertical: 4 }}>
                <Panel>
                  {rows.map((r, j) => {
                    const link = r.amount && linkOf(r.amount);
                    const right = r.amount ? <View style={{ alignItems: 'flex-end' }}><Worth first={best && !j}>{r.amount}</Worth>{r.per ? <T size="small" color={c.sub}>{r.per}</T> : null}</View> : undefined;
                    return <Row compact key={j} first={!j} icon={budgets?.[j] && <CategoryBadge icon={budgets[j].icon} />} title={<Named first={best && !j}>{r.name}</Named>} note={r.note} right={right} onPress={link ? () => onProof(link) : undefined} />;
                  })}
                </Panel>
              </Wide>
            </Rise>
          );
        }
        const before = said;
        said += count(textOf(b));
        const shown = came - before;
        if (lead && !i) {
          const { amount, card, tone } = lead;
          const open = card ? { onPress: () => onProof(card) } : undefined;
          return amount ? (
            <View key={i} accessible accessibilityRole="header" accessibilityLabel={textOf(b)} style={{ gap: 4 }}>
              <T selectable size={amount.length > WIDEST ? 'title' : 'lead'} w="s" color={tone === 'saved' ? c.saved : tone === 'over' ? c.over : c.ink} words={[{ text: amount, ...open }]} shown={shown} />
              <T selectable w="m" words={lead.spans} shown={shown - 1} />
            </View>
          ) : <T key={i} selectable accessibilityRole="header" size={lead.long ? 'say' : 'h1'} w="s" words={lead.spans} shown={shown} style={{ marginBottom: -4 }} />;
        }
        const at = reasons.findIndex((x) => x.block === b);
        if (folds && !all && at >= fits) return null;
        const item = b.is === 'item';
        // Weight is for the answer. An amount in the reason still opens what it was made of.
        const words = b.spans.flatMap(({ text, bold }) => { const link = bold && linkOf(text); return link ? [{ text, stands: true, onPress: () => onProof(link) }] : standing(text); });
        return (
          <View key={i}>
            <View style={{ flexDirection: 'row', gap: 12 }}>
              {item ? <View style={{ height: 24, justifyContent: 'center' }}><Dot size={4} /></View> : null}
              <T selectable color={quiet ? c.sub : c.told} words={words} shown={shown} style={{ flexShrink: 1 }} />
            </View>
            {folds && !waits && at === (all ? reasons.length : fits) - 1 ? fold : null}
          </View>
        );
      })}
      {waits ? fold : null}
    </View>
  );
}

const pageName = (to: NonNullable<AskAnswer['open']>, lang: Lang) => (to === '/ways' ? waysCopy[lang].go : to === '/where' ? whereCopy[lang].all : to === '/repeats' ? coachCopy[lang].cards.debit.action : to === '/about' ? knowCopy[lang].title : accountCopy[lang].said.open);

/** "Gym: ₹1,200" is a name with its amount, and "FD: the bank fixes the interest" a name with a line under it. */
function Point({ text, first }: { text: string; first: boolean }) {
  const [, name, rest] = /^([^:：]{2,40})[:：]\s+(.+)$/s.exec(text) ?? [];
  if (!name) return <Row compact first={first} title={<Named>{text}</Named>} />;
  return /^[₹\d][^\s]*$/.test(rest) ? <Row compact first={first} title={<Named>{name}</Named>} right={<Worth>{rest}</Worth>} /> : <Row compact first={first} title={<Named>{name}</Named>} note={rest} />;
}
/** This many ways are on show, and the others wait. */
const BEST = 3;
/** What they could change, the one that keeps the most set large and in green. Why, and its payments, are on the page it opens. */
function WaysCard({ ways: found, lang }: { ways: NonNullable<AskAnswer['ways']>; lang: Lang }) {
  const ways = [...found].sort((a, b) => b.saves - a.saves);
  const [all, setAll] = useState(false);
  const waits = ways.length > BEST + 1 ? ways.length - BEST : 0;
  const row = (w: (typeof ways)[number], i: number) => <Row compact key={w.title} first={!i} label={`${w.title}, ${rupees(w.saves)}. ${w.why}`} title={<Named first={!i}>{w.title}</Named>} right={<Worth first={!i} color={i ? undefined : c.saved}>{rupees(w.saves)}</Worth>} onPress={() => router.push(w.to as Href)} />;
  return (
    <Wide>
      <Panel>
        {ways.slice(0, ways.length - waits).map(row)}
        {waits ? <Unfold open={all}><View>{ways.slice(BEST).map((w, i) => row(w, i + BEST))}</View></Unfold> : null}
        {waits ? <Fold label={all ? homeCopy[lang].less : talkCopy[lang].more(waits)} open={all} onPress={() => setAll(!all)} /> : null}
        <Row compact title={<Named>{waysCopy[lang].choose}</Named>} onPress={() => router.push('/ways')} />
      </Panel>
    </Wide>
  );
}
/** What an answer of the phone holds that his words don't: its rows, a plan to say yes to, and where to do something about it. */
function More({ a, drawn, said, lang, still, ledger, onChange }: { a: AskAnswer; /** Its lines are on the picture. */ drawn: boolean; said: string; lang: Lang; still: boolean; ledger: Ledger; onChange: (a: AskAnswer, say: string) => void }) {
  if (a.whatIf) return <WhatIfCard whatIf={a.whatIf} ledger={ledger} lang={lang} still={still} onChange={(whatIf, say) => onChange({ ...a, whatIf, headline: plainOf(say) }, say)} />;
  if (a.month) return <MonthCard month={a.month} lang={lang} still={still} />;
  if (a.plan) return a.plan.verdict === 'first' ? null : <PlanCard plan={a.plan} lang={lang} />;
  if (a.ways) return <WaysCard ways={a.ways} lang={lang} />;
  const lines = (!drawn && a.lines?.filter((x) => !said.includes(x))) || [];
  if (!lines.length && !a.open) return null;
  return (
    <Wide>
      <Panel>
        {lines.map((x, i) => <Point key={x} text={x} first={!i} />)}
        {a.open ? <Row compact first={!lines.length} {...(a.open.startsWith('/repeats?') ? { title: a.headline, note: a.after } : { title: pageName(a.open, lang) })} onPress={() => router.push(a.open!)} /> : null}
      </Panel>
    </Wide>
  );
}

/** How thick a shop's bill is drawn. */
const BILL = 8;
const inRupees = (paise: number) => rupees(Math.round(paise / 100));
/** One row for each shop, the cheapest first. The bar is the bill, and its lighter end is what delivery adds. A tap opens it there. */
function Sellers({ card, lang }: { card: Extract<Card, { is: 'shops' }>; lang: Lang }) {
  const t = shoppingCopy[lang];
  const offers = offersIn(card).filter((o) => o.goods !== null);
  const best = card.result.recommendation;
  const dearest = Math.max(1, ...offers.map((o) => o.total ?? o.goods!));
  const noteOf = (o: (typeof offers)[number]) => {
    if (o.missing.length) return t.row.missing(t.list(o.missing.map((x) => productName(x, lang))));
    const other = o.lines.find((l) => l.differentPack);
    return other ? t.row.other(packText(other, lang)) : o.fees === null ? t.row.noFees : o.fees ? t.row.fees(Math.round(o.fees / 100)) : t.row.free;
  };
  const query = card.job.items[0]?.query ?? '';
  return (
    <View style={{ gap: 8 }}>
      <Wide>
        <Panel>
          {offers.slice(0, 4).map((o, i) => {
            const cost = o.total ?? o.goods!;
            const price = `${inRupees(cost)}${o.total === null ? '+' : ''}`;
            const note = noteOf(o);
            const first = o === best;
            return (
              <View key={o.shop}>
                {i ? <Hair /> : null}
                <Tap accessibilityRole="link" accessibilityLabel={`${o.shop}, ${price}, ${note}`} onPress={() => void Linking.openURL(shopPage(o.shop, query, o.lines[0]?.link ?? null)).catch(() => {})} style={{ minHeight: tall.row, justifyContent: 'center', paddingVertical: 12, gap: 8 }}>
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                    <T size={first ? 'big' : 'body'} w={first ? 's' : 'r'}>{o.shop}</T>
                    <T size="small" color={c.sub} numberOfLines={1} style={{ flex: 1 }}>{note}</T>
                    <Worth first={first}>{price}</Worth>
                    <Icon name="open" size={16} color={c.faint} />
                  </View>
                  <View style={{ flexDirection: 'row', gap: 2, height: BILL, width: `${(100 * cost) / dearest}%` }}>
                    <View style={{ flex: o.goods!, borderRadius: BILL / 2, backgroundColor: first ? c.ink : c.step }} />
                    {o.fees ? <View style={{ flex: Math.max(o.fees, cost * 0.02), borderRadius: BILL / 2, backgroundColor: first ? c.sub : c.track }} /> : null}
                  </View>
                </Tap>
              </View>
            );
          })}
        </Panel>
      </Wide>
      <T size="small" color={c.onSky}>{[t.list(card.job.items.map((x) => itemText(x, lang))), card.result.origin === 'sample' ? t.sample : t.live].join('. ')}</T>
    </View>
  );
}

/** Something that is done, with its way back. */
function Done({ card, lang }: { card: Extract<Card, { is: 'done' }>; lang: Lang }) {
  const back = !!card.undone;
  const can = !!card.undo && canTakeBack(card.undo);
  return (
    <Wide>
      <Panel>
        <Row compact first icon={card.tap || back ? undefined : <SavedBadge />} title={back ? talkCopy[lang].undone : card.line} note={back ? undefined : card.note} act={can ? <Chip label={talkCopy[lang].undo} onPress={() => { if (takeBack(card.undo!)) useChats.getState().undone(card.undo!); }} /> : undefined} />
      </Panel>
    </Wide>
  );
}

/** What it rests on, in one quiet line. The sheet behind it has every payment, sum and page. */
function Source({ turn, onPress, onAloud }: { turn: Turn; onPress: () => void; onAloud?: () => void }) {
  const say = talkCopy[turn.lang];
  const proof = useMemo(() => proofOf(turn), [turn]);
  const sites = useMemo(() => sitesOf(proof), [proof]);
  const parts = [
    ...(proof.payments.length ? [say.payments(proof.payments.length)] : []), ...(proof.bank ? [say.proof.bank] : []),
    ...sites.slice(0, 2), ...(sites.length > 2 ? [`+${sites.length - 2}`] : []),
  ];
  // The public demo has no server. What Sarvam does with the question is one tap away, under every answer.
  const dry = coach.mode !== 'live' && turn.by === 'phone' && !!turn.heard;
  const off = useAI((x) => !x.on) && turn.by === 'phone' && !!turn.heard && !dry;
  if (!parts.length && turn.by === 'phone' && !dry && !onAloud && !off) return null;
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 44, marginVertical: -12 }}>
      {/* That the phone answered alone is told on the page this opens. Without that page it stands here. */}
      {!parts.length && off ? <T size="small" color={c.sub} style={{ flexShrink: 1 }}>{say.alone}</T> : parts.length || turn.by === 'ai' || dry ? (
        <Tap accessibilityHint={say.how.open} onPress={onPress} style={{ flexShrink: 1, minHeight: 44, flexDirection: 'row', alignItems: 'center', gap: 4 }}>
          <View style={{ flexShrink: 1 }}>
            {parts.length || !dry ? <T size="small" color={c.sub} numberOfLines={2}>{parts.length ? say.proof.from(parts.join(', ')) : say.how.open}</T> : null}
            {dry ? <T size="small" w="m">{say.how.sarvam.open}</T> : null}
          </View>
          <Icon name="next" size={12} color={c.faint} />
        </Tap>
      ) : null}
      <View style={{ flex: 1 }} />
      {onAloud ? <Tap accessibilityLabel={say.aloud} onPress={onAloud} style={{ width: 44, height: 44, alignItems: 'center', justifyContent: 'center', marginRight: -12 }}><Icon name="sound" size={20} color={c.sub} /></Tap> : null}
    </View>
  );
}

/** What they may want to say next, in their words. Each can be read in full. */
const Asks = ({ next, onAsk }: { next: string[]; onAsk: (q: string) => void }) => (
  <Wide style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
    {next.map((q) => (
      <Tap key={q} onPress={() => onAsk(q)} style={{ maxWidth: '100%', minHeight: 44, borderRadius: radius.card, paddingHorizontal: PAD, paddingVertical: 12, justifyContent: 'center', ...lifted('near') }}><T size="small" w="m">{q}</T></Tap>
    ))}
  </Wide>
);

/** A card makes room for his words instead of jumping. */
const MOVES = LinearTransition.springify().damping(20).stiffness(180);
/** What he is looking at, in one line where the answer will begin. */
export const Thinking = ({ line, still }: { line: string; still: boolean }) => (
  <Rise still={still} wait={160}>
    <View accessibilityLiveRegion="polite" style={{ flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 32 }}>
      <View style={{ width: 48 }}><Voice doing="think" count={8} height={24} color={c.ink} still={still} /></View>
      <View style={{ flex: 1 }}><Rise key={line} still={still}><T size="small" color={c.sub} numberOfLines={2}>{line}</T></Rise></View>
    </View>
  </Rise>
);

/** One question and all of its answer: his words, what they rest on as a picture, what to do, and where it came from. */
export const Answer = memo(function Answer({ turn, thinking, ledger, chat, newest, fresh, onAsk, onAloud }: { turn: Turn; /** What he is doing while only the cards are there. His words take this line's place. */ thinking?: string; ledger: Ledger; chat: string; newest: boolean; /** It has only just come, so it arrives piece by piece. */ fresh: boolean; onAsk: (q: string) => void; onAloud?: (turn: Turn) => void }) {
  const { lang } = turn;
  const say = talkCopy[lang];
  const still = !fresh;
  const how = (only?: string) => router.push({ pathname: '/how', params: { chat, turn: turn.id, ...(only && { only }) } });
  const cards = [...turn.cards].sort((a, b) => Number(b.is === 'done') - Number(a.is === 'done'));
  const now = timeOf(turn);
  // "Added ₹240 for auto" has said all there is about one payment, so its row isn't drawn again under it.
  const added = cards.some((x) => x.is === 'done' && x.undo);
  // Worked out once for an answer, and not again while somebody types under it. The colours are in it, so a change of look counts.
  const figures = useMemo(() => { const all = shownOf(cards, ledger, now, turn.letters ?? lang, turn.say); return turn.letters ? new Map([...all].map(([id, x]) => [id, x && saidInLetters(x, turn.letters!)])) : all; }, [turn, ledger, c.page]);
  const held = new Set([...cards.flatMap((x) => (x.is === 'answer' ? x.a.ways ?? [] : [])).map((x) => rupees(x.saves)), ...[...figures.values()].flatMap((x) => (x && 'lines' in x.figure && !('told' in x.figure) ? x.figure.lines.flatMap((y) => ('right' in y ? [y.right] : [])) : []))]);
  const node = (card: Card): ReactNode => {
    if (card.is === 'done') return <Done card={card} lang={lang} />;
    if (card.is === 'shops') return <Sellers card={card} lang={lang} />;
    const change = (now: Card, words: string) => useChats.getState().changed(turn.id, now, words);
    if (card.is === 'look' && card.drawn.as === 'sum' && card.drawn.split) return <SplitCard drawn={card.drawn as SplitDrawn} still={still} lang={lang} onChange={(drawn, words) => change({ ...card, drawn }, words)} />;
    const shown = figures.get(card.id);
    const drawn = shown?.figure;
    const figure = added && drawn?.is === 'payments' && drawn.ids.length === 1 ? undefined : drawn;
    const more = card.is === 'answer' ? <More a={card.a} drawn={drawn?.is === 'coming'} said={turn.say} lang={lang} still={still} ledger={ledger} onChange={(a, words) => change({ ...card, a }, words)} /> : null;
    return figure || more ? <View style={{ gap: 12 }}>{figure ? <FigureView told={turn.say} figure={figure} ledger={ledger} lang={lang} letters={turn.letters} still={still} onAll={() => how(card.id)} ways={shown?.ways ?? []} way={shown?.way} onWay={(way) => change(changedTo(card, way, ledger, now, lang, turn.say), turn.say)} /> : null}{more}</View> : null;
  };
  const ready = cards.flatMap((x) => (x.is === 'done' && x.tap && !x.undone ? [x.tap] : []))[0];
  const words = blocksOf(turn.say).length;
  const next = (newest && turn.next) || [];
  return (
    <View style={{ gap: 16 }}>
      {turn.heard ? <Bubble spoken={!!turn.how?.heard}>{turn.heard}</Bubble> : <T size="small" w="m" color={c.sub}>{say.began}</T>}
      {turn.say ? <Said turn={turn} categories={ledger.categories} still={still} quiet={cards.some((x) => (x.is === 'answer' && !!x.a.whatIf) || (x.is === 'look' && x.drawn.as === 'sum' && !!x.drawn.split))} listed={[...figures.values()].some((x) => x?.figure.is === 'coming' && x.figure.told)} held={held} onProof={how} /> : thinking !== undefined ? <Thinking line={thinking} still={still} /> : null}
      {cards.map((card, i) => { const n = node(card); return n ? <Animated.View key={card.id} layout={still ? undefined : MOVES}><Rise still={still} wait={(words + i) * 90}>{n}</Rise></Animated.View> : null; })}
      {ready ? <Wide><Button icon={ready.do === 'open' ? 'open' : ready.do === 'share' ? 'send' : 'calendar'} label={ready.do === 'open' ? ready.label : say.tap[ready.do]} onPress={() => doTap(ready)} /></Wide> : null}
      {thinking !== undefined ? null : <Rise still={still} wait={(words + cards.length) * 90}><Source turn={turn} onPress={() => how()} onAloud={onAloud && (() => onAloud(turn))} /></Rise>}
      {next.length ? <Rise still={still} wait={(words + cards.length + 1) * 90}><Asks next={next.slice(0, 2)} onAsk={onAsk} /></Rise> : null}
    </View>
  );
});
