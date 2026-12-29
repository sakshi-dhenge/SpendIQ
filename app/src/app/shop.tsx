import { router, useLocalSearchParams } from 'expo-router';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Platform, Pressable, View } from 'react-native';
import Animated, { FadeIn, FadeOut, SlideInUp, SlideOutUp } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { rupees } from '../core/format.ts';
import { toldFor } from '../core/money.ts';
import { billFor, orderPayment, SHOP, starter, type Cart, type Dish } from '../core/order.ts';
import { Checkout, Restaurant, ShopHeader, SwiggyHome, payBar, useSwiggy } from '../features/Swiggy.tsx';
import { useStageState } from '../features/stageState.ts';
import { placesCopy } from '../i18n/places.ts';
import { useCopy } from '../i18n/useCopy.ts';
import { Banner, type Said } from '../moment/Banner.tsx';
import { Moment } from '../moment/Moment.tsx';
import { nudgeFor, paidNudge } from '../moment/nudge.ts';
import { orderPreview } from '../moment/orderPreview.ts';
import { Pause } from '../moment/Pause.tsx';
import { Pill } from '../moment/Pill.tsx';
import { world } from '../state/did.ts';
import { now, useNow, useStore } from '../state/store.ts';
import { useVisits } from '../state/visits.ts';
import { Icon } from '../ui/Icon.tsx';
import { Unfold } from '../ui/Unfold.tsx';
import { T, Tap, useReducedMotion } from '../ui/kit.tsx';

const BANK_AFTER = 900;
const BANK_FOR = 2600;
const white = '#fff';
type Page = 'home' | 'menu' | 'cart' | 'paid';

