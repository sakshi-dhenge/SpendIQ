import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { TextInput, View } from 'react-native';
import { usualBank } from '../core/accounts.ts';
import { dayKey } from '../core/money.ts';
import { accountCopy } from '../i18n/accounts.ts';
import { useCopy } from '../i18n/useCopy.ts';
import { now as clockNow, useStore } from '../state/store.ts';
import { digits, grouped } from '../ui/digits.ts';
import { Button, feedback, T, typed } from '../ui/kit.tsx';
import { Sheet } from '../ui/Sheet.tsx';
import { c, PAD, radius, tall } from '../ui/tokens.ts';

const leave = () => (router.canGoBack() ? router.back() : router.replace('/'));

/** A balance to type. */
export default function MoneySheet() {
  return <Sheet onClose={leave}><Type /></Sheet>;
}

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
