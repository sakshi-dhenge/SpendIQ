import { router, useFocusEffect } from 'expo-router';
import { useCallback, useMemo, useRef, useState, type ReactNode } from 'react';
import { TextInput, View } from 'react-native';
import Animated, { Easing, useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';
import { ideasFor } from '../brain/now.ts';
import { homeCopy } from '../i18n/home.ts';
import { momentCopy } from '../i18n/moment.ts';
import { useCopy } from '../i18n/useCopy.ts';
import { useNow } from '../state/store.ts';
import { Icon, type IconName } from '../ui/Icon.tsx';
import { feedback, noOutline, T, Tap, useReducedMotion } from '../ui/kit.tsx';
import { air, c, deva, font } from '../ui/tokens.ts';
import { ToneContext } from '../ui/tone.ts';
import { Details, Headline, Others } from './Answer.tsx';
import { Big, Coach, type CoachView } from './Coach.tsx';
import { useSky } from './sky.ts';
import { carry, useLedger, useTalk } from './useTalk.ts';

/** White enough that amber and green words can be read on it over the night sky. */
const PANEL = 'rgba(255,255,255,0.88)';
const TONE = { ...air, button: c.line };

/** The coach on Home, under the amount it talks about. What needs more room than a few lines opens on its own page. */
export function SkyTalk() {
  const { lang, copy } = useCopy();
  const still = useReducedMotion();
  const { tint } = useSky();
  const t = useNow();
  const ledger = useLedger();
  const ideas = useMemo(() => ideasFor(ledger, t), [ledger, t.getTime()]);
  const talk = useTalk(ideas, (h) => { carry(h); router.push({ pathname: '/ask', params: { q: h.read.heard } }); });
  const { asked, a, note, live, listening, thinking, hearing, typing, draft } = talk;
  /** The microphone played a sample question instead of listening. */
  const [sample, setSample] = useState(false);
  const leave = useRef(talk.reset);
  leave.current = talk.reset;
  useFocusEffect(useCallback(() => () => leave.current(), []));

  const send = () => { setSample(false); if (draft.trim()) talk.ask(draft); else talk.stopTyping(); };
  const footnote = sample ? <T size="small" color={air.sub}>{copy.ask.footSample}</T> : null;
  const words: (CoachView & { at: string }) | undefined = listening
    ? { at: `hear-${asked}-${hearing}`, title: <Big size={22}>{asked || (hearing ? copy.ask.listening : momentCopy[lang].thinking)}</Big>, strip: { m: 'voice' }, levels: talk.levels, below: footnote }
    : thinking
      ? { at: 'think', title: <Big size={22}>{asked || copy.ask.checking}</Big>, strip: { m: 'think' }, below: footnote }
      : a
        ? { at: `answer-${talk.turn}`, line: asked ? [asked] : undefined, title: <Headline a={a} small />, below: <><Details a={a} /><Others talk={talk} />{footnote}</> }
        : note ? { at: note, title: <Big size={19}>{note}</Big> } : undefined;
  const label = listening && live ? copy.ask.done : homeCopy[lang].talk;
  return (
    <ToneContext value={TONE}>
      <View style={{ borderRadius: 30, backgroundColor: PANEL, borderWidth: 1, borderColor: c.line, overflow: 'hidden' }}>
        <Grow still={still}>{words ? <View style={{ paddingHorizontal: 18, paddingTop: 18, paddingBottom: 8 }}><Coach {...words} still={still} /></View> : null}</Grow>
        {typing ? (
          <View style={{ flexDirection: 'row', alignItems: 'center', minHeight: 60, paddingLeft: 20, paddingRight: 8 }}>
            <TextInput autoFocus value={draft} onChangeText={talk.setDraft} onSubmitEditing={send} placeholder={copy.ask.typeLabel} placeholderTextColor={c.sub} accessibilityLabel={copy.ask.typeLabel} returnKeyType="send" style={[{ flex: 1, minWidth: 0, height: 52, fontFamily: lang === 'en-IN' ? font.m : deva.m, fontSize: 16, color: c.ink }, noOutline]} />
            <Tap accessibilityLabel={draft.trim() ? copy.ask.typeLabel : copy.close} onPress={send} style={[ROUND, draft.trim() ? { backgroundColor: c.ink } : null]}><Icon name={draft.trim() ? 'send' : 'close'} size={21} color={draft.trim() ? '#fff' : c.sub} /></Tap>
          </View>
        ) : (
          <View style={{ flexDirection: 'row', alignItems: 'center', minHeight: 60, paddingHorizontal: 8 }}>
            <Tap accessibilityLabel={live ? label : `${label}. ${copy.ask.footSample}`} onPress={() => { feedback('tick'); setSample(!live); talk.listen(); }} style={{ flex: 1, minHeight: 60, flexDirection: 'row', alignItems: 'center', gap: 12 }}>
              <View style={[ROUND, { backgroundColor: tint }]}><Icon name={live && hearing ? 'check' : 'mic'} size={21} weight={1.8} /></View>
              <T w="m" style={{ flex: 1, letterSpacing: -0.15 }}>{label}</T>
            </Tap>
            <Small icon="keyboard" label={copy.ask.type} onPress={() => { setSample(false); talk.type(); }} />
            {words ? <Small icon="close" label={copy.close} onPress={talk.reset} /> : null}
          </View>
        )}
      </View>
    </ToneContext>
  );
}

const ROUND = { width: 44, height: 44, borderRadius: 22, alignItems: 'center', justifyContent: 'center' } as const;
const Small = ({ icon, label, onPress }: { icon: IconName; label: string; onPress: () => void }) => <Tap accessibilityLabel={label} onPress={onPress} style={ROUND}><Icon name={icon} size={21} color={c.sub} /></Tap>;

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
