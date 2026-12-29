import { router, usePathname, type Href } from 'expo-router';
import { Fragment, useEffect, useRef, useState, type ComponentRef, type ReactNode } from 'react';
import { Linking, ScrollView, useWindowDimensions, View } from 'react-native';
import Animated, { FadeOut } from 'react-native-reanimated';
import { SafeAreaInsetsContext } from 'react-native-safe-area-context';
import { monthName } from '../core/format.ts';
import { keepCopy } from '../i18n/keep.ts';
import { languageCopy } from '../i18n/language.ts';
import { dayTotals } from '../core/money.ts';
import { momentCopy } from '../i18n/moment.ts';
import { categoryWords } from '../i18n/words.ts';
import { placesCopy } from '../i18n/places.ts';
import { Banner } from '../moment/Banner.tsx';
import { nudgeFor } from '../moment/nudge.ts';
import { Pill } from '../moment/Pill.tsx';
import { pillFor } from '../moment/pillData.ts';
import { world } from '../state/did.ts';
import { ShopHeader, SwiggyHome, useSwiggy } from './Swiggy.tsx';
import { doorCopy } from '../i18n/door.ts';
import { PEOPLE, peopleCopy, type PersonId } from '../i18n/people.ts';
import { LANGS, LANGUAGES } from '../core/langs.ts';
import { talkCopy } from '../i18n/talk.ts';
import { tourCopy, type StopId } from '../i18n/tour.ts';
import { useCopy } from '../i18n/useCopy.ts';
import { foodLeft, openPerson, useChanged, usePerson } from '../state/people.ts';
import { useNow, useStore } from '../state/store.ts';
import { Languages } from './Languages.tsx';
import { StartAgain } from './person.web.tsx';
import { Backdrop } from '../ui/Backdrop.tsx';
import { Icon } from '../ui/Icon.tsx';
import { Button, Chip, OnPage, Section, T, Tap, useReducedMotion } from '../ui/kit.tsx';
import { Rise } from '../ui/night.tsx';
import { hidden, PHONE_BAR, PhoneBar } from '../ui/PhoneBar.tsx';
import { Row } from '../ui/Row.tsx';
import { c, EDGE } from '../ui/tokens.ts';
import { useLook } from '../ui/useLook.ts';
import { useStageState, WIDE } from './stageState.ts';
import { useStepBackOver } from './useStepBack.ts';

const INSETS = { top: PHONE_BAR, bottom: 14, left: 0, right: 0 };

/** From wherever they are, so that the way back from it always leads to Home. */
const open = (href: Href) => {
  if (router.canDismiss()) router.dismissAll();
  router.push(href);
};
const met = () => { usePerson.setState({ met: true }); useStageState.setState({ choosing: false }); };

function usePick() {
  const [failed, setFailed] = useState(false);
  const pick = async (id: PersonId) => { const opened = await openPerson(id); setFailed(!opened); if (opened) met(); return opened; };
  return { failed, pick };
}

/** One true thing about each person. In a month the visitor has changed, that is what its food budget has left now. */
function useLines(): (id: PersonId) => string | undefined {
  const { lang } = useCopy();
  const { id: open, left } = usePerson();
  const demo = useStore((s) => s.demo);
  const changed = useChanged();
  return (id) => {
    const now = demo && id === open ? (changed ? foodLeft() : undefined) : left[id];
    if (now === undefined) return peopleCopy[lang][id].line;
    if (!now) return undefined;
    const words = categoryWords(lang, { id: 'food', name: now.name });
    const said = now.amount < 0 ? momentCopy[lang].nowOver(-now.amount, words) : momentCopy[lang].leftNow(now.amount, words);
    // Like the lines beside it, which end without a stop.
    return said.replace(/[.।]$/, '');
  };
}

function People({ label, onPick }: { label?: string; onPick: (id: PersonId) => void }) {
  const { lang, copy } = useCopy();
  const open = usePerson((s) => s.id);
  const demo = useStore((s) => s.demo);
  const lineOf = useLines();
  return (
    <View accessibilityRole="radiogroup" accessibilityLabel={copy.stage.whose}>
      <Section label={label}>
        {PEOPLE.map(({ id }, i) => {
          const on = demo && id === open;
          return <Row key={id} first={!i} title={<T w={on ? 's' : 'm'}>{peopleCopy[lang][id].name}</T>} note={lineOf(id)} arrow="none" right={on ? <Icon name="check" size={20} /> : null} onPress={() => onPick(id)} />;
        })}
      </Section>
    </View>
  );
}

