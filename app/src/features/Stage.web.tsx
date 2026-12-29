import { router, usePathname, type Href } from 'expo-router';
import { Fragment, useEffect, useState, type ReactNode } from 'react';
import { Linking, ScrollView, useWindowDimensions, View } from 'react-native';
import Animated, { FadeOut } from 'react-native-reanimated';
import { SafeAreaInsetsContext } from 'react-native-safe-area-context';
import { clockDigits, monthName } from '../core/format.ts';
import { keepCopy } from '../i18n/keep.ts';
import { languageCopy } from '../i18n/language.ts';
import { categoryState } from '../core/money.ts';
import { billFor, starter } from '../core/order.ts';
import { momentCopy } from '../i18n/moment.ts';
import { categoryWords } from '../i18n/words.ts';
import { placesCopy } from '../i18n/places.ts';
import { Banner } from '../moment/Banner.tsx';
import { orderPreview } from '../moment/orderPreview.ts';
import { Pill } from '../moment/Pill.tsx';
import { Plate, useSwiggy } from './Swiggy.tsx';
import { SwiggyLogo } from './SwiggyLogo.tsx';
import { PEOPLE, peopleCopy, type PersonId } from '../i18n/people.ts';
import { LANGS, LANGUAGES } from '../core/langs.ts';
import { talkCopy } from '../i18n/talk.ts';
import { tourCopy, type StopId } from '../i18n/tour.ts';
import { useCopy } from '../i18n/useCopy.ts';
import { openPerson, usePerson } from '../state/people.ts';
import { useNow, useStore } from '../state/store.ts';
import { Languages } from './Languages.tsx';
import { StartAgain } from './person.web.tsx';
import { Backdrop } from '../ui/Backdrop.tsx';
import { Icon } from '../ui/Icon.tsx';
import { Button, OnPage, Section, T, Tap, useReducedMotion } from '../ui/kit.tsx';
import { Rise } from '../ui/night.tsx';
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

function FirstOrder() {
  const swiggy = useSwiggy();
  const { lang, copy } = useCopy();
  const { categories, spends } = useStore();
  const food = categories.find((x) => x.id === 'food') ?? categories[0];
  const { total, count } = billFor(starter);
  const { pill, banner } = orderPreview(food, spends, useNow(), total);
  const see = (show: 'budget' | 'skip' | 'cart') => { met(); open({ pathname: '/shop', params: { show } }); };
  return (
    <View style={{ padding: 12, gap: 8, borderRadius: 26, backgroundColor: swiggy.warm }}>
      <View style={{ alignItems: 'center' }}><Pill data={pill} startSmall onPress={() => see('budget')} /></View>
      <Tap onPress={() => see('cart')} style={{ flexDirection: 'row', alignItems: 'center', paddingLeft: 12, gap: 8 }}>
        <View style={{ flex: 1, gap: 4 }}>
          <SwiggyLogo height={28} />
          <T color={swiggy.ink} w="s">{copy.shop.menu.biryani}</T>
          <T size="small" color={swiggy.green} w="s">{placesCopy[lang].shop.viewCart} · {placesCopy[lang].shop.cart(count, total)}</T>
        </View>
        <View style={{ overflow: 'hidden', borderRadius: 20 }}><Plate dish="biryani" size={104} /></View>
      </Tap>
      {banner ? <Banner said={banner} onPress={() => see('budget')} onSkip={() => see('skip')} /> : null}
    </View>
  );
}

