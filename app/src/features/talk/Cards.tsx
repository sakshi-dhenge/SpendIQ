import { router } from 'expo-router';
import { useState, type ReactNode } from 'react';
import { Linking, View } from 'react-native';
import { canTakeBack, takeBack } from '../../ai/agent/undo.ts';
import type { Card, Turn } from '../../ai/agent/types.ts';
import type { AskAnswer, Ledger } from '../../core/ask.ts';
import { rupees } from '../../core/format.ts';
import type { Lang } from '../../core/types.ts';
import { accountCopy } from '../../i18n/accounts.ts';
import { coachCopy } from '../../i18n/coach.ts';
import { knowCopy } from '../../i18n/know.ts';
import { itemText, packText, productName, shoppingCopy } from '../../i18n/shopping.ts';
import { talkCopy } from '../../i18n/talk.ts';
import { waysCopy } from '../../i18n/ways.ts';
import { whereCopy } from '../../i18n/where.ts';
import { useChats } from '../../state/chats.ts';
import { Icon } from '../../ui/Icon.tsx';
import { Chip, COLUMN, Hair, Panel, SavedBadge, T, Tap, Wide } from '../../ui/kit.tsx';
import { Row } from '../../ui/Row.tsx';
import { c, tall } from '../../ui/tokens.ts';
import { Big } from '../Coach.tsx';
import { PlanAnswer } from '../PlanAnswer.tsx';
import { shopPage } from '../shopFacts.ts';
import { doTap } from './tap.ts';
import { leadOf, offersIn, timeOf } from './look.ts';
import { Lines, Listed, linesOf } from './Rows.tsx';
import { Thin } from './Thin.tsx';

type Look = Extract<Card, { is: 'look' }>;
type Shops = Extract<Card, { is: 'shops' }>;

/** The rows under a picture: its parts, its reasons or the payments themselves. */
export function LookRows({ card, ledger, turn, open, onOpen }: { card: Look; ledger: Ledger; turn: Turn; open?: string; onOpen: (key: string | undefined) => void }) {
  const lines = linesOf(card.drawn, card.inside, ledger, timeOf(turn), turn.lang);
  return card.drawn.as === 'list' ? <Listed d={card.drawn} ledger={ledger} /> : <Lines lines={lines} ledger={ledger} lang={turn.lang} open={open} onOpen={onOpen} />;
}

/** What else belongs to the answer: smaller, with its payments in a low strip. `same` is the same money looked at another way. An amount that was already said isn't written again. */
function MoreLook({ card, ledger, turn, same }: { card: Look; ledger: Ledger; turn: Turn; same: boolean }) {
  const [open, setOpen] = useState<string>();
  const now = timeOf(turn);
  const lead = leadOf(card.drawn, ledger, now, turn.lang);
  return (
    <View style={{ gap: 12 }}>
      {lead.amount !== undefined && (same || turn.say.includes(rupees(lead.amount))) ? null : <View><Big small>{lead.text ?? rupees(lead.amount ?? 0)}</Big><T color={c.onSky}>{lead.after}</T></View>}
      {card.drawn.as === 'repeats' ? null : <Thin d={card.drawn} ledger={ledger} now={now} lang={turn.lang} />}
      <LookRows card={card} ledger={ledger} turn={turn} open={open} onOpen={setOpen} />
    </View>
  );
}

const pageName = (to: NonNullable<AskAnswer['open']>, lang: Lang) => (to === '/ways' ? waysCopy[lang].go : to === '/where' ? whereCopy[lang].all : to === '/repeats' ? coachCopy[lang].cards.debit.action : to === '/about' ? knowCopy[lang].title : accountCopy[lang].said.open);

/** The lines of an answer that isn't a picture of payments, and where to do something about it. The amount above them is the page's own. */
export function AnswerLines({ a, lang, still }: { a: AskAnswer; lang: Lang; still: boolean }) {
  if (a.plan) return <PlanAnswer lang={lang} a={a} plan={a.plan} still={still} />;
  if (!a.lines?.length && !a.text && !a.open) return null;
  return (
    <View style={{ gap: 12 }}>
      {a.lines?.length ? <Wide><Panel>{a.lines.map((x, i) => <Point key={x} text={x} first={!i} />)}</Panel></Wide> : null}
      {a.text ? <T color={c.onSky}>{a.text}</T> : null}
      {a.open ? <View style={{ flexDirection: 'row' }}><Chip sky label={pageName(a.open, lang)} onPress={() => router.push(a.open!)} /></View> : null}
    </View>
  );
}

/** "FD: the bank fixes the interest" is a name with a line under it. "Gym: ₹1,200" is a name with its amount. */
function Point({ text, first }: { text: string; first: boolean }) {
  const [, name, rest] = /^([^:：]{2,40})[:：]\s+(.+)$/s.exec(text) ?? [];
  if (!name) return <Row first={first} title={<T>{text}</T>} />;
  return /^[₹\d][^\s]*$/.test(rest) ? <Row first={first} title={name} right={<T w="s" style={COLUMN}>{rest}</T>} /> : <Row first={first} title={name} note={rest} />;
}
export const Points = ({ points }: { points: string[] }) => <Wide><Panel>{points.map((x, i) => <Point key={x} text={x} first={!i} />)}</Panel></Wide>;

