import { router, usePathname, type Href } from 'expo-router';
import { Fragment, useEffect, useRef, useState, type ComponentRef, type ReactNode } from 'react';
import { Linking, ScrollView, useWindowDimensions, View } from 'react-native';
import Animated, { FadeOut } from 'react-native-reanimated';
import { SafeAreaInsetsContext } from 'react-native-safe-area-context';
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
import { PEOPLE } from '../i18n/people.ts';
import { whoCopy, youCopy, type Who } from '../i18n/you.ts';
import { LANGUAGES } from '../core/langs.ts';
import { tourCopy } from '../i18n/tour.ts';
import { useCopy } from '../i18n/useCopy.ts';
import { foodLeft, openPerson, useChanged, usePerson } from '../state/people.ts';
import { useNow, useStore } from '../state/store.ts';
import { Guide, GuideRows, Links, LINKS } from './Guide.web.tsx';
import { Scan } from './Scan.web.tsx';
import { Languages } from './Languages.tsx';
import { StartAgain } from './person.web.tsx';
import { Backdrop } from '../ui/Backdrop.tsx';
import { Icon } from '../ui/Icon.tsx';
import { Logo } from '../ui/Logo.tsx';
import { Button, OnPage, Section, T, Tap, useReducedMotion } from '../ui/kit.tsx';
import { Rise } from '../ui/night.tsx';
import { hidden, PHONE_BAR, PhoneBar } from '../ui/PhoneBar.tsx';
import { Row } from '../ui/Row.tsx';
import { c, EDGE, PAD, radius } from '../ui/tokens.ts';
import { useLook } from '../ui/useLook.ts';
import { useStageState, WIDE } from './stageState.ts';
import { useStepBackOver } from './useStepBack.ts';

const INSETS = { top: PHONE_BAR, bottom: 14, left: 0, right: 0 };

/** From wherever they are, so that the way back from it always leads to Home. */
const open = (href: Href) => {
  if (router.canDismiss()) router.dismissAll();
  router.push(href);
};
/** The questions of the first run, whose answers make a month of their own. */
const BEGIN: Href = '/setup?demo=1';
const met = () => { usePerson.setState({ met: true }); useStageState.setState({ choosing: false }); };

function usePick() {
  const [failed, setFailed] = useState(false);
  const pick = async (id: Who) => {
    const { yours, id: now } = usePerson.getState();
    // Their own month is made from answers. Tapped again, it asks them again.
    if (id === 'you' && (!yours || now === 'you')) { useStageState.setState({ choosing: false }); open(BEGIN); return true; }
    const opened = await openPerson(id); setFailed(!opened); if (opened) met(); return opened; };
  return { failed, pick };
}

/** One true thing about each person. In a month the visitor has changed, that is what its food budget has left now. */
function useLines(): (id: Who) => string | undefined {
  const { lang } = useCopy();
  const { id: open, left, yours } = usePerson();
  const demo = useStore((s) => s.demo);
  const changed = useChanged();
  return (id) => {
    const now = demo && id === open ? (changed ? foodLeft() : undefined) : left[id];
    if (id === 'you' && !yours) return youCopy[lang].none;
    if (now === undefined) return whoCopy(lang, id).line;
    if (!now) return undefined;
    const words = categoryWords(lang, { id: 'food', name: now.name });
    const said = now.amount < 0 ? momentCopy[lang].nowOver(-now.amount, words) : momentCopy[lang].leftNow(now.amount, words);
    // Like the lines beside it, which end without a stop.
    return said.replace(/[.।]$/, '');
  };
}

