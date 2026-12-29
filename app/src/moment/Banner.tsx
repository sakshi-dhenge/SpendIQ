import { Image, View } from 'react-native';
import type { Pill } from '../guard/types.ts';
import { Icon } from '../ui/Icon.tsx';
import { feedback, T, Tap } from '../ui/kit.tsx';
import { momentCopy } from '../i18n/moment.ts';
import { night, outside, radius } from '../ui/tokens.ts';
import { Drop } from './Drop';

export type Said = Pick<Pill, 'fraction' | 'over' | 'tone' | 'icon'> & { title: string; detail: string };
const BAR = 6;
/** In English in every language of the app, like the rest of an alert. */
const { skipIt } = momentCopy['en-IN'];
const NOW = 'now';

/** One even bar: what is inside the budget is grey, and the colour is what is left, or what lies past it. */
function Bar({ fraction, over, colour }: { fraction: number; over: number; colour: string }) {
  const coloured = over || Math.max(0, 1 - fraction);
  return (
    <View style={{ height: BAR, flexDirection: 'row', gap: 3 }}>
      <View style={{ flex: 1 - coloured, borderRadius: BAR / 2, backgroundColor: night.idle }} />
      {coloured > 0 ? <View style={{ flex: coloured, minWidth: BAR * 1.5, borderRadius: BAR / 2, backgroundColor: colour }} /> : null}
    </View>
  );
}

/**
 * What SpendIQ says over another app, as `LiveBudget.kt` does it on a phone: who speaks, one amount, one fact, one bar and at most one button. Black like
 * the camera and the card it opens, in light and in dark.
 */
export function Banner({ said, onPress, onSkip, onAway }: { said: Said; onPress: () => void; /** Only a banner about a budget has a button. One about a payment that has left doesn't. */ onSkip?: () => void; onAway?: () => void }) {
  const tone = { low: night.low, over: night.over, ok: night.saved }[said.tone];
  const [before, amount, after] = said.title.split(/(₹[\d,.]+)/);
  return (
    <Drop onAway={onAway} style={{ borderRadius: 28, backgroundColor: night.bg, borderWidth: 1, borderColor: night.rim, boxShadow: '0 14px 38px rgba(0,0,0,.34)' }}>
      <Tap accessibilityLabel={`SpendIQ. ${said.title}. ${said.detail}`} onPress={() => { feedback('tick'); onPress(); }} style={{ padding: 16, paddingTop: 12, gap: 10 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, minHeight: 36 }}>
          <Image accessible={false} source={require('../../assets/favicon.png')} style={{ width: 20, height: 20, borderRadius: 6 }} />
          <T size="small" color={night.sub}>{`SpendIQ · ${NOW}`}</T>
        </View>
        <View style={{ gap: 2 }}>
          <T w="m" color={night.ink} style={{ fontSize: 17, lineHeight: 32 }}>{before}{amount ? <T w="s" color={tone} style={{ fontSize: 26, letterSpacing: -0.5 }}>{amount}</T> : null}{after}</T>
          <T size="small" color={night.sub}>{said.detail}</T>
        </View>
        <Bar fraction={said.fraction} over={said.over} colour={tone} />
      </Tap>
      {onSkip ? (
        <Tap onPress={onSkip} style={{ position: 'absolute', right: 12, top: 8, minHeight: 44, justifyContent: 'center' }}>
          <View style={{ paddingHorizontal: 16, paddingVertical: 7, borderRadius: radius.full, backgroundColor: night.ink }}><T w="s" size="small" color={night.onInk}>{skipIt}</T></View>
        </Tap>
      ) : null}
    </Drop>
  );
}

/** The bank's message, as the phone's own Messages app shows it. It follows the phone's look, because it isn't ours. */
export function BankText({ from, body, dark, onAway }: { from: string; body: string; dark: boolean; onAway?: () => void }) {
  const { paper, ink, sub, blue } = outside.text[dark ? 'dark' : 'light'];
  return (
    <Drop onAway={onAway} style={{ borderRadius: 28, backgroundColor: paper, padding: 16, flexDirection: 'row', gap: 12, boxShadow: '0 14px 38px rgba(0,0,0,.26)' }}>
      <View style={{ width: 36, height: 36, borderRadius: 18, backgroundColor: blue, alignItems: 'center', justifyContent: 'center' }}><Icon name="message" size={18} color="#fff" /></View>
      <View style={{ flex: 1, gap: 2 }}>
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', gap: 8 }}><T w="s" color={ink}>{from}</T><T size="small" color={sub}>{NOW}</T></View>
        <T size="small" color={ink}>{body}</T>
      </View>
    </Drop>
  );
}
