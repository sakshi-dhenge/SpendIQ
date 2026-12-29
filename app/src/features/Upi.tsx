import { View } from 'react-native';
import { SHOP } from '../core/order.ts';
import { doorCopy } from '../i18n/door.ts';
import { useCopy } from '../i18n/useCopy.ts';
import { Icon } from '../ui/Icon.tsx';
import { Amount, T, Tap } from '../ui/kit.tsx';
import { useSwiggy } from './Swiggy.tsx';
import { SwiggyLogo } from './SwiggyLogo.tsx';

/** The page every UPI app shows before a payment: to whom, how much, from where. No app's own, no PIN, and nothing to fill in. */
export function Upi({ amount, bank, back }: { amount: number; bank?: string; back: () => void }) {
  const { ink, sub, soft } = useSwiggy();
  const { lang, copy } = useCopy();
  const say = doorCopy[lang].upi;
  return (
    <View style={{ flex: 1, paddingHorizontal: 16 }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4, minHeight: 48 }}>
        <Tap accessibilityLabel={copy.back} onPress={back} style={{ width: 44, height: 44, marginLeft: -10, alignItems: 'center', justifyContent: 'center' }}><Icon name="back" color={ink} /></Tap>
        <T w="s" color={ink}>{say.title}</T>
      </View>
      {/* Below where an alert ends, also on a short screen. */}
      <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', gap: 6, paddingTop: 104 }}>
        <SwiggyLogo height={56} icon />
        <T color={sub} style={{ marginTop: 10 }}>{say.to(SHOP)}</T>
        <Amount value={amount} size="hero" w="s" color={ink} />
      </View>
      <View accessible style={{ flexDirection: 'row', alignItems: 'center', gap: 12, padding: 16, marginBottom: 12, borderRadius: 18, backgroundColor: soft }}>
        <Icon name="bank" size={22} color={ink} />
        <View style={{ flex: 1 }}>
          <T size="small" color={sub}>{say.from}</T>
          <T w="m" color={ink}>{bank ? say.bank(bank) : say.account}</T>
        </View>
        <Icon name="check" size={20} color={ink} />
      </View>
    </View>
  );
}
