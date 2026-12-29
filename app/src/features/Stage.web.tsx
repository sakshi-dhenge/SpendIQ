import { router, usePathname, type Href } from 'expo-router';
import { Fragment, useState, type ReactNode } from 'react';
import { ScrollView, useWindowDimensions, View } from 'react-native';
import Animated, { FadeOut } from 'react-native-reanimated';
import { SafeAreaInsetsContext } from 'react-native-safe-area-context';
import { clockDigits, monthName } from '../core/format.ts';
import { PEOPLE, peopleCopy, type PersonId } from '../i18n/people.ts';
import { talkCopy } from '../i18n/talk.ts';
import { useCopy } from '../i18n/useCopy.ts';
import { openPerson, usePerson } from '../state/people.ts';
import { useNow, useStore } from '../state/store.ts';
import { Backdrop } from '../ui/Backdrop.tsx';
import { Button, OnPage, Section, T, Tap, useReducedMotion } from '../ui/kit.tsx';
import { Row } from '../ui/Row.tsx';
import { c, EDGE } from '../ui/tokens.ts';
import { useLook } from '../ui/useLook.ts';
import { useStageState, WIDE } from './stageState.ts';

const INSETS = { top: 44, bottom: 14, left: 0, right: 0 };

/** From wherever they are, so that the way back from it always leads to Home. */
const open = (href: Href) => {
  if (router.canDismiss()) router.dismissAll();
  router.push(href);
};
const met = () => { usePerson.setState({ met: true }); useStageState.setState({ choosing: false }); };

/** The three things to try first. Only the first is filled. */
function Doors({ sky }: { /** Straight on the sky, where a quiet button is as white as a card. */ sky?: boolean }) {
  const { lang, copy } = useCopy();
  const say = copy.stage;
  const month = monthName(useNow(), lang);
  const shopping = usePathname() === '/shop';
  const quiet = sky ? { backgroundColor: c.panel } : undefined;
  const go = (href: Href) => () => { met(); open(href); };
  return (
    <View style={{ gap: 8 }}>
      {shopping ? <Button label={say.back} onPress={() => router.replace('/')} /> : <Button label={say.open} onPress={go('/shop')} />}
      <Button kind="soft" label={talkCopy[lang].ask} style={quiet} onPress={go('/ask?type=1')} />
      <Button kind="soft" label={say.month(month)} style={quiet} onPress={go('/recap')} />
    </View>
  );
}

function usePick() {
  const [failed, setFailed] = useState(false);
  const pick = async (id: PersonId) => { const opened = await openPerson(id); setFailed(!opened); if (opened) met(); };
  return { failed, pick };
}

/** On a phone there is no room beside the app, so the panel is a page before it. It lies over Home, which is ready underneath. */
function First() {
  const { lang, copy } = useCopy();
  const say = copy.stage;
  const still = useReducedMotion();
  const { pick, failed } = usePick();
  return (
    <Animated.View exiting={still ? undefined : FadeOut.duration(220)} style={{ position: 'absolute', inset: 0, backgroundColor: c.page }}>
      <Backdrop />
      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ flexGrow: 1, justifyContent: 'space-between', gap: 24, paddingTop: 48, paddingBottom: 24, paddingHorizontal: EDGE }}>
        <OnPage style={{ gap: 4 }}>
          <T size="title" w="s" accessibilityRole="header">SpendIQ</T>
          <T size="big">{say.tagline}</T>
        </OnPage>
        <View style={{ gap: 24 }}>
          <Doors sky />
          {PEOPLE.length > 1 ? (
            <Section label={say.whose}>
              {PEOPLE.map(({ id }, i) => <Row key={id} first={!i} title={peopleCopy[lang][id].name} note={peopleCopy[lang][id].line} onPress={() => void pick(id)} />)}
            </Section>
          ) : null}
          <View style={{ gap: 8 }}>
            <OnPage><T size="small" color={c.onSky} accessibilityLiveRegion="polite">{failed ? say.failed : say.foot}</T></OnPage>
            <Button kind="soft" label={say.look} onPress={() => { met(); router.replace('/'); }} />
          </View>
        </View>
      </ScrollView>
    </Animated.View>
  );
}