/** On a phone there is no room beside the app, so the panel is a page before it. It lies over Home, which is ready underneath. */
function First() {
  const { lang, copy } = useCopy();
  const say = copy.stage;
  const still = useReducedMotion();
  const { pick, failed } = usePick();
  const [choosing, setChoosing] = useState(false);
  return (
    <Animated.View exiting={still ? undefined : FadeOut.duration(220)} style={{ position: 'absolute', inset: 0, backgroundColor: c.page }}>
      <Backdrop />
      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ flexGrow: 1, gap: 16, paddingTop: 24, paddingBottom: 24, paddingHorizontal: EDGE }}>
        <View style={{ gap: 12 }}>
          <OnPage style={{ gap: 4 }}>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 12 }}>
              <T size="title" w="s" accessibilityRole="header">SpendIQ</T>
              <Tap accessibilityLabel={`${languageCopy[lang].title}. ${LANGUAGES[lang].name}`} accessibilityState={{ expanded: choosing }} onPress={() => setChoosing(!choosing)} style={{ minHeight: 44, flexDirection: 'row', alignItems: 'center', gap: 4 }}>
                <T w="m">{LANGUAGES[lang].name}</T><Icon name={choosing ? 'up' : 'down'} size={16} />
              </Tap>
            </View>
            <T size="big">{say.tagline}</T>
            <T color={c.onSky}>{tourCopy[lang]('').sarvam(LANGS.length)}</T>
          </OnPage>
          {choosing ? <Section><Languages onDone={() => setChoosing(false)} /></Section> : null}
        </View>
        <FirstOrder />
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
        <OnPage><T size="small" color={c.onSky}>{placesCopy[lang].shop.pretend}</T></OnPage>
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
 * moving around in the phone opens the one that explains where they are. The quiet link at the foot leads on.
 */
function Tour() {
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
      {TOUR.map((x, i) => {
        const next = TOUR[(i + 1) % TOUR.length];
        return (
          <Row key={x.id} first={!i} title={<T w={on === x.id ? 's' : 'm'}>{say.stops[x.id].name}</T>} open={on === x.id} onPress={() => go(x)}>
            <T color={c.sub}>{say.stops[x.id].text}</T>
            <Button label={x.id === 'ask' ? question : say.stops[x.id].go} onPress={() => act(x.id)} style={{ alignSelf: 'flex-start', paddingHorizontal: 24 }} />
            <Tap onPress={() => go(next)} style={{ alignSelf: 'flex-start', minHeight: 44, flexDirection: 'row', alignItems: 'center', gap: 4 }}>
              <T size="small" color={c.sub} w="m">{say.next(say.stops[next.id].name)}</T><Icon name="next" size={14} color={c.sub} />
            </Tap>
          </Row>
        );
      })}
    </Section>
  );
}