/** One line for each. `told` adds what is true about them, on the page that is only for choosing. */
function People({ label, told, onPick }: { label?: string; told?: boolean; onPick: (id: Who) => void }) {
  const { lang, copy } = useCopy();
  const open = usePerson((s) => s.id);
  const demo = useStore((s) => s.demo);
  const asked = usePathname() === '/setup';
  const lineOf = useLines();
  return (
    <View accessibilityRole="radiogroup" accessibilityLabel={copy.stage.whose}>
      <Section label={label}>
        {[{ id: 'you' as Who }, ...PEOPLE].map(({ id }, i) => {
          const on = asked ? id === 'you' : demo && id === open;
          const { name } = whoCopy(lang, id);
          const line = lineOf(id);
          return <Row key={id} first={!i} on={on} role="radio" label={line ? `${name}. ${line}` : name} title={<T w={on ? 's' : 'm'}>{name}</T>} note={told ? line : undefined} right={<View>{on ? <Icon name="check" size={20} /> : null}</View>} onPress={() => onPick(id)} />;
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
        <People told onPick={(id) => goTo(() => pick(id))} />
        <OnPage><T size="small" color={c.onSky} accessibilityLiveRegion="polite">{failed ? say.failed : `${say.foot} ${keepCopy[lang].line}`}</T></OnPage>
      </ScrollView>
    </View>
  );
}

const Name = () => <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}><Logo size={36} /><T size="h1" w="s">SpendIQ</T></View>;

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

/**
 * On a phone there is no room beside the app, so a page comes before it: what the app is, seen at work, their own month to set up, and what else to try. It lies over Home,
 * which is ready underneath, and it is there again after each of them, until they open one of the main pages.
 */
function First() {
  const { lang, copy } = useCopy();
  const say = copy.stage;
  const door = doorCopy[lang];
  const still = useReducedMotion();
  const { pick, failed } = usePick();
  const [choosing, setChoosing] = useState(false);
  const go = (href: Href) => () => open(href);
  return (
    <Animated.View exiting={still ? undefined : FadeOut.duration(220)} style={{ position: 'absolute', inset: 0, backgroundColor: c.page }}>
      <Backdrop />
      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ flexGrow: 1, gap: 24, paddingTop: 12, paddingBottom: 24, paddingHorizontal: EDGE }}>
        <View style={{ gap: 16 }}>
          <OnPage>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 12 }}>
              <Name />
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
          <Button label={youCopy[lang].start} onPress={go(BEGIN)} />
        </View>
        <View style={{ gap: 12 }}>
          <GuideRows leaving={(id) => { if (id === 'goals' || id === 'notify') met(); }} />
          <Section><Row first title={say.look} onPress={met} /><Row title={youCopy[lang].install} onPress={install} /></Section>
        </View>
        {PEOPLE.length > 1 ? (
          <People label={say.whose} onPick={(id) => void pick(id)} />
        ) : null}
        <OnPage style={{ gap: 8 }}>
          <T size="small" color={c.onSky} accessibilityLiveRegion="polite">{failed ? say.failed : `${say.foot} ${keepCopy[lang].line}`}</T>
          <T size="small" color={c.onSky}>{placesCopy[lang].shop.pretend}</T>
          <Links only="code" />
        </OnPage>
      </ScrollView>
    </Animated.View>
  );
}

const install = () => void Linking.openURL(LINKS.android);
/** The way from a laptop to a real phone: the demo by its camera, or the app itself. */
function OnYourPhone() {
  const { lang } = useCopy();
  const say = youCopy[lang];
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 16, padding: 12, paddingRight: PAD, borderRadius: radius.card, backgroundColor: c.ink }}>
      <Scan size={108} />
      <View style={{ flex: 1, gap: 4 }}>
        <T size="big" w="s" color={c.page}>{say.phone}</T>
        <T size="small" color={c.page} style={{ opacity: 0.75 }}>{say.scan}</T>
        <Tap accessibilityRole="link" onPress={install} style={{ alignSelf: 'flex-start', marginTop: 4, height: 40, flexDirection: 'row', alignItems: 'center', paddingHorizontal: PAD, borderRadius: radius.full, backgroundColor: c.page }}><T size="small" w="s">{say.install}</T></Tap>
      </View>
    </View>
  );
}