/** "Change person", on a phone. It lies over the page it was asked from, and Back shows that page again. */
function Choose() {
  const { lang, copy } = useCopy();
  const say = copy.stage;
  const { pick, failed } = usePick();
  const goTo = useStepBackOver(() => useStageState.setState({ choosing: false }));
  return (
    <View style={{ position: 'absolute', inset: 0, backgroundColor: c.page }}>
      <Backdrop />
      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ flexGrow: 1, gap: 16, paddingTop: 12, paddingBottom: 24, paddingHorizontal: EDGE }}>
        <OnPage>
          <View style={{ minHeight: 44, flexDirection: 'row', alignItems: 'center' }}>
            <Tap accessibilityLabel={copy.back} onPress={() => goTo(() => useStageState.setState({ choosing: false }))} style={{ width: 44, height: 44, marginLeft: -19, alignItems: 'center', justifyContent: 'center' }}><Icon name="back" size={24} /></Tap>
            <T size="h1" w="s" accessibilityRole="header" style={{ flex: 1 }}>{say.whose}</T>
          </View>
        </OnPage>
        <People onPick={(id) => goTo(() => pick(id))} />
        <OnPage><T size="small" color={c.onSky} accessibilityLiveRegion="polite">{failed ? say.failed : `${say.foot} ${keepCopy[lang].line}`}</T></OnPage>
      </ScrollView>
    </View>
  );
}

const nothing = () => {};
/** The phone of the first page: drawn as wide as a real one, made to fit, and faded out below the first dishes. */
const PHONE = 402;
const PEEK = 306;
const BEZEL = 9;
const FADE = { maskImage: 'linear-gradient(#000 74%, transparent)' } as object;

/** The top of a phone with Swiggy open, just as it is a tap later: the pill around the camera, and what SpendIQ says of the budget. Its Skip it does what it says. */
function PhoneTop({ onPress, onSkip }: { onPress: () => void; onSkip: () => void }) {
  const swiggy = useSwiggy();
  const { lang } = useCopy();
  const { categories, spends } = useStore();
  const t = useNow();
  const food = categories.find((x) => x.id === 'food') ?? categories[0];
  const { month, today } = dayTotals(food, spends, t);
  const pill = pillFor(food, month, today);
  const nudge = nudgeFor(world(), food, t);
  const scale = (useWindowDimensions().width - 2 * EDGE) / PHONE;
  return (
    <View>
      <Tap accessibilityLabel={doorCopy[lang].tryIt} onPress={onPress} style={[{ height: PEEK * scale, overflow: 'hidden' }, FADE]}>
        <View ref={(el) => { if (el) (el as unknown as HTMLElement).inert = true; }} {...hidden} pointerEvents="none" style={{ width: PHONE, height: PEEK * 2, transformOrigin: '0 0', transform: [{ scale }], borderRadius: 52, borderWidth: BEZEL, borderColor: '#101211', backgroundColor: swiggy.paper, overflow: 'hidden' }}>
          <View style={{ backgroundColor: swiggy.warm }}><PhoneBar at={t} ink={swiggy.ink}><Pill data={pill} startSmall onPress={nothing} /></PhoneBar></View>
          <ShopHeader leave={nothing} />
          <SwiggyHome visit={nothing} />
          {nudge ? (
            <View style={{ position: 'absolute', top: PHONE_BAR + 4, left: 8, right: 8 }}>
              <Banner said={{ fraction: pill.fraction, over: pill.over, tone: pill.tone, icon: pill.icon, title: nudge.title, detail: nudge.detail }} onPress={nothing} onSkip={nothing} />
            </View>
          ) : null}
        </View>
      </Tap>
      {nudge ? <Tap accessibilityLabel={momentCopy['en-IN'].skipIt} onPress={onSkip} style={{ position: 'absolute', top: (BEZEL + PHONE_BAR + 8) * scale, right: (BEZEL + 8) * scale, width: 112 * scale, height: 52 * scale }} /> : null}
    </View>
  );
}

