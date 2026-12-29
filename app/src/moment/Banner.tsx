import { View } from 'react-native';
import Animated, { FadeInDown } from 'react-native-reanimated';
import type { Pill } from '../guard/types.ts';
import { Icon } from '../ui/Icon.tsx';
import { T, Tap, useReducedMotion } from '../ui/kit.tsx';
import { momentCopy } from '../i18n/moment.ts';
import { outside, radius } from '../ui/tokens.ts';

export type Said = Pick<Pill, 'fraction' | 'over' | 'tone' | 'icon'> & { title: string; detail: string };
const { banner } = outside;
const BAR = 6;
/** In English in every language of the app, like the rest of an alert. */
const { skipIt } = momentCopy['en-IN'];

/** The banner `LiveBudget.kt` drops over another app, for the pretend shop. The amount is large, then one line, then one even bar. */
export function Banner({ said, onPress, onSkip }: { said: Said; onPress: () => void; /** Only a banner about a budget has a button. One about a payment that has left doesn't. */ onSkip?: () => void }) {
  const reduced = useReducedMotion();
  const tone = { low: '#9c5700', over: '#c0281f', ok: '#117845' }[said.tone];
  const [before, amount, after] = said.title.split(/(₹[\d,.]+)/);
  // The colour is what is left or what is over, as in every bar of a budget.
  const coloured = said.over || 1 - said.fraction;
  return (
    <Animated.View accessibilityLiveRegion="polite" entering={reduced ? undefined : FadeInDown.duration(260)}
      style={{ borderRadius: radius.card, backgroundColor: banner.bg, boxShadow: '0 6px 18px rgba(17,20,19,.16)' }}>
      <Tap accessibilityLabel={`${said.title}. ${said.detail}`} onPress={onPress} style={{ paddingHorizontal: 16, paddingBottom: 14, paddingTop: 8 }}>
        <View style={{ flexDirection: 'row', gap: 10, alignItems: 'center', minHeight: 44, paddingRight: onSkip ? 82 : 0 }}>
          <View style={{ width: 28, height: 28, borderRadius: 14, backgroundColor: tone, alignItems: 'center', justifyContent: 'center' }}><Icon name={said.icon} size={16} color={banner.bg} /></View>
          <T w="m" color={banner.ink} style={{ flex: 1, fontSize: 16, lineHeight: 28 }}>{before}{amount ? <T w="s" color={tone} style={{ fontSize: 22, letterSpacing: -0.3 }}>{amount}</T> : null}{after}</T>
        </View>
        <T size="small" color={banner.sub}>{said.detail}</T>
        <View style={{ height: BAR, marginTop: 10, flexDirection: 'row', gap: 3 }}>
          <View style={{ flex: 1 - coloured, borderRadius: BAR / 2, backgroundColor: banner.within }} />
          {coloured > 0 ? <View style={{ flex: coloured, minWidth: BAR * 1.5, borderRadius: BAR / 2, backgroundColor: tone }} /> : null}
        </View>
      </Tap>
      {onSkip ? (
        <Tap onPress={onSkip} style={{ position: 'absolute', right: 12, top: 8, minHeight: 44, justifyContent: 'center' }}>
          <View style={{ paddingHorizontal: 16, paddingVertical: 8, borderRadius: radius.full, backgroundColor: banner.ink }}><T w="s" size="small" color={banner.bg}>{skipIt}</T></View>
        </Tap>
      ) : null}
    </Animated.View>
  );
}
