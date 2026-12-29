import { router, useFocusEffect, type Href } from 'expo-router';
import { useCallback, useMemo, useRef, useState, type ReactNode } from 'react';
import { ScrollView, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import type { Ledger } from '../../brain/now.ts';
import { allTips, tipsFor } from '../../brain/tips.ts';
import { wayKey, type Way } from '../../brain/ways.ts';
import { read } from '../../core/about.ts';
import { dueDate, longDate, monthName, rupees } from '../../core/format.ts';
import { daysTo, payOffer, type GoalState } from '../../core/goal.ts';
import { keptApart } from '../../core/merchants.ts';
import { categoryState, dayKey, goalId, hasGoal, roomForGoal } from '../../core/money.ts';
import { isFresh, partsOf } from '../../core/moneyNow.ts';
import { nthPayday, paydays } from '../../core/pay.ts';
import type { Goal, Lang } from '../../core/types.ts';
import { Coach } from '../../features/Coach.tsx';
import { Bank, Fill, useMoving } from '../../features/goal/Bank.tsx';
import { GoalLine } from '../../features/goal/Line.tsx';
import { OnSky } from '../../features/OnSky.tsx';
import { putAside } from '../../features/putAside.ts';
import { useGoalStep } from '../../features/start/useGoalStep.tsx';
import { useGoal } from '../../features/useGoal.ts';
import { useStepBack } from '../../features/useStepBack.ts';
import { useRepeatFacts } from '../../features/useRepeatFacts.ts';
import { checkedWords, goalCopy } from '../../i18n/goal.ts';
import { goalBankCopy } from '../../i18n/goalBank.ts';
import { goalPage, goalPageCopy, tipTitle } from '../../i18n/goalPage.ts';
import { payeeName } from '../../i18n/payee.ts';
import { useCopy } from '../../i18n/useCopy.ts';
import { waysCopy, wayWords } from '../../i18n/ways.ts';
import { categoryWords } from '../../i18n/words.ts';
import { GoalPicture } from '../../moment/GoalPicture.tsx';
import { useAbout } from '../../state/about.ts';
import { useDid } from '../../state/did.ts';
import { andBack, forgetDid, justDid } from '../../state/justDid.ts';
import { now, useNow, useStore } from '../../state/store.ts';
import { goalIcon } from '../../ui/goalIcon.ts';
import { Amount, Badge, Button, Cap, Card, COLUMN, feedback, Panel, Round, Section, T, useReducedMotion, Wide } from '../../ui/kit.tsx';
import { Row } from '../../ui/Row.tsx';
import { Screen } from '../../ui/Screen.tsx';
import { c, EDGE, tall, TEXT } from '../../ui/tokens.ts';
import { Unfold } from '../../ui/Unfold.tsx';

export default function GoalScreen() {
  const has = hasGoal(useStore((s) => s.goal));
  const [adding, setAdding] = useState(false);
  const done = useCallback(() => setAdding(false), []);
  if (has && !adding) return <Goals onAdd={() => setAdding(true)} />;
  return <Choose key={String(adding)} done={has ? done : undefined} />;
}

/** No goal yet, or another one, so the page asks for it, the way the first run does. `done` when there is one to go back to. */
function Choose({ done }: { done?: () => void }) {
  const { lang } = useCopy();
  const still = useReducedMotion();
  const book = useAbout((s) => s.book);
  // They may have named it somewhere else without an amount or a date. Then only the missing part is asked.
  const [known] = useState(() => (done ? {} : read(book, ['goal', 'goalWhy'], now()).have));
  const { card: { at, ...card }, page, actions, foot, back } = useGoalStep({ lang, still, today: now, known: { ...known.goal, why: known.goalWhy }, next: (told) => { if (told.length) useAbout.getState().tell(told, 'said'); if (done) goTo(done); } });
  // Back goes through its questions, and out of the first one to their goals. Another tab closes it.
  const goTo = useStepBack(done && (back ?? done));
  useFocusEffect(useCallback(() => done, [done]));
  const inset = useSafeAreaInsets();
  return (
    <OnSky tab>
      <ScrollView keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingTop: Math.max(inset.top, 12) + 24, paddingHorizontal: TEXT, paddingBottom: 24 }}>
        <Coach {...card} at={at} still={still} />
        {page ? <Wide style={{ paddingTop: 24 }}>{page}</Wide> : null}
      </ScrollView>
      <View style={{ paddingHorizontal: EDGE, paddingTop: 8, paddingBottom: 32, gap: 8 }}>
        {actions}
        {done && foot ? <Button kind="soft" label={foot.label} onPress={foot.onPress} /> : null}
      </View>
    </OnSky>
  );
}

