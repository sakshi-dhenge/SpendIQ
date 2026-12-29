import { View } from 'react-native';
import Animated, { SlideInUp, SlideOutUp } from 'react-native-reanimated';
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
  const tone = banner[said.tone];
  const [before, amount, after] = said.title.split(/(₹[\d,.]+)/);
  // The colour is what is left or what is over, as in every bar of a budget.
  const coloured = said.over || 1 - said.fraction;
  return (
    <Animated.View accessibilityLiveRegion="polite" entering={reduced ? undefined : SlideInUp.duration(340)} exiting={reduced ? undefined : SlideOutUp.duration(200)}>
      <Tap accessibilityLabel={`${said.title}. ${said.detail}`} onPress={onPress} style={{ borderRadius: radius.card, backgroundColor: banner.bg, padding: 14, paddingBottom: onSkip ? 52 : 16, flexDirection: 'row', gap: 12, boxShadow: '0 12px 32px rgba(17,20,19,.24)' }}>
        <View style={{ width: 28, height: 28, borderRadius: 28 / 2, backgroundColor: tone, alignItems: 'center', justifyContent: 'center' }}><Icon name={said.icon} size={16} color={banner.bg} /></View>
        <View style={{ flex: 1 }}>
          <T w="m" color={banner.ink} numberOfLines={1} style={{ fontSize: 15, lineHeight: 28 }}>{before}{amount ? <T w="s" color={tone} style={{ fontSize: 21, letterSpacing: -0.3 }}>{amount}</T> : null}{after}</T>
          <T size="small" color={banner.sub} numberOfLines={1}>{said.detail}</T>
          <View style={{ height: BAR, marginTop: 10, flexDirection: 'row', gap: 3 }}>
            <View style={{ flex: 1 - coloured, borderRadius: BAR / 2, backgroundColor: banner.within }} />
            {coloured > 0 ? <View style={{ flex: coloured, minWidth: BAR * 1.5, borderRadius: BAR / 2, backgroundColor: tone }} /> : null}
          </View>
        </View>
      </Tap>
      {onSkip ? (
        <Tap onPress={onSkip} style={{ position: 'absolute', left: 54, bottom: 6, minHeight: 44, paddingRight: 24, justifyContent: 'center' }}><T w="s" size="small" color={banner.ink}>{skipIt}</T></Tap>
      ) : null}
    </Animated.View>
  );
}
