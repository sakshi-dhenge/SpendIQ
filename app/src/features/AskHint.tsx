import { router } from 'expo-router';
import { View } from 'react-native';
import { homeCopy } from '../i18n/home.ts';
import { useCopy } from '../i18n/useCopy.ts';
import { useDid } from '../state/did.ts';
import { Icon } from '../ui/Icon.tsx';
import { T, Tap } from '../ui/kit.tsx';
import { c } from '../ui/tokens.ts';

/** One example beside the microphone, because nobody guesses what it can do. It floats over the page, and leaves once they have asked anything. */
export function AskHint() {
  const { lang } = useCopy();
  const seen = useDid((s) => !!s.said.ask);
  const say = homeCopy[lang];
  if (seen) return null;
  return (
    <View style={{ position: 'absolute', left: 40, right: 14, bottom: 6, alignItems: 'flex-end', pointerEvents: 'box-none' }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', backgroundColor: c.card, borderRadius: 18, paddingLeft: 16, boxShadow: '0 6px 24px rgba(17,20,19,.16)' }}>
        <Tap onPress={() => router.push({ pathname: '/ask', params: { q: say.hintSay } })} style={{ minHeight: 48, justifyContent: 'center', flexShrink: 1 }}>
          <T size="small">{`${say.hint} “${say.hintSay}”`}</T>
        </Tap>
        <Tap accessibilityLabel={say.dismiss} onPress={() => useDid.getState().say('ask')} style={{ width: 40, height: 48, alignItems: 'center', justifyContent: 'center' }}><Icon name="close" size={16} color={c.sub} /></Tap>
      </View>
      <View style={{ width: 12, height: 12, backgroundColor: c.card, transform: [{ rotate: '45deg' }], marginTop: -7, marginRight: 22 }} />
    </View>
  );
}
