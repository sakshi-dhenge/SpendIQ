import { router, useLocalSearchParams } from 'expo-router';
import { useState, type ReactNode } from 'react';
import { TextInput, View } from 'react-native';
import { bankOf } from '../core/banks.ts';
import { usualBank, type BankNow } from '../core/accounts.ts';
import { clock, longDate, shortDate } from '../core/format.ts';
import { dayKey, hasGoal, monthlyPlan } from '../core/money.ts';
import { useAccounts } from '../features/useAccounts.ts';
import { accountCopy } from '../i18n/accounts.ts';
import { useCopy } from '../i18n/useCopy.ts';
import { andBack, justDid } from '../state/justDid.ts';
import { now as clockNow, useStore } from '../state/store.ts';
import { digits, grouped } from '../ui/digits.ts';
import { Amount, Button, Chip, feedback, T, Toggle, typed } from '../ui/kit.tsx';
import { Row } from '../ui/Row.tsx';
import { Sheet } from '../ui/Sheet.tsx';
import { c, PAD, radius, tall } from '../ui/tokens.ts';

const leave = () => (router.canGoBack() ? router.back() : router.replace('/'));
/** Money is put away in round sums. */
const ROUND = 500;

/** What is behind one of the facts on Home: the bank, the card, or the sum that ends in what can be saved. */
export default function MoneySheet() {
  const { of } = useLocalSearchParams<{ of?: string }>();
  return <Sheet onClose={leave}>{of === 'card' ? <Cards /> : of === 'free' ? <Free /> : <Bank />}</Sheet>;
}

const Head = ({ amount, under, color }: { amount: number; under: string; color?: string }) => (
  <View style={{ paddingBottom: 12 }}><Amount value={amount} size="title" w="s" color={color} /><T w="m">{under}</T></View>
);
const Line = ({ title, note, amount, first, on, onPress }: { title: string; note?: string; amount: number; first?: boolean; on?: boolean; onPress?: () => void }) => (
  <Row first={first} title={title} note={note} on={on} onPress={onPress} right={<Amount value={amount} w="s" />} />
);
const Note = ({ children }: { children: ReactNode }) => <T size="small" color={c.sub} style={{ paddingTop: 12 }}>{children}</T>;

function Bank() {
  const s = useStore();
  const t = clockNow();
  const { lang } = useCopy();
  const { sheet: say } = accountCopy[lang];
  const { accounts: a } = useAccounts(s, t);
  /** The account whose number they are typing. */
  const [typing, setTyping] = useState<string | undefined>(a.banks.length ? undefined : usualBank(s.spends));
  const [amount, setAmount] = useState(0);
  const save = () => {
    if (typing === undefined || !amount) return;
    feedback('confirm');
    s.tell([{ kind: 'balance', account: typing, at: `${dayKey(t)}T${[t.getHours(), t.getMinutes(), t.getSeconds()].map((n) => String(n).padStart(2, '0')).join(':')}`, amount }]);
    setTyping(undefined);
    setAmount(0);
  };
  const at = (b: BankNow) => { const d = new Date(b.at); return `${longDate(d, lang)}, ${clock(d, lang)}`; };
  const said = (b: BankNow) => s.told.find((r) => r.kind === 'balance' && r.account === b.account)?.amount ?? b.amount;
  return (
    <>
      {a.inBank === undefined ? null : <Head amount={a.inBank} under={say.bank} />}
      {a.banks.map((b, i) => <Line key={b.account} first={!i} title={bankOf(b.account) || accountCopy[lang].bank} note={b.worked ? say.since(said(b), shortDate(new Date(b.at), lang)) : b.account ? say.fromBank(at(b)) : say.fromYou(at(b))} amount={b.amount} />)}
      {a.quiet.map((name) => <Row key={name} title={name} note={say.quiet} act={<Chip label={say.put} onPress={() => setTyping(name)} />} />)}
      {typing === undefined ? (
        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12, paddingTop: 12 }}>
          <T size="small" color={c.sub} style={{ flexShrink: 1 }}>{say.private}</T>
          <Chip label={say.fix} onPress={() => setTyping(a.banks[0]?.account ?? '')} />
        </View>
      ) : (
        <View style={{ gap: 12, paddingTop: 12 }}>
          <T w="s">{say.ask}</T>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4, height: tall.button, paddingHorizontal: PAD, borderRadius: radius.inner, backgroundColor: c.soft }}>
            <T w="s" size="big">₹</T>
            <TextInput autoFocus value={grouped(amount)} onChangeText={(x) => setAmount(digits(x))} onSubmitEditing={save} keyboardType="number-pad" accessibilityLabel={say.ask} style={[typed('en-IN', 'big', 's'), { flex: 1, minWidth: 0, height: tall.button }]} />
          </View>
          <Button label={say.save} disabled={!amount} onPress={save} />
        </View>
      )}
    </>
  );
}

