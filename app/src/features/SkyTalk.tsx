import { router, useFocusEffect } from 'expo-router';
import { useCallback, useMemo, useRef, type ReactNode } from 'react';
import { TextInput, View } from 'react-native';
import Animated, { Easing, useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';
import { ideasFor } from '../brain/now.ts';
import { homeCopy } from '../i18n/home.ts';
import { useCopy } from '../i18n/useCopy.ts';
import { useNow } from '../state/store.ts';
import { Round, T, Tap, typed, useReducedMotion } from '../ui/kit.tsx';
import { air, c, PAD } from '../ui/tokens.ts';
import { ToneContext } from '../ui/tone.ts';
import { Details, Headline, Others } from './Answer.tsx';
import { Big, Coach, type CoachView } from './Coach.tsx';
import { carry, useLedger, useTalk } from './useTalk.ts';

const TONE = { ...air, button: c.soft };
const BAR = 56;

/**
 * Typing to the coach on Home, under the amount it talks about. Speaking is the black button at the bottom, so there is one
 * way in for each. What needs more room than a few lines opens on its own page.
 */
export function SkyTalk() {
  const { lang, copy } = useCopy();
  const still = useReducedMotion();
  const t = useNow();
  const ledger = useLedger();
  const ideas = useMemo(() => ideasFor(ledger, t), [ledger, t.getTime()]);
  const talk = useTalk(ideas, (h) => { carry(h); router.push({ pathname: '/ask', params: { q: h.read.heard } }); });
  const { asked, a, note, thinking, typing, draft } = talk;
  const leave = useRef(talk.reset);
  leave.current = talk.reset;
  useFocusEffect(useCallback(() => () => leave.current(), []));

  const send = () => (draft.trim() ? talk.ask(draft) : talk.stopTyping());
  const words: (CoachView & { at: string }) | undefined = thinking
    ? { at: 'think', title: <Big small>{asked || copy.ask.checking}</Big>, strip: { m: 'think' } }
    : a
      ? { at: `answer-${talk.turn}`, line: asked ? [asked] : undefined, title: <Headline a={a} small />, below: <><Details a={a} /><Others talk={talk} /></> }
      : note ? { at: note, title: <Big small>{note}</Big> } : undefined;
  return (
    <ToneContext value={TONE}>
      <View style={{ borderRadius: BAR / 2, backgroundColor: c.panel, overflow: 'hidden' }}>
        <Grow still={still}>{words ? <View style={{ paddingHorizontal: PAD, paddingTop: PAD, paddingBottom: 8 }}><Coach {...words} still={still} /></View> : null}</Grow>
        {typing ? (
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, minHeight: BAR, paddingLeft: PAD, paddingRight: 8 }}>
            <TextInput autoFocus value={draft} onChangeText={talk.setDraft} onSubmitEditing={send} placeholder={copy.ask.typeLabel} placeholderTextColor={c.sub} accessibilityLabel={copy.ask.typeLabel} returnKeyType="send" style={[typed(lang), { flex: 1, minWidth: 0, height: BAR }]} />
            <Round icon={draft.trim() ? 'send' : 'close'} label={draft.trim() ? copy.ask.typeLabel : copy.close} onPress={send} fill={draft.trim() ? c.ink : c.soft} color={draft.trim() ? c.page : c.ink} />
          </View>
        ) : (
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, minHeight: BAR, paddingLeft: PAD, paddingRight: 8 }}>
            <Tap accessibilityLabel={copy.ask.type} onPress={talk.type} style={{ flex: 1, minHeight: BAR, justifyContent: 'center' }}><T w="m" color={c.sub}>{homeCopy[lang].talk}</T></Tap>
            {words ? <Round icon="close" label={copy.close} onPress={talk.reset} /> : null}
          </View>
        )}
      </View>
    </ToneContext>
  );
}

/** Takes the height of what is inside, and moves there when that changes. */
function Grow({ still, children }: { still: boolean; children: ReactNode }) {
  const height = useSharedValue(0);
  const style = useAnimatedStyle(() => ({ height: height.value }));
  return (
    <Animated.View style={[{ overflow: 'hidden' }, style]}>
      <View onLayout={(e) => { const to = e.nativeEvent.layout.height; height.value = still ? to : withTiming(to, { duration: 280, easing: Easing.out(Easing.cubic) }); }} style={{ position: 'absolute', top: 0, left: 0, right: 0 }}>{children}</View>
    </Animated.View>
  );
}