/** On a phone there is no room beside the app, so a page comes before it: what the app is, seen at work, and one thing to do. It lies over Home, which is ready underneath. */
function First() {
  const { lang, copy } = useCopy();
  const say = copy.stage;
  const door = doorCopy[lang];
  const still = useReducedMotion();
  const month = monthName(useNow(), lang);
  const { pick, failed } = usePick();
  const [choosing, setChoosing] = useState(false);
  const go = (href: Href) => () => { met(); open(href); };
  return (
    <Animated.View exiting={still ? undefined : FadeOut.duration(220)} style={{ position: 'absolute', inset: 0, backgroundColor: c.page }}>
      <Backdrop />
      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ flexGrow: 1, gap: 24, paddingTop: 12, paddingBottom: 24, paddingHorizontal: EDGE }}>
        <View style={{ gap: 16 }}>
          <OnPage>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 12 }}>
              <T w="s">SpendIQ</T>
              <Tap accessibilityLabel={`${languageCopy[lang].title}. ${LANGUAGES[lang].name}`} accessibilityState={{ expanded: choosing }} onPress={() => setChoosing(!choosing)} style={{ minHeight: 44, flexDirection: 'row', alignItems: 'center', gap: 4 }}>
                <T size="small" w="m">{LANGUAGES[lang].name}</T><Icon name={choosing ? 'up' : 'down'} size={16} />
              </Tap>
            </View>
          </OnPage>
          {choosing ? <Section><Languages onDone={() => setChoosing(false)} /></Section> : null}
          <OnPage style={{ gap: 8 }}>
            <T size="title" w="s" accessibilityRole="header">{say.tagline}</T>
            <T color={c.onSky}>{door.what}</T>
          </OnPage>
          <PhoneTop onPress={go('/shop')} onSkip={go('/shop?show=skip')} />
          <Button label={door.tryIt} onPress={go('/shop')} />
        </View>
        <Section>
          <Row first title={talkCopy[lang].ask} note={tourCopy[lang]('').sarvam(LANGS.length)} onPress={go('/ask?type=1')} />
          <Row title={say.month(month)} onPress={go('/recap')} />
          <Row title={say.look} onPress={() => { met(); router.replace('/'); }} />
        </Section>
        {PEOPLE.length > 1 ? (
          <People label={say.whose} onPick={(id) => void pick(id)} />
        ) : null}
        <OnPage style={{ gap: 8 }}>
          <T size="small" color={c.onSky} accessibilityLiveRegion="polite">{failed ? say.failed : `${say.foot} ${keepCopy[lang].line}`}</T>
          <T size="small" color={c.onSky}>{placesCopy[lang].shop.pretend}</T>
        </OnPage>
      </ScrollView>
    </Animated.View>
  );
}

/** One stop for each thing the app does. `at` are the pages of the phone that belong to it. */
const TOUR: { id: StopId; href: Href; at: string[] }[] = [
  { id: 'before', href: '/shop', at: ['/shop'] },
  { id: 'ask', href: '/ask?type=1', at: ['/ask', '/chats'] },
  { id: 'calendar', href: '/calendar', at: ['/calendar'] },
  { id: 'goals', href: '/goal', at: ['/goal'] },
  { id: 'month', href: '/recap', at: ['/recap', '/story'] },
  { id: 'home', href: '/', at: ['/'] },
  { id: 'sees', href: '/sees', at: ['/sees'] },
];
const LINKS = { android: 'https://sakshi-dhenge.github.io/SpendIQ/', code: 'https://github.com/sakshi-dhenge/SpendIQ' } as const;

/**
 * The features, one open at a time, and the phone beside them is on its page. It works both ways: opening one moves the phone, and
 * moving around in the phone opens the one that explains where they are.
 */