const ORDER = ['pay', 'skip', 'left', 'free', 'had'] as const;

/** What the bank holds and where it is, every goal as a row, and what would bring the picked one closer. */
function Goals({ onAdd }: { onAdd: () => void }) {
  const { lang, copy } = useCopy();
  const { goal, profile, categories, pickGoal, setGoal, finishGoal } = useStore();
  const { page: old, did, checked: ask } = goalCopy[lang];
  const [say, bank] = [goalPageCopy[lang], goalBankCopy[lang]];
  const still = useReducedMotion();
  const t = useNow();
  const { l, g, goals, can, money: { free, accounts, promised, wallets } } = useGoal(t);
  const repeats = useRepeatFacts(t);
  const id = goalId(goal);
  const offer = payOffer(l, t, g);
  const next = paydays(l.told ?? [], t).length ? nthPayday(1, l, t) : undefined;
  const page = goalPage(goal, g, { now: t, lang, can, categories, next, offer });
  // With one goal there is nothing to choose, and one that is reached or paused has something to press inside.
  const inRow = page.press?.do === 'finish' || page.press?.do === 'again';
  const [open, setOpen] = useState(goals.length === 1 || inRow ? id : '');
  const [tried, setTried] = useState<string>();
  const ledger = useMemo(() => ({ ...l, ...repeats }) as Ledger, [l, repeats]);
  const mine = page.press?.do === 'aside' && !offer ? allTips(ledger, t).find((x) => x.put) : undefined;
  const { tips, his } = useMemo(() => tipsFor(ledger, t, mine?.id), [ledger, t.getTime(), mine?.id]);
  const tip = tips.find((x) => x.id === tried);
  const amount = offer?.amount ?? mine?.put;
  const stale = accounts.banks.find((b) => !isFresh(b, t));
  const parts = free && !stale ? partsOf(free) : undefined;

  const pick = (x: string) => { if (x !== id) { forgetDid(); setTried(undefined); pickGoal(x); } };
  const other = () => router.push('/wallet?do=add' as Href);
  const balance = () => router.push({ pathname: '/money', params: { of: 'bank', ...(stale && { account: stale.account }) } });
  const press = {
    aside: () => { if (!amount) return other(); setTried(undefined); putAside(amount, lang, offer ? { payday: offer.id } : { plan: g.fits && mine ? daysTo(goal, mine.on) : undefined }); },
    balance,
    ways: () => router.push('/ways'),
    move: () => { feedback('confirm'); setGoal({ planDays: daysTo(goal, g.arrivesOn!) }); },
    again: () => { feedback('confirm'); setGoal({ paused: undefined }); },
    finish: () => { feedback('confirm'); justDid(did.finished(goal.name, g.wallet), finishGoal()); },
  };
  /** Today's amount is in already, so another one is only offered quietly. */
  const again = page.press?.do === 'aside' && !amount && !!goal.wallet?.some((r) => r.by === 'free' && dayKey(new Date(r.at)) === dayKey(t));
  // With nothing free there is still something to do about it.
  const first = page.press ?? (parts && !parts.free ? { do: 'ways' as const, label: waysCopy[lang].title } : undefined);
  return (
    <Screen tab title={copy.tabs.goals} right={roomForGoal(l) ? <Round icon="add" label={say.add} fill={c.panel} onPress={onAdd} /> : undefined}>
      <Card>
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', gap: 12 }}>
          <T size="big" w="s" accessibilityRole="header">{parts ? bank.bank : bank.wallet}</T>
          <T size="big" w="s" color={parts ? undefined : c.saved} style={COLUMN}>{rupees(parts ? parts.bank : promised)}</T>
        </View>
        {parts ? <Bank parts={parts} promised={promised} wallets={wallets} always={!!profile.cushion} lang={lang} onOut={(x) => { pick(x); router.push('/wallet?do=out' as Href); }} /> : null}
        {parts ? null : <T size="small" color={c.sub}>{checkedWords({ checked: stale ? 'old' : 'none', ...(stale && { told: stale.at }) }, t, lang)}</T>}
        {!parts ? <Button label={ask.add} onPress={balance} />
          : first && !inRow ? (
            <View>
              <Button kind={again ? 'soft' : 'ink'} label={amount ? bank.put(amount, goal.name) : again ? bank.other : first.label} onPress={press[first.do]} />
              <Wins text={mine && bank.wins(say.sooner(mine.days))} />
            </View>
          ) : null}
      </Card>
      <Panel>
        {goals.map((x, i) => (
          <GoalRow key={x.id} {...x} first={!i} t={t} lang={lang} sooner={x.id === id ? tip?.on : undefined} open={open === x.id} onPress={() => { feedback('tick'); setOpen(open === x.id ? '' : x.id); pick(x.id); }}>
            {x.id === id ? (
              <>
                <GoalLine goal={goal} g={g} spends={l.spends} now={t} lang={lang} still={still} sooner={tip?.on} />
                <View style={{ gap: 4 }}><T size="big" w="s">{page.title}</T>{page.note ? <T color={c.sub}>{page.note}</T> : null}</View>
                {inRow && page.press ? <Button label={page.press.label} onPress={press[page.press.do]} /> : amount && parts ? <Button kind="soft" label={bank.other} onPress={other} /> : null}
                <Behind g={g} title={page.row} note={!g.saved ? page.safe : g.paid && g.wallet && g.checked === 'now' ? (g.payments.every((s) => keptApart(s) === 'invest') ? bank.mix : bank.split)(g.paid, g.wallet) : page.safe} />
              </>
            ) : null}
          </GoalRow>
        ))}
      </Panel>
      {tips.length ? (
        <Section label={goals.length > 1 ? (his ? bank.picks : bank.tips)(goal.name) : his ? say.picks : say.tips}>
          {tips.map((x, i) => (
            <Row key={x.id} first={!i} icon={x.way ? categories.find((k) => k.id === x.way!.budget)?.icon ?? 'repeat' : 'cash'} title={tipTitle(x, lang)} open={tried === x.id} arrow="none" onPress={() => { feedback('tick'); setTried(tried === x.id ? undefined : x.id); if (tried !== x.id) setOpen(id); }}
              right={<T size="small" w="s" color={c.saved} style={COLUMN}>{say.sooner(x.days)}</T>}>
              <T size="small" color={c.sub}>{x.way ? wayWords(x.way, lang).why : say.putNote}</T>
              {x.way ? <Act way={x.way} plan={g.fits ? daysTo(goal, x.on) : undefined} /> : null}
            </Row>
          ))}
        </Section>
      ) : null}
    </Screen>
  );
}

