import { router, useLocalSearchParams } from 'expo-router';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Platform, Pressable, View } from 'react-native';
import Animated, { FadeIn, FadeOut } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { rupees } from '../core/format.ts';
import { dayTotals, toldFor } from '../core/money.ts';
import { bankOf, bankText, billFor, changed, orderPayment, SHOP, starter, type Basket, type Dish } from '../core/order.ts';
import type { Spend } from '../core/types.ts';
import { Checkout, payBar, Restaurant, ShopHeader, SwiggyHome, useSwiggy } from '../features/Swiggy.tsx';
import { useStageState } from '../features/stageState.ts';
import { Upi } from '../features/Upi.tsx';
import { useStepBack } from '../features/useStepBack.ts';
import { placesCopy } from '../i18n/places.ts';
import { useCopy } from '../i18n/useCopy.ts';
import { Banner, BankText, type Said } from '../moment/Banner.tsx';
import { Moment } from '../moment/Moment.tsx';
import { nudgeFor, paidNudge } from '../moment/nudge.ts';
import { Pause } from '../moment/Pause.tsx';
import { Pill } from '../moment/Pill.tsx';
import { pillFor } from '../moment/pillData.ts';
import { world } from '../state/did.ts';
import { now, sampleRestarted, useNow, useStore } from '../state/store.ts';
import { useVisits } from '../state/visits.ts';
import { Icon } from '../ui/Icon.tsx';
import { T, Tap, useReducedMotion } from '../ui/kit.tsx';
import { PHONE_BAR, PhoneBar } from '../ui/PhoneBar.tsx';
import { night } from '../ui/tokens.ts';
import { useLook } from '../ui/useLook.ts';

/** How long after a page the phone speaks, and how long the bank's message stays before SpendIQ has read it. */
const WAITS = { open: 800, upi: 550, bank: 900, read: 2400 };
/** The next page's button stands where this one's was, so a second tap of a hurried finger is not for it. */
const DOUBLE = 450;
/** One visit gets one alert, however often they look in (`Visits.kt`). */
const VISIT = 15 * 60_000;
const white = '#fff';
type Page = 'home' | 'menu' | 'cart' | 'upi' | 'paid';
/** What is dropped down over the app now: as the shop opens, as the payment page opens, the bank's text, and what the payment changed. */
type Drop = { is: 'open' | 'before' | 'after'; said: Said } | { is: 'bank'; from: string; body: string };
/** The cart outlives a look at another page, as it does in the real app. Forgotten with the page. */
const fresh: Basket = { from: 0, dishes: starter };
let kept = fresh;
/** Where the open shop stands. Another look or language draws the whole app again, and then it goes on from here. */
type Place = { page: Page; restaurant: { index: number; first?: Dish }; basket: Basket; show?: string };
let open: Place | undefined;
// Another person's month has another cart.
useStore.subscribe((a, b) => { if (a.demo !== b.demo || sampleRestarted(a, b)) { kept = fresh; open = undefined; } });

/**
 * A pretend Swiggy with the phone around it. SpendIQ knows here what it knows on a real phone, and no more: that a shop opened, that a payment
 * page opened, and what the bank's message says. It never sees the cart. Only the sample month receives the payment.
 */