function Tour({ compact }: { compact?: boolean }) {
  const { lang } = useCopy();
  const say = tourCopy[lang](monthName(useNow(), lang));
  const openBudget = useStageState((s) => s.openBudget);
  const person = usePerson((s) => s.id);
  const question = peopleCopy[lang][person].asks[person === 'sample' ? 1 : 0];
  const path = usePathname();
  const [on, setOn] = useState<StopId>(() => TOUR.find((x) => x.at.includes(path))?.id ?? 'home');
  useEffect(() => { const here = TOUR.find((x) => x.at.includes(path)); if (here) setOn(here.id); }, [path]);
  const go = ({ id, href }: (typeof TOUR)[number]) => {
    setOn(id);
    if (router.canDismiss()) router.dismissAll();
    router.navigate(href);
  };
  const act = (id: StopId) => {
    switch (id) {
      case 'before': return openBudget ? openBudget() : open('/shop?show=budget');
      case 'ask': return router.replace({ pathname: '/ask', params: { q: question } });
      case 'calendar': return router.push('/where');
      case 'goals': return router.push('/ways');
      case 'month': return router.replace('/recap?page=1');
      case 'home': return router.push('/accounts');
      case 'sees': return router.replace('/sees?show=budgets');
    }
  };
  return (
    <Section label={say.tour}>
      {TOUR.map((x, i) => (
        <Row key={x.id} first={!i} compact={compact} title={<T w={on === x.id ? 's' : 'm'}>{say.stops[x.id].name}</T>} open={on === x.id} onPress={() => go(x)}>
          <T color={c.sub}>{say.stops[x.id].text}</T>
          <View style={{ alignSelf: 'flex-start' }}><Chip label={x.id === 'ask' ? question : say.stops[x.id].go} onPress={() => act(x.id)} /></View>
        </Row>
      ))}
    </Section>
  );
}

/** Whose month is in the phone, the language, and the two places to go from here. */
function Around() {
  const { lang, copy } = useCopy();
  const say = copy.stage;
  const tour = tourCopy[lang]('');
  const [choosing, setChoosing] = useState(false);
  const { pick, failed } = usePick();
  return (
    <View style={{ gap: 12 }}>
      {PEOPLE.length > 1 ? (
        <People label={say.whose} onPick={(id) => void pick(id)} />
      ) : null}
      <Section>
        <Row first title={tour.language} note={tour.sarvam(LANGS.length)} right={<T color={c.sub}>{LANGUAGES[lang].name}</T>} open={choosing} onPress={() => setChoosing(!choosing)}>
          <Languages onDone={() => setChoosing(false)} />
        </Row>
        <StartAgain />
      </Section>
      <OnPage style={{ gap: 12, paddingTop: 4 }}>
        <T size="small" color={c.onSky} accessibilityLiveRegion="polite">{failed ? say.failed : `${say.foot} ${keepCopy[lang].line}`}</T>
        <View style={{ flexDirection: 'row', gap: 20 }}>
          {(['android', 'code'] as const).map((x) => (
            <Tap key={x} accessibilityRole="link" onPress={() => void Linking.openURL(LINKS[x])} style={{ minHeight: 44, flexDirection: 'row', alignItems: 'center', gap: 4 }}>
              <T size="small" w="s">{tour[x]}</T><Icon name="next" size={14} />
            </Tap>
          ))}
        </View>
      </OnPage>
    </View>
  );
}

/** From this width the people have a side of their own. */
const THREE = 1180;