/** Whose month is in the phone, the language, and the two places to go from here. */
function Around() {
  const { lang, copy } = useCopy();
  const say = copy.stage;
  const [choosing, setChoosing] = useState(false);
  const { pick, failed } = usePick();
  return (
    <View style={{ gap: 16 }}>
      <OnYourPhone />
      {PEOPLE.length > 1 ? (
        <People label={say.whose} onPick={(id) => void pick(id)} />
      ) : null}
      <Section>
        <Row first title={tourCopy[lang]('').language} right={<T color={c.sub}>{LANGUAGES[lang].name}</T>} open={choosing} onPress={() => setChoosing(!choosing)}>
          <Languages onDone={() => setChoosing(false)} />
        </Row>
        <StartAgain />
      </Section>
      <OnPage style={{ gap: 4, paddingTop: 4 }}>
        <T size="small" color={c.onSky} accessibilityLiveRegion="polite">{failed ? say.failed : say.foot}</T>
        <Links only="code" />
      </OnPage>
    </View>
  );
}

/** From this width the people have a side of their own. */
const THREE = 1180;

/** The demo's way in. On a wide browser the app is in a phone between what it does and whose month it shows. On a phone a first page comes before it. */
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
  const openingSetup = useRef(false);
  useEffect(() => {
    if (seen || !demo || width < WIDE || path !== '/') return;
    openingSetup.current = true;
    met();
    router.push(BEGIN);
  }, [seen, demo, width, path]);
  // Carry out a phone-width tap made on the HTML first frame before React mounted, and dismiss #boot when not waiting for FirstRun.
  useEffect(() => {
    if (typeof window === 'undefined') return;
    const w = window as unknown as { __spendiqBoot?: { action?: string }; __spendiqReady?: () => void };
    if (first && w.__spendiqBoot?.action === 'phoneStart') {
      delete w.__spendiqBoot;
      open(BEGIN);
    }
    if (openingSetup.current || path === '/setup') return;
    if (narrow || seen || !demo || path !== '/') {
      const id = requestAnimationFrame(() => w.__spendiqReady?.());
      return () => cancelAnimationFrame(id);
    }
  }, [first, narrow, seen, demo, path]);
  // Prefetch the rest of the screens once the first frame is settled so sidebar and tab taps are instant.
  useEffect(() => {
    let idle: number | undefined;
    const warm = () => { void import('../screens/later.ts').catch(() => {}); };
    const timer = setTimeout(() => {
      if (typeof requestIdleCallback === 'function') idle = requestIdleCallback(warm, { timeout: 2000 });
      else warm();
    }, 1200);
    return () => {
      clearTimeout(timer);
      if (idle !== undefined && typeof cancelIdleCallback === 'function') cancelIdleCallback(idle);
    };
  }, []);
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
        <ScrollView showsVerticalScrollIndicator={!three} style={three ? side : { maxWidth: 400, height }} contentContainerStyle={{ ...inner(424, true), paddingTop: three ? Math.max(16, (height - (short ? 560 : 860)) / 3) : short ? 16 : 24 }}>
          <Rise still={still}>
            <OnPage style={{ gap: short ? 4 : 8 }}>
              <Name />
              <T size="title" w="s" accessibilityRole="header" style={height < 760 || width < 1400 ? undefined : { fontSize: 38, lineHeight: 46, letterSpacing: -0.9 }}>{say.tagline}</T>
              <T color={c.onSky}>{doorCopy[lang].what}</T>
            </OnPage>
          </Rise>
          <Rise still={still} wait={120}><Guide roomy={height >= 860} /></Rise>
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
          <ScrollView showsVerticalScrollIndicator={false} style={side} contentContainerStyle={{ ...inner(336), paddingTop: Math.max(16, (height - 640) / 2) }}>
            <Rise still={still} wait={200}><Around /></Rise>
            {shopping ? <OnPage><T size="small" color={c.onSky}>{placesCopy[lang].shop.pretend}</T></OnPage> : null}
          </ScrollView>
        ) : null}
      </View>
    </View>
  );
}
