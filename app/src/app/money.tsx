import { router, useLocalSearchParams } from 'expo-router';
import { useState, type ReactNode } from 'react';
import { TextInput, View } from 'react-native';
import { usualBank } from '../core/accounts.ts';
import { dayKey, hasGoal } from '../core/money.ts';
import { comesFirst, forGoal } from '../core/moneyNow.ts';
import { useAccounts } from '../features/useAccounts.ts';
import { accountCopy, firstWords } from '../i18n/accounts.ts';
import { useCopy } from '../i18n/useCopy.ts';
import { andBack, justDid } from '../state/justDid.ts';
import { now as clockNow, useStore } from '../state/store.ts';
import { digits, grouped } from '../ui/digits.ts';
import { Amount, Button, feedback, T, Toggle, typed } from '../ui/kit.tsx';
import { Row } from '../ui/Row.tsx';
import { Sheet } from '../ui/Sheet.tsx';
import { c, PAD, radius, tall } from '../ui/tokens.ts';

const leave = () => (router.canGoBack() ? router.back() : router.replace('/'));

/** The sum that ends in what can be saved, or a balance to type. */
export default function MoneySheet() {
  const { of } = useLocalSearchParams<{ of?: string }>();
  return <Sheet onClose={leave}>{of === 'free' ? <Free /> : <Type />}</Sheet>;
}

const Head = ({ amount, under, color }: { amount: number; under: string; color?: string }) => (
  <View style={{ paddingBottom: 12 }}><Amount value={amount} size="title" w="s" color={color} /><T w="m">{under}</T></View>
);
const Line = ({ title, note, amount, first, on, onPress }: { title: string; note?: string; amount: number; first?: boolean; on?: boolean; onPress?: () => void }) => (
  <Row first={first} title={title} note={note} on={on} onPress={onPress} right={<Amount value={amount} w="s" />} />
);
const Note = ({ children }: { children: ReactNode }) => <T size="small" color={c.sub} style={{ paddingTop: 12 }}>{children}</T>;

/** A bank that doesn't send its balance, or sent a wrong one, is told here. From then on it is counted. */
function Type() {
  const { account } = useLocalSearchParams<{ account?: string }>();
  const s = useStore();
  const t = clockNow();
  const { lang } = useCopy();
  const { sheet: say } = accountCopy[lang];
  const [amount, setAmount] = useState(0);
  const bank = account || usualBank(s.spends);
  const save = () => {
    if (!amount) return;
    feedback('confirm');
    s.tell([{ kind: 'balance', account: bank, at: `${dayKey(t)}T${[t.getHours(), t.getMinutes(), t.getSeconds()].map((n) => String(n).padStart(2, '0')).join(':')}`, amount }]);
    leave();
  };
  return (
    <View style={{ gap: 12 }}>
      <View>
        {bank ? <T size="small" color={c.sub}>{bank}</T> : null}
        <T size="big" w="s" accessibilityRole="header">{say.ask}</T>
      </View>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4, height: tall.button, paddingHorizontal: PAD, borderRadius: radius.inner, backgroundColor: c.soft }}>
        <T w="s" size="big">₹</T>
        <TextInput autoFocus value={grouped(amount)} onChangeText={(x) => setAmount(digits(x))} onSubmitEditing={save} keyboardType="number-pad" accessibilityLabel={say.ask} style={[typed('en-IN', 'big', 's'), { flex: 1, minWidth: 0, height: tall.button }]} />
      </View>
      <Button label={say.save} disabled={!amount} onPress={save} />
    </View>
  );
}

function Free() {
  const s = useStore();
  const t = clockNow();
  const { lang } = useCopy();
  const { sheet: say, bank } = accountCopy[lang];
  const { accounts: a, free: f, saved } = useAccounts(s, t);
  if (!f) return <Type />;
  const goal = hasGoal(s.goal);
  const first = comesFirst(0, s, t);
  const much = goal ? forGoal(s.goal, f.free, s.goal.target - saved) : 0;
  const give = () => {
    feedback('confirm');
    justDid(say.gave(much, s.goal.name), andBack(useStore, () => s.giveGoal(`free-${Date.now().toString(36)}`, say.gift, much)));
    leave();
  };
  return (
    <>
      <Head amount={Math.abs(f.free)} under={f.free < 0 ? say.short : say.free} color={f.free < 0 ? c.over : c.saved} />
      <Line first title={bank} amount={f.bank} />
      {a.onCards ? <Line title={say.kept.card} amount={f.card} /> : null}
      {f.coming ? <Line title={say.kept.coming} amount={f.coming} /> : null}
      {f.budgets ? <Line title={say.kept.budgets} amount={f.budgets} /> : null}
      {f.goal || (saved && s.goalElsewhere) ? <Row title={say.kept.goal(s.goal.name)} note={say.elsewhere} on={!s.goalElsewhere} onPress={() => s.setGoalElsewhere(!s.goalElsewhere)}
        right={<View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}><Amount value={s.goalElsewhere ? saved : f.goal} w="s" color={s.goalElsewhere ? c.sub : c.ink} /><Toggle on={!s.goalElsewhere} /></View>} /> : null}
      <Note>{f.free >= 0 ? say.ifNothing : first ? firstWords(first, lang, t).text : say.cut}</Note>
      {much > 0 ? <Button label={say.give(much, s.goal.name)} onPress={give} style={{ marginTop: 16 }} /> : !goal && f.free > 0 ? <Button label={say.goal} onPress={() => { leave(); router.navigate('/goal'); }} style={{ marginTop: 16 }} /> : null}
    </>
  );
}