/** What the button above it wins. It folds away once that is done, so that nothing under it jumps. */
function Wins({ text }: { text?: string }) {
  const last = useRef(text);
  if (text) last.current = text;
  return <Unfold open={!!text}><T size="small" w="m" color={c.saved} style={{ textAlign: 'center', paddingTop: 12 }}>{last.current}</T></Unfold>;
}

/** One goal: what it is for, the day, and how full it is. It opens in place. */
function GoalRow({ goal, g, t, lang, first, open, sooner, onPress, children }: { goal: Goal; g: GoalState; t: Date; lang: Lang; first: boolean; open: boolean; sooner?: Date; onPress: () => void; children: ReactNode }) {
  const [say, bank] = [goalPageCopy[lang], goalBankCopy[lang]];
  const [saved] = useMoving(g.saved, 0);
  const on = sooner ?? g.arrivesOn;
  const when = !g.left ? say.full : goal.paused ? goalCopy[lang].page.paused : on ? bank.by(dueDate(on, t, lang)) : say.noDay;
  return (
    <View>
      <Row first={first} icon={goal.picture ? <GoalPicture picture={goal.picture} size={tall.picture} /> : <Badge icon={goalIcon(goal.name)} />} open={open} onPress={onPress} label={`${goal.name}, ${when}, ${bank.of(g.saved, goal.target)}`}
        title={(
          <View style={{ gap: 4 }}>
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'baseline', columnGap: 8 }}><T w="m">{[goal.name]}</T><T size="small" w={sooner ? 's' : 'r'} color={sooner ? c.saved : c.sub}>{when}</T></View>
            <Fill part={g.fraction} />
            <T size="small" color={c.sub} style={COLUMN}>{bank.of(saved, goal.target)}</T>
          </View>
        )} />
      {/* The picture needs the whole width of the card, so it isn't inside the row, which starts beside the tile. */}
      <Unfold open={open}><View style={{ gap: 12, paddingBottom: 12 }}>{children}</View></Unfold>
    </View>
  );
}

