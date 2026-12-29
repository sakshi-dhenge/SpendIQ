import { router, type Href } from 'expo-router';
import { useMemo, useState } from 'react';
import { ScrollView, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import type { Ledger } from '../../brain/now.ts';
import { tipsFor } from '../../brain/tips.ts';
import { wayKey, type Way } from '../../brain/ways.ts';
import { read } from '../../core/about.ts';
import { longDate, monthName } from '../../core/format.ts';
import { daysTo, payOffer, type GoalState } from '../../core/goal.ts';
import { categoryState, goalId, hasGoal } from '../../core/money.ts';
import { nthPayday, paydays } from '../../core/pay.ts';
import { Coach } from '../../features/Coach.tsx';
import { GoalCards } from '../../features/goal/Cards.tsx';
import { GoalLine } from '../../features/goal/Line.tsx';
import { OnSky } from '../../features/OnSky.tsx';
import { putAside } from '../../features/putAside.ts';
import { useGoalStep } from '../../features/start/useGoalStep.tsx';
import { useGoal } from '../../features/useGoal.ts';
import { useRepeatFacts } from '../../features/useRepeatFacts.ts';
import { checkedWords, goalCopy } from '../../i18n/goal.ts';
import { goalDay, goalPage, goalPageCopy, tipTitle } from '../../i18n/goalPage.ts';
import { payeeName } from '../../i18n/payee.ts';
import { useCopy } from '../../i18n/useCopy.ts';
import { waysCopy, wayWords } from '../../i18n/ways.ts';
import { categoryWords } from '../../i18n/words.ts';
import { useAbout } from '../../state/about.ts';
import { useDid } from '../../state/did.ts';
import { andBack, forgetDid, justDid } from '../../state/justDid.ts';
import { useNow, useStore } from '../../state/store.ts';
import { Amount, Button, Cap, Card, COLUMN, feedback, Panel, Section, T, useReducedMotion, Wide } from '../../ui/kit.tsx';
import { Row } from '../../ui/Row.tsx';
import { Screen } from '../../ui/Screen.tsx';
import { c, EDGE, TEXT } from '../../ui/tokens.ts';

export default function GoalScreen() {
  const has = hasGoal(useStore((s) => s.goal));
  const [adding, setAdding] = useState(false);
  if (has && !adding) return <Goals onAdd={() => setAdding(true)} />;
  return <Choose key={String(adding)} done={has ? () => setAdding(false) : undefined} />;
}

/** No goal yet, or another one, so the page asks for it, the way the first run does. `done` when there is one to go back to. */
function Choose({ done }: { done?: () => void }) {
  const { lang } = useCopy();
  const still = useReducedMotion();
  const book = useAbout((s) => s.book);
  // They may have named it somewhere else without an amount or a date. Then only the missing part is asked.
  const [known] = useState(() => (done ? {} : read(book, ['goal', 'goalWhy'], new Date()).have));
  const { card: { at, ...card }, page, actions, foot } = useGoalStep({ lang, still, known: { ...known.goal, why: known.goalWhy }, next: (told) => { if (told.length) useAbout.getState().tell(told, 'said'); done?.(); } });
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

/** All their goals at a glance, and the picked one under them. */
function Goals({ onAdd }: { onAdd: () => void }) {
  const { lang, copy } = useCopy();
  const { goal, pickGoal } = useStore();
  const t = useNow();
  const { goals } = useGoal(t);
  const id = goalId(goal);
  return (
    <Screen tab title={copy.tabs.goals}>
      <GoalCards goals={goals} on={id} lang={lang} onAdd={onAdd} onPick={(x) => { forgetDid(); pickGoal(x); }} />
      <Picked key={id} />
    </Screen>
  );
}

/** The day it is reached, the way there as a picture, and one thing to do. Everything else is one tap behind. */
function Picked() {
  const { goal, categories, setGoal, finishGoal } = useStore();
  const { lang } = useCopy();
  const { page: old, did } = goalCopy[lang];
  const say = goalPageCopy[lang];
  const still = useReducedMotion();
  const t = useNow();
  const { l, g, can } = useGoal(t);
  const repeats = useRepeatFacts(t);
  const [open, setOpen] = useState(false);
  const [tried, setTried] = useState<string>();
  const offer = payOffer(l, t, g);
  const next = paydays(l.told ?? [], t).length ? nthPayday(1, l, t) : undefined;
  const page = goalPage(goal, g, { now: t, lang, can, categories, next, offer });
  const { tips, his } = useMemo(() => tipsFor({ ...l, ...repeats } as Ledger, t), [l, repeats, t.getTime()]);
  const tip = tips.find((x) => x.id === tried);

  const press = {
    aside: () => router.push(`/wallet?do=add${offer ? `&id=${offer.id}` : ''}` as Href),
    balance: () => router.push('/money?of=bank'),
    ways: () => router.push('/ways'),
    move: () => { feedback('confirm'); setGoal({ planDays: daysTo(goal, g.arrivesOn!) }); },
    again: () => { feedback('confirm'); setGoal({ paused: undefined }); },
    finish: () => { feedback('confirm'); justDid(did.finished(goal.name, g.wallet), finishGoal()); },
  };
  return (
    <>
      <Card>
        <T size="h1" w="s" accessibilityRole="header" color={tip ? c.saved : undefined} accessibilityLiveRegion="polite">{tip ? say.by(goalDay(tip.on, t, lang)) : page.head}</T>
        <GoalLine goal={goal} g={g} spends={l.spends} now={t} lang={lang} still={still} sooner={tip?.on} />
        <View style={{ gap: 4 }}><T size="big" w="s">{page.title}</T>{page.note ? <T color={c.sub}>{page.note}</T> : null}</View>
        {/* The tip that puts money aside is this button's own act, so while it is open the amount stands here, and one tap does it. */}
        {tip?.put ? <Button label={say.putNow(tip.put)} onPress={() => { setTried(undefined); putAside(tip.put!, lang, { plan: g.fits ? daysTo(goal, tip.on) : undefined }); }} /> : page.press ? <Button label={page.press.label} onPress={press[page.press.do]} /> : null}
      </Card>
      {tips.length ? (
        <Section label={his ? say.picks : say.tips}>
          {tips.map((x, i) => (
            <Row key={x.id} first={!i} icon={x.way ? categories.find((k) => k.id === x.way!.budget)?.icon ?? 'repeat' : 'cash'} title={tipTitle(x, lang)} open={tried === x.id} arrow="none" onPress={() => { feedback('tick'); setTried(tried === x.id ? undefined : x.id); }}
              right={<T size="small" w="s" color={c.saved} style={COLUMN}>{say.sooner(x.days)}</T>}>
              <T size="small" color={c.sub}>{x.way ? wayWords(x.way, lang).why : say.putNote}</T>
              {x.way ? <Act way={x.way} plan={g.fits ? daysTo(goal, x.on) : undefined} /> : null}
            </Row>
          ))}
        </Section>
      ) : null}
      <Panel>
        {g.saved || g.promised ? (
          <Row first title={page.row} note={page.safe} open={open} onPress={() => setOpen(!open)}><Inside g={g} t={t} /></Row>
        ) : <Row first title={page.row} note={page.safe} />}
        <Row title={old.change} onPress={() => router.push('/setup?step=4')} />
      </Panel>
    </>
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

/** Where it came from, what is paid already, and the way to take some out. */
function Inside({ g, t }: { g: GoalState; t: Date }) {
  const { lang } = useCopy();
  const { page: old, holds } = goalCopy[lang];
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
      <View style={{ marginTop: 12 }}>
        {g.checked === 'now' ? <Row title={holds.plain} note={checkedWords(g, t, lang)} onPress={() => router.push('/holds' as Href)} /> : null}
        {g.wallet && !g.short ? <Row title={goalPageCopy[lang].out} onPress={() => router.push('/wallet?do=out' as Href)} /> : null}
      </View>
    </View>
  );
}
