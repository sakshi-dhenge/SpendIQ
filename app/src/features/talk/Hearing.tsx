import { useEffect, useState } from 'react';
import { View } from 'react-native';
import Animated, { FadeIn, FadeOut } from 'react-native-reanimated';
import { talkCopy } from '../../i18n/talk.ts';
import { useCopy } from '../../i18n/useCopy.ts';
import { Backdrop } from '../../ui/Backdrop.tsx';
import { feedback, Round, T } from '../../ui/kit.tsx';
import { c, radius, TEXT } from '../../ui/tokens.ts';
import { caughtUp, NEXT_MS } from './catchUp.ts';
import type { Talk } from './useChat.ts';
import { Voice } from './Voice.tsx';

const STOP = 72;
/** More than this is set a step smaller, so a long question is still seen whole. */
const LONG = 90;

/**
 * While they speak there is nothing else: their words large on the sky as they are heard, their voice under them, and the one
 * button that ends it. Words arrive in bursts and are let out one at a time. It lies over the page, so nothing there moves.
 */
export function Hearing({ talk, top, bottom, still }: { talk: Talk; /** Where the line with his name ends. */ top: number; bottom: number; still: boolean }) {
  const { lang, copy } = useCopy();
  const say = talkCopy[lang];
  const all = talk.saying.split(/\s+/).filter(Boolean);
  const [out, setOut] = useState(0);
  const now = still ? all.length : Math.min(out, all.length);
  useEffect(() => {
    if (now >= all.length) return undefined;
    const timer = setTimeout(() => setOut(caughtUp(now, all.length)), NEXT_MS);
    return () => clearTimeout(timer);
  }, [now, all.length]);
  const done = talk.live ? copy.ask.done : copy.ask.sampleLabel;
  return (
    <Animated.View entering={still ? undefined : FadeIn.duration(200)} exiting={still ? undefined : FadeOut.duration(200)} style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0 }}>
      <Backdrop />
      <View style={{ flex: 1, paddingTop: top + 24, paddingBottom: bottom, paddingHorizontal: TEXT, gap: 24 }}>
        {/* The newest line is always on show, however long they talk. */}
        <View accessibilityLiveRegion="polite" style={{ flex: 1, justifyContent: 'center', overflow: 'hidden' }}>
          <T size={talk.saying.length > LONG ? 'h1' : 'title'} w="s" style={{ textAlign: 'center' }}>{all.slice(0, now).join(' ') || ' '}</T>
        </View>
        {/* Flat until the microphone is really open, so nobody talks to a closed one. */}
        <View accessible accessibilityLabel={say.listening} style={{ width: 200, alignSelf: 'center' }}><Voice doing="voice" levels={talk.levels} height={64} color={c.ink} still={still || !talk.hearing} /></View>
        <View style={{ alignItems: 'center', gap: 12 }}>
          <View style={{ alignSelf: 'stretch', alignItems: 'center', justifyContent: 'center' }}>
            <Round icon={<View style={{ width: 24, height: 24, borderRadius: radius.mark / 2, backgroundColor: c.page }} />} size={STOP} label={done} onPress={() => { feedback('tick'); talk.listen(); }} fill={c.ink} color={c.page} />
            <View style={{ position: 'absolute', left: 0 }}><Round icon="close" size={44} label={copy.close} onPress={talk.stop} /></View>
          </View>
          <T size="small" w="m" color={c.onSky} style={{ textAlign: 'center', opacity: talk.live && talk.hearing ? 1 : 0 }}>{say.tapWhenDone}</T>
        </View>
      </View>
    </Animated.View>
  );
}