/** The demo's way in. On a wide browser the app sits in a phone with the panel beside it, and on a phone the panel comes first, once. */
export function Stage({ children }: { children: ReactNode }) {
  const { width, height } = useWindowDimensions();
  const { lang, copy } = useCopy();
  const say = copy.stage;
  const t = useNow();
  const { covered, choosing } = useStageState();
  const { id, met: seen, turn } = usePerson();
  const demo = useStore((x) => x.demo);
  const path = usePathname();
  const shopping = path === '/shop';
  const dark = useLook() === 'dark';
  const { pick, failed } = usePick();
  const app = <Fragment key={turn}>{children}</Fragment>;
  if (width < WIDE) {
    const first = choosing || (!seen && path === '/');
    return <><View aria-hidden={first} style={{ flex: 1 }}>{app}</View>{first ? <First /> : null}</>;
  }
  const scale = Math.min(1, (height - 32) / 868);
  /** A small laptop's window. Closer together, all of the panel still fits. */
  const low = height < 720;
  // The shop is white in the dark look too.
  const drawn = shopping ? '#14161c' : c.ink;
  return (
    <View style={{ flex: 1, backgroundColor: dark ? '#08090b' : '#e4e7e4', flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: Math.min(96, width * 0.07) }}>
      <ScrollView showsVerticalScrollIndicator={false} style={{ flexGrow: 0, width: 352, maxHeight: height }} contentContainerStyle={{ gap: low ? 16 : 24, paddingVertical: low ? 12 : 24, paddingHorizontal: 16 }}>
        <View style={{ gap: 8 }}>
          <T w="s" accessibilityRole="header" style={{ fontSize: 40, lineHeight: 44, letterSpacing: -1.6 }}>SpendIQ</T>
          <T size="big" color={c.sub}>{say.tagline}</T>
        </View>
        <Doors />
        {PEOPLE.length > 1 ? (
          <View accessibilityRole="radiogroup" accessibilityLabel={say.whose} style={{ gap: 2 }}>
            <T size="small" w="m" color={c.sub} style={{ marginBottom: 6 }}>{say.whose}</T>
            {PEOPLE.map((x) => {
              const on = demo && x.id === id;
              const who = peopleCopy[lang][x.id];
              return (
                <Tap key={x.id} accessibilityRole="radio" aria-checked={on} onPress={() => void pick(x.id)} style={{ minHeight: low ? 48 : 56, borderRadius: 16, paddingVertical: low ? 4 : 8, paddingHorizontal: 16, marginHorizontal: -16, backgroundColor: !on ? 'transparent' : dark ? c.track : '#fff', justifyContent: 'center' }}>
                  <T w={on ? 's' : 'm'}>{who.name}</T>
                  <T size="small" color={c.sub}>{who.line}</T>
                </Tap>
              );
            })}
          </View>
        ) : null}
        <T size="small" color={c.sub} accessibilityLiveRegion="polite">{failed ? say.failed : say.foot}</T>
      </ScrollView>
      <View style={{ width: 414 * scale, height: 868 * scale }}>
        <View style={{ width: 414, height: 868, borderRadius: 58, backgroundColor: dark ? '#25272c' : '#101211', padding: 12, transformOrigin: '0 0', transform: [{ scale }], boxShadow: '0 40px 80px -30px rgba(17,20,19,.45)' }}>
          <View style={{ flex: 1, borderRadius: 46, overflow: 'hidden', backgroundColor: c.page }}>
            <SafeAreaInsetsContext.Provider value={INSETS}>{app}</SafeAreaInsetsContext.Provider>
            <View pointerEvents="none" style={{ position: 'absolute', top: 0, left: 0, right: 0, height: 44, opacity: covered ? 0 : 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 26 }}>
              <T w="s" style={{ fontSize: 14, opacity: shopping ? 0 : 1 }}>{clockDigits(t)}</T>
              <View style={{ width: 24, height: 12, borderRadius: 4, borderWidth: 1.5, borderColor: drawn, padding: 1.5 }}><View style={{ width: '72%', height: '100%', borderRadius: 1.5, backgroundColor: drawn }} /></View>
            </View>
            <View pointerEvents="none" style={{ position: 'absolute', top: 17, left: 188, width: 14, height: 14, borderRadius: 7, backgroundColor: '#0b0d0f', borderWidth: 3, borderColor: '#1b2025' }} />
          </View>
        </View>
      </View>
    </View>
  );
}
