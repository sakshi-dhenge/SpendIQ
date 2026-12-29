import { router, type Href } from 'expo-router';
import { useMemo, useState } from 'react';
import { ScrollView, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { waysOf } from '../../brain/ways.ts';
import { read } from '../../core/about.ts';
import { longDate, monthName } from '../../core/format.ts';
import { payOffer, type GoalState } from '../../core/goal.ts';
import { hasGoal } from '../../core/money.ts';
import { nthPayday, paydays } from '../../core/pay.ts';
import { reachedOn, withMore } from '../../core/whatIf.ts';
import { Coach } from '../../features/Coach.tsx';
import { OnSky } from '../../features/OnSky.tsx';
import { useGoalStep } from '../../features/start/useGoalStep.tsx';
import { useGoal } from '../../features/useGoal.ts';
import { useRepeatFacts } from '../../features/useRepeatFacts.ts';
import { checkedWords, goalCopy } from '../../i18n/goal.ts';
import { goalDay, goalPage, goalPageCopy } from '../../i18n/goalPage.ts';
import { payeeName } from '../../i18n/payee.ts';
import { useCopy } from '../../i18n/useCopy.ts';
import { wayWords } from '../../i18n/ways.ts';
import { GoalPicture } from '../../moment/GoalPicture.tsx';
import { useAbout } from '../../state/about.ts';
import { world } from '../../state/did.ts';
import { andBack, justDid } from '../../state/justDid.ts';
import { useNow, useStore } from '../../state/store.ts';
import { Amount, Button, Cap, Card, COLUMN, feedback, OnPage, Panel, T, useReducedMotion, Wide } from '../../ui/kit.tsx';
import { Parts } from '../../ui/Parts.tsx';
import { Row } from '../../ui/Row.tsx';
import { Screen } from '../../ui/Screen.tsx';
import { Total } from '../../ui/Total.tsx';
import { c, EDGE, TEXT } from '../../ui/tokens.ts';

export default function GoalScreen() {
  return hasGoal(useStore((s) => s.goal)) ? <Goal /> : <Choose />;
}

/** No goal yet, so the page asks for one, the way the first run does. */
function Choose() {
  const { lang } = useCopy();
  const still = useReducedMotion();
  const book = useAbout((s) => s.book);
  // They may have named it somewhere else without an amount or a date. Then only the missing part is asked.
  const [known] = useState(() => read(book, ['goal', 'goalWhy'], new Date()).have);
  const { card: { at, ...card }, page, actions } = useGoalStep({ lang, still, known: { ...known.goal, why: known.goalWhy }, next: (told) => useAbout.getState().tell(told, 'said') });
  const inset = useSafeAreaInsets();
  return (
    <OnSky tab>
      <ScrollView keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingTop: Math.max(inset.top, 12) + 24, paddingHorizontal: TEXT, paddingBottom: 24 }}>
        <Coach {...card} at={at} still={still} />
        {page ? <Wide style={{ paddingTop: 24 }}>{page}</Wide> : null}
      </ScrollView>
      {actions ? <View style={{ paddingHorizontal: EDGE, paddingTop: 8, paddingBottom: 32 }}>{actions}</View> : null}
    </OnSky>
  );
}

const ORDER = ['pay', 'skip', 'left', 'free', 'had'] as const;
/** A change that brings the goal less than this much sooner isn't worth a line. */
const WORTH = 7 * 86_400_000;

/** How far the goal is, what gets them there, and that the money is safe. Everything else is one tap behind. */
function Goal() {
  const { goal, categories, setGoal, finishGoal } = useStore();
  const { lang } = useCopy();
  const { page: old, did } = goalCopy[lang];
  const say = goalPageCopy[lang];
  const t = useNow();
  const { l, g, can } = useGoal(t);
  const repeats = useRepeatFacts(t);
  const why = useAbout((s) => s.book).facts.find((f) => f.key === 'goalWhy')?.value;
  const [open, setOpen] = useState(false);
  const offer = payOffer(l, t, g);
  const next = paydays(l.told ?? [], t).length ? nthPayday(1, l, t) : undefined;
  const page = goalPage(goal, g, { now: t, lang, can, categories, next, offer });
  // Their largest habit, once the plan holds as it is. Until then, one thing to do is enough.
  const habit = useMemo(() => (g.fits && g.left && !g.short && g.checked === 'now' && !goal.paused ? waysOf({ ...world(), ...repeats }, t).find((w) => w.kind === 'habit') : undefined), [g, goal.paused, repeats, t.getTime()]);
  const sooner = habit && g.arrivesOn && reachedOn(g.left, withMore(g.perDay, habit.saves), t);

  const press = {
    aside: () => router.push(`/wallet?do=add${offer ? `&id=${offer.id}` : ''}` as Href),
    balance: () => router.push('/money?of=bank'),
    ways: () => router.push('/ways'),
    move: () => { feedback('confirm'); setGoal({ planDays: Math.round((+g.arrivesOn! - +new Date(`${goal.startedOn}T00:00:00`)) / 86_400_000) }); },
    again: () => { feedback('confirm'); setGoal({ paused: undefined }); },
    finish: () => { feedback('confirm'); justDid(did.finished(goal.name, g.wallet), andBack(useStore, finishGoal)); },
  };
  const quicker = !!sooner && +g.arrivesOn! - +sooner >= WORTH;
  return (
    <Screen tab title={goal.name} note={why ? <T size="small" color={c.onSky}>{why}</T> : undefined} right={goal.picture ? <GoalPicture picture={goal.picture} size={48} /> : undefined}>
      <OnPage style={{ gap: 12, paddingBottom: 12 }}>
        <Total value={page.amount} label={page.label} />
        <View accessible accessibilityRole="image" accessibilityLabel={say.bar(g.saved, goal.target)}>
          <Parts parts={[{ size: g.saved, colour: c.saved }, { size: g.left, colour: c.track }]} />
        </View>
      </OnPage>
      <Card style={quicker ? { paddingBottom: 4 } : undefined}>
        <View style={{ gap: 4 }}><T size="big" w="s">{page.title}</T>{page.note ? <T color={c.sub}>{page.note}</T> : null}</View>
        {page.press ? <Button label={page.press.label} onPress={press[page.press.do]} /> : null}
        {quicker ? <Row title={<T color={c.sub}>{say.faster(wayWords(habit, lang).title, goalDay(sooner, t, lang))}</T>} onPress={() => router.push('/ways')} /> : null}
      </Card>
      <Panel>
        {g.saved || g.promised ? (
          <Row first title={page.saved} note={page.safe} open={open} onPress={() => setOpen(!open)}><Inside g={g} t={t} /></Row>
        ) : <Row first title={page.saved} note={page.safe} />}
        <Row title={old.change} onPress={() => router.push('/setup?step=4')} />
      </Panel>
    </Screen>
  );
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
  return (
    <View>
      <Cap>{old.from}</Cap>
      {ORDER.filter((by) => g.from[by] > 0).map((by, i) => <Row key={by} first={!i} title={old.by[by]} note={months(by)} right={amount(g.from[by])} arrow="room" />)}
      {g.beside ? <Row title={old.by.beside} right={amount(g.beside)} arrow="room" /> : null}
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