/** What few people ask for: where it came from, and the way to change it. */
function Behind({ g, title, note }: { g: GoalState; title: string; note: string }) {
  const { lang } = useCopy();
  const [open, setOpen] = useState(false);
  return (
    <View style={{ marginBottom: -12 }}>
      {g.saved || g.promised ? <Row title={title} note={note} open={open} onPress={() => setOpen(!open)}><Inside g={g} /></Row> : <Row title={title} note={note} />}
      <Row title={goalCopy[lang].page.change} onPress={() => router.push('/setup?step=4')} />
    </View>
  );
}

/** The one thing a tip can do. Its other answers are on the page of ways. `plan` moves the goal to the day it showed, so what they saw is what they get. */
function Act({ way, plan }: { way: Way; plan?: number }) {
  const { lang } = useCopy();
  const s = useStore();
  const t = useNow();
  const say = waysCopy[lang];
  const k = s.categories.find((x) => x.id === way.budget);
  if (k && categoryState(k, s.spends, t).left >= way.saves) {
    const words = categoryWords(lang, k);
    return <Button kind="soft" label={say.lower(words, way.saves)} onPress={() => { feedback('confirm'); useDid.getState().say(wayKey(way.id, t)); justDid(say.lowered(words, k.limit - way.saves), andBack(useStore, () => { s.resize(k.id, -way.saves); if (plan) s.setGoal({ planDays: plan }); })); }} />;
  }
  return <Button kind="soft" label={way.kind === 'twice' ? say.plans : way.kind === 'card' ? say.theCard : say.see} onPress={() => router.push(way.go as Href)} />;
}

/** Where it came from, and what is paid already. */
function Inside({ g }: { g: GoalState }) {
  const { lang } = useCopy();
  const { page: old } = goalCopy[lang];
  const months = (by: (typeof ORDER)[number]) => {
    const mine = g.lots.filter((x) => x.by === by);
    if (by === 'skip') return old.skips(mine.length);
    // What a month left was put in at the start of the next one.
    const names = mine.map((x) => { const d = new Date(x.at); return monthName(by === 'left' ? new Date(d.getFullYear(), d.getMonth(), 0) : d, lang); });
    return by === 'pay' || by === 'left' ? old.months([...new Set(names)]) : undefined;
  };
  const amount = (n: number) => <Amount value={n} w="s" style={COLUMN} />;
  const came = ORDER.filter((by) => g.from[by] > 0);
  return (
    <View>
      {came.map((by, i) => <Row key={by} first={!i} title={old.by[by]} note={months(by)} right={amount(g.from[by])} arrow="room" />)}
      {/* When nothing was put aside, the payments under it say it all. */}
      {g.beside && came.length ? <Row title={old.by.beside} right={amount(g.beside)} arrow="room" /> : null}
      {g.short && g.checked === 'now' ? <T size="small" color={c.sub} style={{ paddingBottom: 12 }}>{old.short(g.wallet, g.promised)}</T> : null}
      {g.payments.length ? <Cap>{old.paidFor}</Cap> : null}
      {[...g.payments].reverse().map((s, i) => <Row key={s.id} first={!i} title={s.item || payeeName(s.merchant, lang)} note={old.paidOn(longDate(new Date(s.at), lang))} onPress={() => router.push({ pathname: '/payment', params: { id: s.id } })} right={amount(s.amount)} />)}
    </View>
  );
}