/** Swiggy is simulated locally. Only the sample month receives a payment. */
export default function Shop() {
  const { categories, spends, demo, pause, importSpends, resolvePayment } = useStore();
  const { show } = useLocalSearchParams<{ show?: string }>();
  const { lang, copy } = useCopy();
  const p = placesCopy[lang].shop;
  const { ink, sub, warm, paper, soft } = useSwiggy();
  const t = useNow();
  const inset = useSafeAreaInsets();
  const reduced = useReducedMotion();
  const hole = Platform.OS === 'web' && inset.top >= 40;
  const top = hole ? 5 : Math.max(inset.top, 8);
  const [card, setCard] = useState<'budget' | 'skip' | undefined>(show === 'skip' || show === 'budget' ? show : undefined);
  const [before] = useState(() => new Set(spends.map((s) => s.id)));
  const [cart, setCart] = useState<Cart>(starter);
  const [page, setPage] = useState<Page>(show === 'cart' ? 'cart' : 'home');
  const [restaurant, setRestaurant] = useState<{ index: number; first?: Dish }>({ index: 0 });
  const [preview, setPreview] = useState(reduced || !!show);
  const [notice, setNotice] = useState<'bank' | 'receipt'>();
  const [after, setAfter] = useState<Said>();
  const food = categories.find((k) => k.id === 'food') ?? categories[0];
  const bill = billFor(cart);
  const { total } = bill;
  const { pill, banner } = useMemo(() => orderPreview(food, spends, t, total), [food, spends, t.getTime(), total]);
  const nudge = useMemo(() => nudgeFor(world(), food, t), [food, spends, t.getTime()]);
  const [paused, setPaused] = useState(() => !!nudge && (show === 'pause' || (pause && pill.tone === 'over')));
  const paid = page === 'paid';
  const said = paid ? (notice === 'receipt' ? after : undefined) : preview ? banner : undefined;
  const counted = useRef(false);
  const ask = useCallback(() => setCard('budget'), []);
  const closeCard = () => { setCard(undefined); setPreview(true); };
  const leave = () => router.canGoBack() ? router.back() : router.replace('/');

  useEffect(() => {
    if (preview) return;
    const id = setTimeout(() => setPreview(true), 900);
    return () => clearTimeout(id);
  }, [preview]);
  useEffect(() => {
    if (!said || paid || paused || counted.current || !demo) return;
    counted.current = true;
    useVisits.setState((v) => ({ pretend: [...v.pretend, { pkg: SHOP, at: +now() }] }));
  }, [said, paid, paused, demo]);
  useEffect(() => {
    useStageState.setState({ covered: !!card || paused, openBudget: ask });
    return () => useStageState.setState({ covered: false, openBudget: undefined });
  }, [card, paused, ask]);
  useEffect(() => {
    if (!paid) return;
    const message = setTimeout(() => setNotice('bank'), BANK_AFTER);
    const result = setTimeout(() => setNotice('receipt'), BANK_AFTER + BANK_FOR);
    return () => { clearTimeout(message); clearTimeout(result); };
  }, [paid]);

  const change = (dish: Dish, by: number) => {
    const next = { ...cart, [dish]: Math.max(0, (cart[dish] ?? 0) + by) };
    setCart(next);
    setPreview(true);
    if (page === 'cart' && !billFor(next).count) setPage('menu');
  };
  const pay = () => {
    if (page !== 'cart' || !total) return;
    if (demo) {
      const row = orderPayment(total, now());
      const told = toldFor(row, spends.filter((s) => !before.has(s.id)));
      importSpends([row]);
      if (told) resolvePayment(told.id, row.id, true);
      setAfter(paidNudge(world(), [row], now(), () => true));
    }
    setPage('paid');
  };
  const back = page === 'cart' ? () => setPage('menu') : page === 'menu' ? () => setPage('home') : undefined;
  const action = paid ? leave : page === 'cart' ? pay : () => { setPreview(true); setPage('cart'); };
  const label = paid ? p.done : page === 'cart' ? p.pay(total) : p.viewCart;

  return (
    <View style={{ flex: 1, backgroundColor: paper }}>
      <View style={{ alignItems: 'center', paddingTop: top, paddingBottom: 8, backgroundColor: warm }}>
        <Pill data={pill} startSmall onPress={ask} />
      </View>
      <ShopHeader back={back} leave={leave} />
      {said && !paused ? (
        <Unfold open appear>
          <View style={{ padding: 10, backgroundColor: page === 'cart' ? soft : warm }}>
            <Banner said={said} onPress={ask} onSkip={paid ? undefined : () => setCard('skip')} />
          </View>
        </Unfold>
      ) : null}
      <Animated.View key={page} entering={reduced || page === 'home' ? undefined : FadeIn.duration(150)} style={{ flex: 1 }}>
        {page === 'home' ? <SwiggyHome visit={(index, first) => { setRestaurant({ index, first }); setPage('menu'); }} />
          : page === 'menu' ? <Restaurant {...restaurant} cart={cart} change={change} />
          : page === 'cart' ? <Checkout index={restaurant.index} cart={cart} change={change} bill={bill} />
          : <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', gap: 12 }}>
              <View style={{ width: 56, height: 56, borderRadius: 28, backgroundColor: '#e4f3ea', alignItems: 'center', justifyContent: 'center' }}><Icon name="check" size={28} color={payBar} /></View>
              <T w="s" size="h1" color={ink}>{p.placed}</T>
              <T color={sub}>{`${copy.shop.outlets[restaurant.index]} · ${rupees(total)}`}</T>
            </View>}
      </Animated.View>
      <View style={{ padding: 12, paddingBottom: Math.max(12, inset.bottom), gap: 8, boxShadow: '0 -4px 18px rgba(17,20,19,.07)' }}>
        {total ? <Tap onPress={action} style={{ minHeight: 56, borderRadius: 14, backgroundColor: payBar, paddingHorizontal: 16, flexDirection: 'row', gap: 8, alignItems: 'center', justifyContent: 'center' }}>
          {!paid && page !== 'cart' ? <T w="s" size="small" color={white} style={{ flex: 1 }}>{p.cart(bill.count, total)}</T> : null}
          <T w="s" color={white}>{label}</T>
          {!paid ? <Icon name={page === 'cart' ? 'next' : 'shopping'} size={18} color={white} /> : null}
        </Tap> : null}
        {!hole ? <T size="tiny" color={sub} style={{ textAlign: 'center' }}>{p.pretend}</T> : null}
      </View>
      {notice === 'bank' ? (
        <Animated.View accessibilityLiveRegion="polite" pointerEvents="none" entering={reduced ? undefined : SlideInUp.duration(320)} exiting={reduced ? undefined : SlideOutUp.duration(200)} style={{ position: 'absolute', top: top + 112, left: 10, right: 10, borderRadius: 20, backgroundColor: paper, padding: 14, flexDirection: 'row', gap: 12, boxShadow: '0 10px 30px rgba(17,20,19,.22)' }}>
          <View style={{ width: 36, height: 36, borderRadius: 18, backgroundColor: '#e8ecf4', alignItems: 'center', justifyContent: 'center' }}><Icon name="message" size={18} color="#3b4f7a" /></View>
          <View style={{ flex: 1, gap: 2 }}>
            <T size="small" color={sub}>{p.bank.from}</T>
            <T w="s" color={ink}>{p.bank.body(total)}</T>
            <T size="small" color={sub}>{demo ? p.bank.added : p.bank.notAdded}</T>
          </View>
        </Animated.View>
      ) : null}
      {paused && nudge ? <Pause says={nudge} tone={pill.tone} top={top + 50} onGo={() => { setPaused(false); setPreview(true); }} onLeave={leave} /> : null}
      {card ? (
        <Animated.View entering={reduced ? undefined : FadeIn.duration(160)} exiting={reduced ? undefined : FadeOut.duration(90)} style={{ position: 'absolute', inset: 0, zIndex: 2 }}>
          <Pressable accessibilityRole="button" accessibilityLabel={copy.close} onPress={closeCard} style={{ position: 'absolute', inset: 0, backgroundColor: 'rgba(8,10,9,.5)' }} />
          <View style={{ paddingTop: top, paddingHorizontal: 8 }}>
            <Moment categoryId="food" start={card === 'skip' ? 'skip' : undefined} demoTotal={paid ? 0 : total} shop={{ kind: 'food_app', name: SHOP }}
              onClose={closeCard} onAsk={() => { setCard(undefined); router.push('/ask'); }} onLeaveApp={leave} />
          </View>
        </Animated.View>
      ) : null}
    </View>
  );
}
