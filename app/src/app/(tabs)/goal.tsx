import { router, type Href } from 'expo-router';
import { useEffect, useState, type ReactNode } from 'react';
import { ScrollView, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { read } from '../../core/about.ts';
import { dueDate, longDate, monthName, shortDate } from '../../core/format.ts';
import type { GoalState } from '../../core/goal.ts';
import { dayKey, hasGoal } from '../../core/money.ts';
import { Coach } from '../../features/Coach.tsx';
import { OnSky } from '../../features/OnSky.tsx';
import { useGoalStep } from '../../features/start/useGoalStep.tsx';
import { useGoal } from '../../features/useGoal.ts';
import { checkedWords, goalCopy } from '../../i18n/goal.ts';
import { payeeName } from '../../i18n/payee.ts';
import { useCopy } from '../../i18n/useCopy.ts';
import { categoryWords } from '../../i18n/words.ts';
import { GoalPicture } from '../../moment/GoalPicture.tsx';
import { useAbout } from '../../state/about.ts';
import { useDid } from '../../state/did.ts';
import { andBack, justDid } from '../../state/justDid.ts';
import { useNow, useStore } from '../../state/store.ts';
import { goalIcon } from '../../ui/goalIcon.ts';
import { Amount, Badge, Button, Card, COLUMN, Dot, feedback, OnPage, Pair, Panel, Section, T, useReducedMotion, Whisper, Wide } from '../../ui/kit.tsx';

import { Parts } from '../../ui/Parts.tsx';
import { Row } from '../../ui/Row.tsx';
import { Screen } from '../../ui/Screen.tsx';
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

const wallet = (what: 'add' | 'out') => () => router.push(`/wallet?do=${what}` as Href);
const ORDER = ['pay', 'skip', 'left', 'free', 'had'] as const;

/** Where the goal is: what is paid, what its virtual wallet holds, what gets them there, and where the money came from. */
function Goal() {
  const goal = useStore((s) => s.goal);
  const { lang, copy } = useCopy();
  const { page: say, ...all } = goalCopy[lang];
  const t = useNow();
  const { g, can, money } = useGoal(t);
  // Said on the first day the wallet is seen, and it is understood after that.
  const known = useDid((s) => s.said.wallet);
  useEffect(() => { if (!known && g.wallet) useDid.getState().say('wallet'); }, [known, !g.wallet]);
  const sources = ORDER.filter((by) => g.from[by] > 0);
  const noteOf = (by: (typeof ORDER)[number]) => {
    const mine = g.lots.filter((x) => x.by === by);
    if (by === 'skip') return say.skips(mine.length);
    // What a month left was put in at the start of the next one.
    const months = mine.map((x) => { const d = new Date(x.at); return monthName(by === 'left' ? new Date(d.getFullYear(), d.getMonth(), 0) : d, lang); });
    return by === 'pay' || by === 'left' ? say.months([...new Set(months)]) : undefined;
  };
  const has = money.free && g.checked !== 'old' ? money.free.bank : undefined;
  return (
    <Screen tab title={goal.name} right={goal.picture ? <GoalPicture picture={goal.picture} size={48} /> : <Badge icon={goalIcon(goal.name)} saved size={48} />}>
      <OnPage>
        <View style={{ flexDirection: 'row', alignItems: 'baseline', gap: 8, flexWrap: 'wrap', marginLeft: -2 }}>
          <Amount value={g.saved} size="hero" w="s" />
          <T w="m" color={c.onSky}>{copy.of(goal.target)}</T>
        </View>
        <View accessible accessibilityRole="image" accessibilityLabel={say.bar(g.paid, g.wallet, goal.target)} style={{ marginTop: 12, gap: 8 }}>
          <Parts parts={[{ size: g.paid, colour: c.ink }, { size: g.wallet, colour: c.saved }, { size: g.left, colour: c.track }]} />
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', columnGap: 16, rowGap: 4 }}>
            {g.paid ? <Key colour={c.ink} text={say.paid(g.paid)} /> : null}
            {g.wallet || !g.paid ? <Key colour={c.saved} text={g.wallet ? say.inWallet(g.wallet) : say.empty} /> : null}
          </View>
        </View>
        {g.wallet && (!known || known === dayKey(t)) ? <T size="small" color={c.onSky} style={{ paddingTop: 8 }}>{all.keeps}</T> : null}
      </OnPage>

      {g.short && g.checked === 'now' && !goal.paused ? <Short g={g} /> : null}
      <Plan g={g} can={can} />
      {g.checked === 'now' ? null : (
        <Card>
          <T>{checkedWords(g, t, lang)}</T>
          <Button kind="soft" label={all.checked.add} onPress={() => router.push('/money?of=bank')} />
        </Card>
      )}

      {sources.length || g.beside ? (
        <Section label={say.from}>
          {sources.map((by, i) => <Row key={by} first={!i} title={say.by[by]} note={noteOf(by)} right={<Amount value={g.from[by]} w="s" style={COLUMN} />} />)}
          {g.beside ? <Row first={!sources.length} title={say.by.beside} right={<Amount value={g.beside} w="s" style={COLUMN} />} /> : null}
        </Section>
      ) : null}
      {g.payments.length ? (
        <Section label={say.paidFor}>
          {[...g.payments].reverse().map((s, i) => <Row key={s.id} first={!i} title={[s.item, payeeName(s.merchant, lang)].filter(Boolean).join(', ')} note={say.paidOn(longDate(new Date(s.at), lang))} onPress={() => router.push({ pathname: '/payment', params: { id: s.id } })} right={<Amount value={s.amount} w="s" style={COLUMN} />} />)}
        </Section>
      ) : null}
      <Panel>
        {has === undefined ? null : <Row first title={say.where(has)} note={say.whereNote(Math.max(0, money.free!.free))} onPress={() => router.push('/holds' as Href)} />}
        <Row first={has === undefined} title={say.change} onPress={() => router.push('/setup?step=4')} />
      </Panel>
      {g.checked === 'now' ? <Whisper>{checkedWords(g, t, lang)}</Whisper> : null}
    </Screen>
  );
}

const Key = ({ colour, text }: { colour: string; text: string }) => <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}><Dot color={colour} /><T size="small" w="m">{text}</T></View>;