export default function Shop() {
  const { categories, spends, demo, pause, told } = useStore();
  const { show } = useLocalSearchParams<{ show?: string }>();
  const { lang, copy } = useCopy();
  const p = placesCopy[lang].shop;
  const { ink, sub, warm, paper, soft } = useSwiggy();
  const dark = useLook() === 'dark';
  const t = useNow();
  const inset = useSafeAreaInsets();
  const reduced = useReducedMotion();
  const real = Platform.OS !== 'web';
  /** Inside the page's own phone, whose foot says that this is a demo. */
  const framed = !real && inset.top > 0;
  const [was] = useState(() => (open?.show === show ? open : undefined));
  const [card, setCard] = useState<'budget' | 'skip' | undefined>(!was && (show === 'skip' || show === 'budget') ? show : undefined);
  const [basket, setBasket] = useState<Basket>(was?.basket ?? kept);
  const [page, setPage] = useState<Page>(was?.page ?? (show === 'cart' ? 'cart' : 'home'));
  const [restaurant, setRestaurant] = useState<Place['restaurant']>(was?.restaurant ?? { index: basket.from });
  const here = useRef<Place>(undefined);
  useEffect(() => { open = here.current = { page, restaurant, basket, show }; }, [page, restaurant, basket, show]);
  useEffect(() => () => { if (open === here.current) open = undefined; }, []);
  const [drop, setDrop] = useState<Drop>();
  const since = useRef(0);
  const owed = useRef<Spend | undefined>(undefined);
  const food = categories.find((k) => k.id === 'food') ?? categories[0];
  const bill = billFor(basket.dishes);
  const { total, count } = bill;
  const bank = useMemo(() => bankOf(told), [told]);
  const { month, today } = dayTotals(food, spends, t);
  const pill = pillFor(food, month, today);
  const [paused, setPaused] = useState(() => !!nudgeFor(world(), food, t) && (show === 'pause' || (pause && pill.tone === 'over')));
  const ask = useCallback(() => { setDrop(undefined); setCard('budget'); }, []);

  /** What SpendIQ says of the budget as it stands. Nothing while it has room, or when today was planned. */
  const speak = (is: 'open' | 'before') => {
    const s = useStore.getState();
    const c = s.categories.find((k) => k.id === food.id) ?? food;
    const nudge = nudgeFor(world(), c, now());
    if (!nudge) return;
    const { fraction, over, tone, icon } = pillFor(c, dayTotals(c, s.spends, now()).month, dayTotals(c, s.spends, now()).today);
    setDrop({ is, said: { fraction, over, tone, icon, title: nudge.title, detail: is === 'before' ? nudge.before : nudge.detail } });
    if (is !== 'open' || !demo) return;
    const at = +now();
    useVisits.setState((v) => (v.pretend.some((x) => x.pkg === SHOP && at - x.at < VISIT) ? v : { pretend: [...v.pretend, { pkg: SHOP, at }] }));
  };
  /** The payment joins the month once, when its message is read or as they leave before that. */
  const settle = useCallback(() => {
    const row = owed.current;
    if (!row) return undefined;
    owed.current = undefined;
    const s = useStore.getState();
    const match = toldFor(row, s.spends.filter((x) => x.source !== 'sms' && now().getTime() - Date.parse(x.at) < VISIT));
    s.importSpends([row]);
    if (match) s.resolvePayment(match.id, row.id, true);
    return row;
  }, []);
  useEffect(() => {
    // Closing or refreshing the page runs no goodbye of React's.
    if (!real) window.addEventListener('pagehide', settle);
    // What the last person owed isn't the next one's.
    const off = useStore.subscribe((a, b) => { if (a.demo !== b.demo || sampleRestarted(a, b)) owed.current = undefined; });
    return () => { off(); if (!real) window.removeEventListener('pagehide', settle); settle(); };
  }, [settle, real]);

  useEffect(() => {
    if (card || paused || page !== 'home') return;
    const id = setTimeout(() => speak('open'), reduced ? 0 : WAITS.open);
    return () => clearTimeout(id);
    // Once, as the shop opens, or as the pause or the card that stood before it goes.
  }, [paused]);
  useEffect(() => {
    if (page !== 'upi' && page !== 'paid') return;
    if (page === 'upi') { const id = setTimeout(() => speak('before'), WAITS.upi); return () => clearTimeout(id); }
    const row = owed.current;
    if (!row) return;
    const text = setTimeout(() => { setDrop({ is: 'bank', ...bankText(row.account, row.amount, now()) }); }, WAITS.bank);
    const read = setTimeout(() => {
      const paid = settle();
      const said = paid && paidNudge(world(), [paid], now(), () => true);
      setDrop(said ? { is: 'after', said } : undefined);
    }, WAITS.bank + WAITS.read);
    return () => { clearTimeout(text); clearTimeout(read); };
  }, [page, settle]);
  useEffect(() => {
    useStageState.setState({ covered: !!card || paused, openBudget: ask });
    return () => useStageState.setState({ covered: false, openBudget: undefined });
  }, [card, paused, ask]);

  const go = (next: Page) => { since.current = Date.now(); setDrop(undefined); setPage(next); };
  const back = page === 'upi' ? () => go('cart') : page === 'cart' ? () => { setRestaurant({ index: basket.from }); go('menu'); } : page === 'menu' ? () => go('home') : undefined;
  const goTo = useStepBack(card ? () => setCard(undefined) : page === 'paid' ? undefined : back);
  const leave = () => goTo(() => (router.canGoBack() ? router.back() : router.replace('/')));
  const change = (dish: Dish, by: number) => setBasket((b) => (kept = changed(b, page === 'cart' ? b.from : restaurant.index, dish, by)));
  useEffect(() => { if (page === 'cart' && !count) go('menu'); }, [page, count]);

  const pay = () => {
    if (page !== 'upi' || !total || owed.current) return;
    owed.current = demo ? orderPayment(total, now(), bank) : undefined;
    kept = fresh;
    go('paid');
  };
  const press = () => {
    if (Date.now() - since.current < DOUBLE) return;
    if (page === 'paid') leave(); else if (page === 'upi') pay(); else if (page === 'cart') go('upi'); else go('cart');
  };
  const main = page === 'paid' ? { label: p.done } : page === 'upi' ? { label: p.pay(total) } : page === 'cart' ? { label: p.pay(total), side: ['UPI', bank].filter(Boolean).join(' · '), icon: 'next' as const } : { label: p.viewCart, side: p.cart(count, total), icon: 'shopping' as const };
  const upi = page === 'upi';
  const top = upi ? paper : warm;

  return (
    <View style={{ flex: 1, backgroundColor: page === 'cart' ? soft : paper }}>
      {/* A touch on the shop sends the alert back up. It has been seen. */}
      <View style={{ flex: 1 }} onPointerDown={() => { if (drop && drop.is !== 'bank') setDrop(undefined); }}>
        <View style={{ height: real ? Math.max(inset.top, PHONE_BAR) : PHONE_BAR, backgroundColor: top }} />
        {upi ? null : <ShopHeader back={page === 'paid' ? undefined : back} leave={leave} place={page === 'home' || page === 'paid' ? undefined : page === 'cart' ? basket.from : restaurant.index} eta={page === 'cart'} />}
        <Animated.View key={page} entering={reduced || page === 'home' ? undefined : FadeIn.duration(150)} style={{ flex: 1 }}>
          {page === 'home' ? <SwiggyHome visit={(index, first) => { setRestaurant({ index, first }); go('menu'); }} />
            : page === 'menu' ? <Restaurant {...restaurant} cart={basket.from === restaurant.index ? basket.dishes : {}} change={change} />
            : page === 'cart' ? <Checkout cart={basket.dishes} change={change} bill={bill} />
            : upi ? <Upi amount={total} bank={bank} back={back!} />
            : <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', gap: 12, paddingHorizontal: 32 }}>
                <View style={{ width: 56, height: 56, borderRadius: 28, backgroundColor: payBar, alignItems: 'center', justifyContent: 'center' }}><Icon name="check" size={28} color={white} /></View>
                <T w="s" size="h1" color={ink}>{p.placed}</T>
                <T color={sub}>{`${copy.shop.outlets[basket.from]} · ${rupees(total)}`}</T>
                {demo ? null : <T size="small" color={sub} style={{ textAlign: 'center' }}>{p.bank.notAdded}</T>}
              </View>}
        </Animated.View>
        <View style={{ padding: 12, paddingBottom: real ? Math.max(12, inset.bottom) : 8, gap: 8, backgroundColor: paper, boxShadow: '0 -4px 18px rgba(17,20,19,.07)' }}>
          {total ? (
            <Tap onPress={press} style={{ minHeight: 56, borderRadius: 14, backgroundColor: upi ? ink : payBar, paddingHorizontal: 16, flexDirection: 'row', gap: 8, alignItems: 'center', justifyContent: 'center' }}>
              {main.side ? <T w="m" size="small" color={white} numberOfLines={1} style={{ flex: 1 }}>{main.side}</T> : null}
              <T w="s" color={upi ? paper : white}>{main.label}</T>
              {main.icon ? <Icon name={main.icon} size={18} color={white} /> : null}
            </Tap>
          ) : null}
          {framed ? null : <T size="tiny" color={sub} style={{ textAlign: 'center' }}>{p.pretend}</T>}
          {real ? null : <View style={{ alignSelf: 'center', width: 108, height: 4, borderRadius: 2, backgroundColor: ink, opacity: 0.32 }} />}
        </View>
      </View>

      {paused ? <Pause says={nudgeFor(world(), food, t)!} tone={pill.tone} top={PHONE_BAR + 4} onGo={() => setPaused(false)} onLeave={leave} /> : null}
      {card ? (
        <Animated.View entering={reduced ? undefined : FadeIn.duration(160)} exiting={reduced ? undefined : FadeOut.duration(90)} style={{ position: 'absolute', inset: 0 }}>
          <Pressable accessibilityRole="button" accessibilityLabel={copy.close} onPress={() => setCard(undefined)} style={{ position: 'absolute', inset: 0, backgroundColor: 'rgba(8,10,9,.62)' }} />
          <View style={{ paddingTop: PHONE_BAR + 4, paddingHorizontal: 8 }}>
            <Moment categoryId={food.id} start={card === 'skip' ? 'skip' : undefined} shop={{ kind: 'food_app', name: SHOP }}
              onClose={() => setCard(undefined)} onAsk={() => goTo(() => { setCard(undefined); router.push('/ask'); })} onLeaveApp={leave} />
          </View>
        </Animated.View>
      ) : null}
      {drop && !card && !paused ? (
        <View key={drop.is} pointerEvents="box-none" style={{ position: 'absolute', top: PHONE_BAR + 4, left: 8, right: 8 }}>
          {drop.is === 'bank' ? <BankText from={drop.from} body={drop.body} dark={dark} />
            : <Banner said={drop.said} onPress={ask} onSkip={drop.is === 'after' ? undefined : () => { setDrop(undefined); setCard('skip'); }} onAway={() => setDrop(undefined)} />}
        </View>
      ) : null}
      <View pointerEvents="box-none" style={{ position: 'absolute', top: 0, left: 0, right: 0 }}>
        <PhoneBar at={t} ink={card || paused ? night.ink : ink} bare={real}><Pill data={pill} startSmall onPress={ask} /></PhoneBar>
      </View>
    </View>
  );
}