/** Whose month is in the phone, the language, and the two places to go from here. */
function Around() {
  const { lang, copy } = useCopy();
  const say = copy.stage;
  const tour = tourCopy[lang]('');
  const id = usePerson((x) => x.id);
  const demo = useStore((x) => x.demo);
  const [choosing, setChoosing] = useState(false);
  const food = useStore((s) => s.categories.find((k) => k.id === 'food'));
  const spends = useStore((s) => s.spends);
  const at = useNow();
  const left = food && categoryState(food, spends, at).left;
  const words = food && categoryWords(lang, food);
  const balance = words && left !== undefined ? (left < 0 ? momentCopy[lang].nowOver(-left, words) : momentCopy[lang].leftNow(left, words)) : undefined;
  const { pick, failed } = usePick();
  return (
    <View style={{ gap: 12 }}>
      {PEOPLE.length > 1 ? (
        <View accessibilityRole="radiogroup" accessibilityLabel={say.whose}>
          <Section label={say.whose}>
            {PEOPLE.map((x, i) => {
              const on = demo && x.id === id;
              const who = peopleCopy[lang][x.id];
              return <Row key={x.id} first={!i} title={<T w={on ? 's' : 'm'}>{who.name}</T>} note={on && id === 'sample' && balance ? balance : who.line} arrow="none" right={on ? <Icon name="check" size={20} /> : null} onPress={() => void pick(x.id)} />;
            })}
          </Section>
        </View>
      ) : null}
      <Section>
        <Row first title={tour.language} right={<T color={c.sub}>{LANGUAGES[lang].name}</T>} open={choosing} onPress={() => setChoosing(!choosing)}>
          <Languages onDone={() => setChoosing(false)} />
        </Row>
        <StartAgain />
      </Section>
      <OnPage style={{ gap: 12, paddingTop: 4 }}>
        <T size="small" color={c.onSky} accessibilityLiveRegion="polite">{failed ? say.failed : `${say.foot} ${keepCopy[lang].line}`}</T>
        <View style={{ flexDirection: 'row', gap: 20 }}>
          {(['android', 'code'] as const).map((x) => (
            <Tap key={x} accessibilityRole="link" onPress={() => void Linking.openURL(LINKS[x])} style={{ minHeight: 32, flexDirection: 'row', alignItems: 'center', gap: 4 }}>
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
  useEffect(() => {
    if (seen || !demo || width < WIDE || path !== '/') return;
    met();
    router.push('/shop');
  }, [seen, demo, width, path]);
  const app = <Fragment key={turn}>{children}</Fragment>;
  if (width < WIDE) {
    const first = choosing || (demo && !seen && path === '/');
    return <><View aria-hidden={first} style={{ flex: 1 }}>{app}</View>{first ? <First /> : null}</>;
  }
  /** As tall as the window allows, up to a little larger than life. */
  const scale = Math.min(1.15, (height - 48) / 868);
  const three = width >= THREE;
  // Both sides share what the phone leaves, so the phone is in the middle of the window.
  const side = { flex: 1, height } as const;
  const inner = (max: number, end?: boolean) => ({ width: '100%', maxWidth: max, alignSelf: end ? 'flex-end' : 'flex-start', paddingVertical: 24, gap: 24 }) as const;
  return (
    <View style={{ flex: 1, backgroundColor: c.page }}>
      <Backdrop />
      <View style={{ flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: Math.min(88, width * 0.045), paddingHorizontal: 32 }}>
        <ScrollView showsVerticalScrollIndicator={false} style={three ? side : { maxWidth: 400, height }} contentContainerStyle={inner(424, true)}>
          <Rise still={still}>
            <OnPage style={{ gap: 8 }}>
              <T size="big" w="s">SpendIQ</T>
              <T size="title" w="s" accessibilityRole="header" style={height < 760 || width < 1400 ? undefined : { fontSize: 38, lineHeight: 46, letterSpacing: -0.9 }}>{say.tagline}</T>
              <T color={c.onSky}>{tourCopy[lang]('').sarvam(LANGS.length)}</T>
            </OnPage>
          </Rise>
          <Rise still={still} wait={120}><Tour /></Rise>
          {!three && shopping ? <OnPage><T size="small" color={c.onSky}>{placesCopy[lang].shop.pretend}</T></OnPage> : null}
          {three ? null : <Rise still={still} wait={200}><Around /></Rise>}
        </ScrollView>
        <View style={{ width: 414 * scale, height: 868 * scale, flexShrink: 0 }}>
          <View style={{ width: 414, height: 868, borderRadius: 58, backgroundColor: dark ? '#25272c' : '#101211', padding: 12, transformOrigin: '0 0', transform: [{ scale }], boxShadow: dark ? '0 40px 90px -20px rgba(0,0,0,.7)' : '0 40px 90px -24px rgba(24,32,60,.5)' }}>
            <View style={{ flex: 1, borderRadius: 46, overflow: 'hidden', backgroundColor: c.page }}>
              <SafeAreaInsetsContext.Provider value={INSETS}>{app}</SafeAreaInsetsContext.Provider>
              <View pointerEvents="none" style={{ position: 'absolute', top: 0, left: 0, right: 0, height: 44, opacity: covered ? 0 : 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 26 }}>
                <T w="s" style={{ fontSize: 14, opacity: shopping ? 0 : 1 }}>{clockDigits(t)}</T>
                <View style={{ width: 24, height: 12, borderRadius: 4, borderWidth: 1.5, borderColor: c.ink, padding: 1.5 }}><View style={{ width: '72%', height: '100%', borderRadius: 1.5, backgroundColor: c.ink }} /></View>
              </View>
              <View pointerEvents="none" style={{ position: 'absolute', top: 17, left: 188, width: 14, height: 14, borderRadius: 7, backgroundColor: '#0b0d0f', borderWidth: 3, borderColor: '#1b2025' }} />
            </View>
          </View>
        </View>
        {three ? (
          <ScrollView showsVerticalScrollIndicator={false} style={side} contentContainerStyle={{ ...inner(336), paddingTop: Math.max(24, (height - 560) / 2) }}>
            <Rise still={still} wait={200}><Around /></Rise>
            {shopping ? <OnPage><T size="small" color={c.onSky}>{placesCopy[lang].shop.pretend}</T></OnPage> : null}
          </ScrollView>
        ) : null}
      </View>
    </View>
  );
}