/** Part of the wallet is needed elsewhere this month: how much is there, what took it, and that it comes back. */
function Short({ g }: { g: GoalState }) {
  const { lang } = useCopy();
  const say = goalCopy[lang].page;
  const categories = useStore((s) => s.categories);
  const { took } = g;
  const why = !took ? say.tookOther : 'card' in took ? say.tookCard(took.card) : 'budget' in took ? say.tookBudget(categoryWords(lang, categories.find((k) => k.id === took.budget)!), took.amount) : say.tookPayment([took.spend.item, payeeName(took.spend.merchant, lang)].filter(Boolean)[0]!, took.amount);
  return <Card style={{ gap: 4 }}><T size="big" w="s">{say.short(g.wallet, g.promised)}</T><T color={c.sub}>{`${why} ${say.back}`}</T></Card>;
}

/** What a month has to put in and the day that brings. When their day asks more than a month leaves, one that fits, or an amount that does. */
function Plan({ g, can }: { g: GoalState; can: number }) {
  const { goal, setGoal, finishGoal } = useStore();
  const { lang } = useCopy();
  const { page: say, did, ...all } = goalCopy[lang];
  const t = useNow();
  // A Marathi ending can't stand on a month cut short.
  const on = (d: Date) => dueDate(d, t, lang).replace(shortDate(d, lang), (short) => (lang === 'mr-IN' ? longDate(d, lang) : short));
  const change = (to: Partial<typeof goal>) => { feedback('confirm'); setGoal(to); };
  const planDays = (d: Date) => Math.round((+d - +new Date(`${goal.startedOn}T00:00:00`)) / 86_400_000);
  if (goal.paused) return <Said title={say.paused} note={say.pausedNote}><Button label={say.again} onPress={() => change({ paused: undefined })} /></Said>;
  if (!g.left) return (
    <Said title={say.done} note={say.doneNote}>
      <Button label={say.finish} onPress={() => { feedback('confirm'); justDid(did.finished(goal.name, g.wallet), andBack(useStore, finishGoal)); }} />
    </Said>
  );
  const passed = +g.by <= +new Date(t.getFullYear(), t.getMonth(), t.getDate());
  const date = on(g.by);
  // Without anything free there is nothing to add, and one button leads a page.
  const both = <Pair>{can ? <Button kind={g.fits ? undefined : 'soft'} label={all.add} onPress={wallet('add')} /> : null}{g.promised ? <Button kind="soft" label={all.takeOut} onPress={wallet('out')} /> : null}</Pair>;
  if (g.fits) return <Said title={g.monthly >= g.left ? say.last(g.left, date) : say.pace(g.monthly, date)} note={say.paceNote}>{can || g.promised ? both : null}</Said>;
  const { arrivesOn, smaller } = g;
  return (
    <>
      <Said title={passed ? say.passed(date) : say.tooMuch(date, g.monthly)} note={g.leaves === undefined ? undefined : g.leaves > 0 ? say.leaves(Math.floor(g.leaves / 100) * 100) : say.leavesNone}>
        {arrivesOn || smaller ? (
          <Pair>
            {arrivesOn ? <Button label={say.makeIt(on(arrivesOn))} onPress={() => change({ planDays: planDays(arrivesOn) })} /> : null}
            {smaller ? <Button kind="soft" label={say.save(smaller)} onPress={() => change({ target: smaller })} /> : null}
          </Pair>
        ) : <Button kind="soft" label={say.change} onPress={() => router.push('/setup?step=4')} />}
      </Said>
      {can || g.promised ? <Card>{both}</Card> : null}
    </>
  );
}

const Said = ({ title, note, children }: { title: string; note?: string; children: ReactNode }) => (
  <Card><View style={{ gap: 4 }}><T size="big" w="s">{title}</T>{note ? <T color={c.sub}>{note}</T> : null}</View>{children}</Card>
);