function Cards() {
  const s = useStore();
  const t = clockNow();
  const { lang } = useCopy();
  const { sheet: say, month } = accountCopy[lang];
  const { accounts: a } = useAccounts(s, t);
  const day = (iso: string) => longDate(new Date(`${iso}T00:00:00`), lang);
  const late = !!a.next && a.next.due < dayKey(t);
  return (
    <>
      <Head amount={a.onCards} under={say.card} />
      {a.cards.map((k, i) => (
        <View key={k.account}>
          {a.cards.length > 1 ? <T w="s" style={{ paddingTop: i ? 16 : 0 }}>{k.account}</T> : null}
          {k.bill ? <Line first title={(k.bill.due < dayKey(t) ? say.billWas : say.bill)(day(k.bill.due))} amount={k.bill.left} /> : null}
          {k.since ? <Line first={!k.bill} title={k.billed ? say.bought : month} amount={k.since} /> : null}
          {k.limit !== undefined ? <Line first={!k.bill && !k.since} title={say.limit} amount={k.limit} /> : null}
        </View>
      ))}
      {a.next ? <Note>{late ? say.late : say.pay(day(a.next.due)) + (s.nudges ? say.remind : '')}</Note> : null}
    </>
  );
}

function Free() {
  const s = useStore();
  const t = clockNow();
  const { lang } = useCopy();
  const { sheet: say, bank } = accountCopy[lang];
  const { accounts: a, free: f, saved } = useAccounts(s, t);
  if (!f) return <Bank />;
  const goal = hasGoal(s.goal);
  const much = goal ? Math.floor(Math.min(f.free, monthlyPlan(s.goal), s.goal.target - saved) / ROUND) * ROUND : 0;
  const give = () => {
    feedback('confirm');
    justDid(say.gave(much, s.goal.name), andBack(useStore, () => s.giveGoal(`free-${Date.now().toString(36)}`, say.gift, much)));
    leave();
  };
  return (
    <>
      <Head amount={Math.abs(f.free)} under={f.free < 0 ? say.short : say.free} color={f.free < 0 ? c.low : c.saved} />
      <Line first title={bank} amount={f.bank} />
      {a.onCards ? <Line title={say.kept.card} amount={f.card} /> : null}
      {f.coming ? <Line title={say.kept.coming} amount={f.coming} /> : null}
      {f.budgets ? <Line title={say.kept.budgets} amount={f.budgets} /> : null}
      {saved ? <Row title={say.kept.goal(s.goal.name)} note={say.elsewhere} on={!s.goalElsewhere} onPress={() => s.setGoalElsewhere(!s.goalElsewhere)}
        right={<View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}><Amount value={saved} w="s" color={s.goalElsewhere ? c.sub : c.ink} /><Toggle on={!s.goalElsewhere} /></View>} /> : null}
      <Note>{f.free < 0 ? say.cut : say.ifNothing}</Note>
      {much > 0 ? <Button label={say.give(much, s.goal.name)} onPress={give} style={{ marginTop: 16 }} /> : !goal && f.free > 0 ? <Button label={say.goal} onPress={() => { leave(); router.navigate('/goal'); }} style={{ marginTop: 16 }} /> : null}
    </>
  );
}