/** How thick a shop's bill is drawn. */
const BILL = 8;
const inRupees = (paise: number) => rupees(Math.round(paise / 100));
/** One row for each shop, the cheapest first. The bar is the bill, and its lighter end is what delivery adds. A tap opens it there. */
function Sellers({ card, lang }: { card: Shops; lang: Lang }) {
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
                    <T w={first ? 's' : 'm'}>{o.shop}</T>
                    <T size="small" color={c.sub} numberOfLines={1} style={{ flex: 1 }}>{note}</T>
                    <T w={first ? 's' : 'm'} style={COLUMN}>{price}</T>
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

/** Something that is done, with its way back, or something ready that waits for their own tap at the foot of the page. */
function Done({ card, lang }: { card: Extract<Card, { is: 'done' }>; lang: Lang }) {
  const back = !!card.undone;
  const can = !!card.undo && canTakeBack(card.undo);
  return (
    <Wide>
      <Panel>
        <Row first icon={card.tap || back ? undefined : <SavedBadge />} title={back ? talkCopy[lang].undone : card.line} note={back ? undefined : card.note} act={can ? <Chip label={talkCopy[lang].undo} onPress={() => { if (takeBack(card.undo!)) useChats.getState().undone(card.undo!); }} /> : undefined} />
      </Panel>
    </Wide>
  );
}

/** Where something read on the web comes from. Each opens its page. */
function Sources({ card, lang }: { card: Extract<Card, { is: 'web' }>; lang: Lang }) {
  const sites = [...new Map(card.found.map((x) => [x.site, x])).values()].slice(0, 3);
  return (
    <View style={{ flexDirection: 'row', flexWrap: 'wrap', columnGap: 12, alignItems: 'center', marginVertical: -8 }}>
      <T size="small" color={c.onSky}>{talkCopy[lang].from}</T>
      {sites.map((x) => (
        <Tap key={x.url} accessibilityRole="link" accessibilityLabel={`${x.title}, ${x.site}`} onPress={() => void Linking.openURL(x.url).catch(() => {})} style={{ minHeight: 40, flexDirection: 'row', alignItems: 'center', gap: 4 }}>
          <T size="small" w="s">{x.site}</T><Icon name="open" size={12} color={c.onSky} />
        </Tap>
      ))}
    </View>
  );
}

const keyOf = (x: Card) => (x.is === 'look' ? JSON.stringify(x.drawn.of) : '');
/** Everything under the picture that leads: the other things in the answer, in the order they matter. */
export function Rest({ turn, ledger, still }: { turn: Turn; ledger: Ledger; still: boolean }) {
  const [lead, ...others] = turn.lead ? [undefined, ...turn.cards] : turn.cards;
  const node = (card: Card, leads: boolean): ReactNode => {
    if (card.is === 'look') return leads ? null : <MoreLook card={card} ledger={ledger} turn={turn} same={!!lead && keyOf(lead) === keyOf(card)} />;
    if (card.is === 'answer') {
      const lines = <AnswerLines a={card.a} lang={turn.lang} still={still} />;
      return leads ? lines : <View style={{ gap: 12 }}><View><Big small>{card.a.headline}</Big>{card.a.after ? <T color={c.onSky}>{card.a.after}</T> : null}</View>{lines}</View>;
    }
    if (card.is === 'shops') return <Sellers card={card} lang={turn.lang} />;
    if (card.is === 'done') return <Done card={card} lang={turn.lang} />;
    return null;
  };
  const web = turn.cards.find((x) => x.is === 'web');
  const nodes = [lead, ...others].flatMap((x, i) => { const n = x && node(x, i === 0); return n ? [<View key={x.id}>{n}</View>] : []; });
  return nodes.length || turn.points?.length || web ? (
    <View style={{ gap: 16, paddingTop: 16 }}>
      {turn.points?.length ? <Points points={turn.points} /> : null}
      {nodes}
      {web?.found.length ? <Sources card={web} lang={turn.lang} /> : null}
    </View>
  ) : null;
}

/** What they can do next, over the microphone: what is ready for their tap first, then what they may want to ask. */
export function Next({ turn, onAsk }: { turn: Turn; onAsk: (q: string) => void }) {
  const say = talkCopy[turn.lang];
  const ready = turn.cards.flatMap((x) => (x.is === 'done' && x.tap ? [x.tap] : [])).slice(0, 1);
  const next = (turn.next ?? []).slice(0, 2 - ready.length);
  if (!ready.length && !next.length) return null;
  return (
    <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
      {ready.map((x) => <Chip key="ready" on label={x.do === 'open' ? x.label : say.tap[x.do]} onPress={() => doTap(x)} />)}
      {next.map((q) => <Chip key={q} label={q} onPress={() => onAsk(q)} />)}
    </View>
  );
}