/** The demo's way in. On a wide browser the app is in a phone between what it does and whose month it shows. On a phone a first page comes before it, once. */
export function Stage({ children }: { children: ReactNode }) {
  const { width, height } = useWindowDimensions();
  const { lang, copy } = useCopy();
  const say = copy.stage;
  const t = useNow();
  const still = useReducedMotion();
  const { covered, choosing } = useStageState();
  const { met: seen, turn } = usePerson();
  const path = usePathname();
  const shopping = path === '/shop';
  const dark = useLook() === 'dark';
  const demo = useStore((s) => s.demo);
  const behind = useRef<ComponentRef<typeof View>>(null);
  const narrow = width < WIDE;
  const first = narrow && demo && !seen && path === '/';
  const hiddenApp = first || (narrow && choosing);
  useEffect(() => {
    const el = behind.current as unknown as HTMLElement | null;
    if (el) el.inert = hiddenApp;
  }, [hiddenApp]);
  useEffect(() => {
    if (typeof document === 'undefined' || document.getElementById('spendiq-focus')) return;
    const style = document.createElement('style');
    style.id = 'spendiq-focus';
    style.textContent = '[role="button"]:focus:not(:focus-visible),[role="tab"]:focus:not(:focus-visible),[role="link"]:focus:not(:focus-visible),[role="radio"]:focus:not(:focus-visible),[role="switch"]:focus:not(:focus-visible){outline:none}[role="button"]:focus-visible,[role="tab"]:focus-visible,[role="link"]:focus-visible,[role="radio"]:focus-visible,[role="switch"]:focus-visible{outline:2px solid currentColor;outline-offset:2px;border-radius:8px}';
    document.head.appendChild(style);
  }, []);
  // On a phone's first paint, let the intro screen draw and accept taps before mounting Home underneath it.
  const [under, setUnder] = useState(!first);
  useEffect(() => {
    if (!first) { setUnder(true); return; }
    const id = setTimeout(() => setUnder(true), 1500);
    return () => clearTimeout(id);
  }, [first]);
  useEffect(() => {
    if (seen || !demo || width < WIDE || path !== '/') return;
    met();
    router.push('/shop');
  }, [seen, demo, width, path]);
  const app = <Fragment key={turn}>{children}</Fragment>;
  if (narrow) {
    return <><View ref={behind} aria-hidden={hiddenApp} style={{ flex: 1 }}>{under ? app : null}</View>{choosing ? <Choose /> : first ? <First /> : null}</>;
  }
  /** As tall as the window allows, up to a little larger than life. */
  const short = height < 780;
  const scale = Math.min(1.15, (height - (short ? 32 : 48)) / 868);
  const three = width >= THREE;
  // Both sides share what the phone leaves, so the phone is in the middle of the window.
  const side = { flex: 1, height } as const;
  const inner = (max: number, end?: boolean) => ({ width: '100%', maxWidth: max, alignSelf: end ? 'flex-end' : 'flex-start', paddingVertical: short ? 16 : 24, gap: short ? 8 : 24 }) as const;
  return (
    <View style={{ flex: 1, backgroundColor: c.page }}>
      <Backdrop />
      <View style={{ flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: Math.min(88, width * (width < 1360 ? 0.03 : 0.045)), paddingHorizontal: width < 1360 ? 24 : 32 }}>
        <ScrollView showsVerticalScrollIndicator={!three} style={three ? side : { maxWidth: 400, height }} contentContainerStyle={inner(424, true)}>
          <Rise still={still}>
            <OnPage style={{ gap: short ? 4 : 8 }}>
              <T size="big" w="s">SpendIQ</T>
              <T size="title" w="s" accessibilityRole="header" style={height < 760 || width < 1400 ? undefined : { fontSize: 38, lineHeight: 46, letterSpacing: -0.9 }}>{say.tagline}</T>
              <T color={c.onSky}>{doorCopy[lang].what}</T>
            </OnPage>
          </Rise>
          <Rise still={still} wait={120}><Tour compact={short} /></Rise>
          {!three && shopping ? <OnPage><T size="small" color={c.onSky}>{placesCopy[lang].shop.pretend}</T></OnPage> : null}
          {three ? null : <Rise still={still} wait={200}><Around /></Rise>}
        </ScrollView>
        <View style={{ width: 414 * scale, height: 868 * scale, flexShrink: 0 }}>
          <View style={{ width: 414, height: 868, borderRadius: 58, backgroundColor: dark ? '#25272c' : '#101211', padding: 12, transformOrigin: '0 0', transform: [{ scale }], boxShadow: dark ? '0 40px 90px -20px rgba(0,0,0,.7)' : '0 40px 90px -24px rgba(24,32,60,.5)' }}>
            <View style={{ flex: 1, borderRadius: 46, overflow: 'hidden', backgroundColor: c.page }}>
              <SafeAreaInsetsContext.Provider value={INSETS}>{app}</SafeAreaInsetsContext.Provider>
              {covered || shopping ? null : <View pointerEvents="none" style={{ position: 'absolute', top: 0, left: 0, right: 0 }}><PhoneBar at={t} ink={c.ink} /></View>}
              <View pointerEvents="none" style={{ position: 'absolute', top: 17, left: 188, width: 14, height: 14, borderRadius: 7, backgroundColor: '#0b0d0f', borderWidth: 3, borderColor: '#1b2025' }} />
            </View>
          </View>
        </View>
        {three ? (
          <ScrollView showsVerticalScrollIndicator={false} style={side} contentContainerStyle={{ ...inner(336), paddingTop: short ? 16 : Math.max(24, (height - 560) / 2) }}>
            <Rise still={still} wait={200}><Around /></Rise>
            {shopping ? <OnPage><T size="small" color={c.onSky}>{placesCopy[lang].shop.pretend}</T></OnPage> : null}
          </ScrollView>
        ) : null}
      </View>
    </View>
  );
}
