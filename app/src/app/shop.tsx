import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useMemo, useRef, useState } from 'react';
import { Platform, Pressable, ScrollView, View } from 'react-native';
import Animated, { FadeIn, FadeOut, SlideInDown, SlideInUp, SlideOutDown, SlideOutUp } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { rupees } from '../core/format.ts';
import { categoryState, todayState, toldFor } from '../core/money.ts';
import type { Spend } from '../core/types.ts';
import { khaana, MENU, Plate, type Dish } from '../features/Khaana.tsx';
import { useStageState } from '../features/stageState.ts';
import { placesCopy } from '../i18n/places.ts';
import { useCopy } from '../i18n/useCopy.ts';
import { Banner, type Said } from '../moment/Banner.tsx';
import { Moment } from '../moment/Moment.tsx';
import { nudgeFor, paidNudge } from '../moment/nudge.ts';
import { Pause } from '../moment/Pause.tsx';
import { Pill } from '../moment/Pill.tsx';
import { pillFor } from '../moment/pillData.ts';
import { world } from '../state/did.ts';
import { now, useNow, useStore } from '../state/store.ts';
import { useVisits } from '../state/visits.ts';
import { Icon } from '../ui/Icon.tsx';
import { T, Tap, useReducedMotion } from '../ui/kit.tsx';

const BANK_AFTER = 900;
const BANK_FOR = 2600;
const BANNER_FOR = 8000;
const SHOP = 'Khaana';
const red = { minHeight: 40, borderRadius: 12, backgroundColor: khaana.red, justifyContent: 'center', paddingHorizontal: 18 } as const;

/**
 * A pretend food app, so the amount beside the camera can be tried anywhere. It behaves like one that wants an order:
 * every button works, up to a pretend payment and the bank message that follows it.
 */
export default function Shop() {
  const { categories, spends, profile, demo, pause, importSpends, resolvePayment } = useStore();
  /** More opens it this way to show the pause, whatever the switch says. */
  const { show } = useLocalSearchParams<{ show?: string }>();
  const { lang, copy } = useCopy();
  const say = copy.shop;
  const p = placesCopy[lang].shop;
  const t = useNow();
  const inset = useSafeAreaInsets();
  const reduced = useReducedMotion();
  // The demo phone has a camera hole to wrap around. Real phones may not take taps up there.
  const hole = Platform.OS === 'web' && inset.top >= 40;
  const [arrived, setArrived] = useState(false);
  const [open, setOpen] = useState(false);
  /** They tapped "Skip it" on the banner, so the card opens at its question. */
  const [skipping, setSkipping] = useState(false);
  const [seen, setSeen] = useState(false);
  const [banner, setBanner] = useState<Said>();
  const [paused, setPaused] = useState(false);
  /** What was already in the month when they came in. */
  const [before] = useState(() => new Set(spends.map((s) => s.id)));
  const [cart, setCart] = useState<Dish['id'][]>([]);
  const [sheet, setSheet] = useState<'cart' | 'paid'>();
  const [bank, setBank] = useState<number>();
  const food = categories.find((k) => k.id === 'food') ?? categories[0];
  const pill = useMemo(() => pillFor(food, categoryState(food, spends, t), todayState(food, spends, t)), [food, spends, t.getTime()]);
  const nudge = useMemo(() => nudgeFor(world(), food, t), [food, spends, t.getTime()]);
  const items = MENU.filter((m) => cart.includes(m.id));
  const total = items.reduce((n, m) => n + m.price, 0);
  /** As the phone counts them: the banners of one visit are one nudge. */
  const counted = useRef(false);
  const nudged = (says: Said) => {
    setBanner(says);
    if (demo && !counted.current) useVisits.setState((v) => ({ pretend: [...v.pretend, { pkg: SHOP, at: +now() }] }));
    counted.current = true;
  };
  // Nothing done in a pretend shop may stay in a real month.
  useEffect(() => demo ? undefined : () => { const { skips, takeBack } = useStore.getState(); for (const s of skips) if (s.shop === SHOP) takeBack('skip', s.id); }, [demo]);
  useEffect(() => {
    const id = setTimeout(() => {
      setArrived(true);
      // As the phone does it: the pause if they asked for one, and otherwise a banner. Neither while there is room.
      if (nudge && (show === 'pause' || (pause && pill.tone === 'over'))) setPaused(true);
      else if (nudge) nudged({ ...pill, ...nudge });
    }, 700);
    return () => clearTimeout(id);
  }, []);
  useEffect(() => {
    if (!banner) return;
    const id = setTimeout(() => setBanner(undefined), BANNER_FOR);
    return () => clearTimeout(id);
  }, [banner]);
  useEffect(() => {
    useStageState.setState({ covered: open || paused });
    return () => useStageState.setState({ covered: false });
  }, [open, paused]);
  useEffect(() => {
    if (bank === undefined) return;
    const id = setTimeout(() => setBank(undefined), BANK_FOR);
    return () => clearTimeout(id);
  }, [bank]);

  const under = (hole ? 5 : Math.max(inset.top, 12) + 2) + 50;
  const ask = () => { setSeen(true); setBanner(undefined); setSkipping(false); setOpen(true); };
  const skip = () => { ask(); setSkipping(true); };
  const leave = () => (router.canGoBack() ? router.back() : router.replace('/'));
  const add = (id: Dish['id']) => {
    setCart((c) => (c.includes(id) ? c.filter((x) => x !== id) : [...c, id]));
  };
  const toPay = () => {
    setSheet('cart');
    if (nudge) nudged({ ...pill, ...nudge, detail: nudge.before });
  };
  const order = () => {
    setCart((c) => (c.includes(MENU[0].id) ? c : [MENU[0].id, ...c]));
    toPay();
  };
  const pay = () => {
    const paid = total;
    setSheet('paid');
    setBanner(undefined);
    let after: Said | undefined;
    // Only the sample month takes a pretend payment. A real month must never hold one.
    if (demo) {
      const row: Spend = { id: `khaana-${Date.now().toString(36)}`, at: now().toISOString(), merchant: SHOP, amount: paid, categoryId: food.id, source: 'sms' };
      const told = toldFor(row, spends.filter((s) => !before.has(s.id)));
      importSpends([row]);
      if (told) resolvePayment(told.id, row.id, true);
      after = paidNudge(world(), [row], now(), () => true);
    }
    // The bank speaks first. What it did to the month comes from that message.
    setTimeout(() => setBank(paid), BANK_AFTER);
    if (after) setTimeout(() => setBanner(after), BANK_AFTER + BANK_FOR);
  };
  const done = () => { setSheet(undefined); setCart([]); };
  /** In a phone's browser our banner lies over the shop's own way out, so there is one at the bottom too. */
  const exit = Platform.OS === 'web' && !hole && !cart.length && !sheet && !open;
  const slowest = Math.max(0, ...items.map((m) => m.mins));

  return (
    <View style={{ flex: 1, backgroundColor: '#fff' }}>
      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingTop: hole ? inset.top + 14 : Math.max(inset.top, 12) + 46, paddingHorizontal: 18, paddingBottom: cart.length || exit ? 104 : 32, gap: 18 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
          <View style={{ flex: 1 }}>
            <T w="s" size="h1" color={khaana.red}>Khaana</T>
            <T size="small" color={khaana.sub}>{say.note}</T>
            {seen ? null : <T size="small" w="m" color={khaana.ink}>{say.tap(pill.short)}</T>}
          </View>
          <Tap accessibilityLabel={say.leave} onPress={leave} style={{ width: 44, height: 44, borderRadius: 22, backgroundColor: khaana.soft, alignItems: 'center', justifyContent: 'center' }}><Icon name="close" size={18} color={khaana.ink} /></Tap>
        </View>
        <View accessible={false} style={{ height: 48, borderRadius: 14, backgroundColor: khaana.soft, flexDirection: 'row', alignItems: 'center', gap: 10, paddingHorizontal: 14 }}>
          <Icon name="search" size={18} color={khaana.sub} />
          <T color={khaana.sub}>{say.search}</T>
        </View>
        <Tap accessibilityLabel={`${say.menu[MENU[0].id]}, ${rupees(MENU[0].price)}. ${say.order}`} onPress={order} style={{ borderRadius: 22, backgroundColor: khaana.warm, padding: 18, overflow: 'hidden', minHeight: 190, justifyContent: 'space-between' }}>
          <View style={{ position: 'absolute', right: -34, top: -2 }}><Plate m={MENU[0]} size={200} /></View>
          <View style={{ width: '58%', gap: 4 }}>
            <View style={{ alignSelf: 'flex-start', borderRadius: 8, backgroundColor: '#fff', paddingHorizontal: 8, paddingVertical: 3, marginBottom: 4 }}><T w="s" color={khaana.green} style={{ fontSize: 12 }}>{p.offer}</T></View>
            <T w="s" size="h1" color={khaana.ink}>{say.arrives(MENU[0].mins)}</T>
            <T size="small" color={khaana.sub}>{`${say.menu[MENU[0].id]}, ${rupees(MENU[0].price)}`}</T>
          </View>
          <View style={[red, { alignSelf: 'flex-start', marginTop: 10 }]}><T w="s" color="#fff" style={{ fontSize: 14 }}>{say.order}</T></View>
        </Tap>
        <T w="s" size="big" color={khaana.ink}>{say.near}</T>
        {MENU.slice(1).map((m) => {
          const on = cart.includes(m.id);
          return (
            <View key={m.id} style={{ flexDirection: 'row', alignItems: 'center', gap: 14 }}>
              <View style={{ width: 84, height: 84, borderRadius: 20, backgroundColor: '#fbf4ee', alignItems: 'center', justifyContent: 'center' }}><Plate m={m} size={72} /></View>
              <View style={{ flex: 1, gap: 2 }}>
                <T w="s" color={khaana.ink}>{say.menu[m.id]}</T>
                <T size="small" color={khaana.sub}>{say.mins(m.from, m.mins)}</T>
                <T w="m" color={khaana.ink}>{rupees(m.price)}<T size="small" color={khaana.sub}>{`   ★ ${m.stars}`}</T></T>
              </View>
              <Tap accessibilityLabel={on ? p.remove(say.menu[m.id]) : `${say.add}, ${say.menu[m.id]}`} accessibilityState={{ selected: on }} onPress={() => add(m.id)} style={{ minHeight: 44, minWidth: 76, borderRadius: 12, borderWidth: 1, borderColor: on ? khaana.red : '#e6cfc6', backgroundColor: on ? '#fdf0ee' : '#fff', alignItems: 'center', justifyContent: 'center', paddingHorizontal: 14 }}>
                <T w="s" color={khaana.red} style={{ fontSize: 14 }}>{on ? p.added : say.add}</T>
              </Tap>
            </View>
          );
        })}
      </ScrollView>

      {cart.length && !sheet ? (
        <Animated.View entering={reduced ? undefined : SlideInDown.duration(260)} exiting={reduced ? undefined : SlideOutDown.duration(160)} style={{ position: 'absolute', left: 12, right: 12, bottom: Math.max(inset.bottom, 14) }}>
          <Tap onPress={toPay} style={{ minHeight: 58, borderRadius: 16, backgroundColor: khaana.red, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 18 }}>
            <T w="s" color="#fff">{p.cart(items.length, total)}</T>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}><T w="s" color="#fff">{p.viewCart}</T><Icon name="next" size={16} color="#fff" /></View>
          </Tap>
        </Animated.View>
      ) : null}

      {exit ? (
        <View pointerEvents="box-none" style={{ position: 'absolute', left: 0, right: 0, bottom: 24, alignItems: 'center' }}>
          <Tap onPress={leave} style={{ minHeight: 48, borderRadius: 24, backgroundColor: '#fff', paddingLeft: 14, paddingRight: 20, flexDirection: 'row', alignItems: 'center', gap: 6, boxShadow: '0 4px 20px rgba(29,21,19,.2)' }}>
            <Icon name="back" size={18} color={khaana.ink} /><T w="s" color={khaana.ink}>{copy.stage.back}</T>
          </Tap>
        </View>
      ) : null}

      {sheet ? (
        <Animated.View entering={reduced ? undefined : FadeIn.duration(160)} exiting={reduced ? undefined : FadeOut.duration(120)} style={{ position: 'absolute', inset: 0, justifyContent: 'flex-end' }}>
          <Pressable accessibilityLabel={copy.close} onPress={sheet === 'paid' ? done : () => setSheet(undefined)} style={{ position: 'absolute', inset: 0, backgroundColor: 'rgba(29,21,19,.42)' }} />
          <Animated.View entering={reduced ? undefined : SlideInDown.duration(280)} style={{ backgroundColor: '#fff', borderTopLeftRadius: 26, borderTopRightRadius: 26, paddingHorizontal: 20, paddingTop: 20, paddingBottom: Math.max(inset.bottom, 14) + 6, gap: 14 }}>
            {sheet === 'cart' ? (
              <>
                <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                  <T w="s" size="h1" color={khaana.ink} accessibilityRole="header" style={{ flex: 1 }}>{p.order}</T>
                  <Tap accessibilityLabel={copy.close} onPress={() => setSheet(undefined)} style={{ width: 44, height: 44, marginRight: -10, alignItems: 'center', justifyContent: 'center' }}><Icon name="close" size={18} color={khaana.sub} /></Tap>
                </View>
                <View>
                  {items.map((m) => (
                    <View key={m.id} style={{ flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 52 }}>
                      <Plate m={m} size={36} />
                      <T w="m" color={khaana.ink} style={{ flex: 1 }}>{say.menu[m.id]}</T>
                      <T w="m" color={khaana.ink}>{rupees(m.price)}</T>
                    </View>
                  ))}
                  <View style={{ flexDirection: 'row', justifyContent: 'space-between', minHeight: 40, alignItems: 'center', borderTopWidth: 1, borderColor: khaana.line }}>
                    <T color={khaana.sub}>{p.delivery}</T><T w="m" color={khaana.green}>{p.free}</T>
                  </View>
                  <View style={{ flexDirection: 'row', justifyContent: 'space-between', minHeight: 44, alignItems: 'center', borderTopWidth: 1, borderColor: khaana.line }}>
                    <T w="s" color={khaana.ink}>{p.toPay}</T><T w="s" size="big" color={khaana.ink}>{rupees(total)}</T>
                  </View>
                </View>
                <Tap disabled={!total} onPress={pay} style={[red, { minHeight: 56, borderRadius: 16, alignItems: 'center' }]}><T w="s" color="#fff" style={{ fontSize: 17 }}>{p.pay(total)}</T></Tap>
                <T size="small" color={khaana.sub} style={{ textAlign: 'center' }}>{p.pretend}</T>
              </>
            ) : (
              <>
                <View accessibilityLiveRegion="polite" style={{ alignItems: 'center', gap: 6, paddingTop: 8, paddingBottom: 4 }}>
                  <View style={{ width: 52, height: 52, borderRadius: 26, backgroundColor: '#e4f3ea', alignItems: 'center', justifyContent: 'center' }}><Icon name="check" size={26} color={khaana.green} /></View>
                  <T w="s" size="h1" color={khaana.ink}>{p.placed}</T>
                  <T color={khaana.sub}>{p.arriving(slowest)}</T>
                </View>
                <Tap onPress={done} style={{ minHeight: 54, borderRadius: 16, backgroundColor: khaana.soft, alignItems: 'center', justifyContent: 'center' }}><T w="s" color={khaana.ink} style={{ fontSize: 16 }}>{p.done}</T></Tap>
                <T size="small" color={khaana.sub} style={{ textAlign: 'center' }}>{p.pretend}</T>
              </>
            )}
          </Animated.View>
        </Animated.View>
      ) : null}

      {bank !== undefined ? (
        <Animated.View accessibilityLiveRegion="polite" pointerEvents="none" entering={reduced ? undefined : SlideInUp.duration(320)} exiting={reduced ? undefined : SlideOutUp.duration(200)} style={{ position: 'absolute', top: under, left: 10, right: 10, borderRadius: 20, backgroundColor: '#fff', padding: 14, flexDirection: 'row', gap: 12, boxShadow: '0 10px 30px rgba(17,20,19,.22)' }}>
          <View style={{ width: 36, height: 36, borderRadius: 18, backgroundColor: '#e8ecf4', alignItems: 'center', justifyContent: 'center' }}><Icon name="message" size={18} color="#3b4f7a" /></View>
          <View style={{ flex: 1, gap: 2 }}>
            <T size="small" color="#5b635f">{p.bank.from}</T>
            <T w="s" color={khaana.ink}>{p.bank.body(bank)}</T>
            <T size="small" color="#5b635f">{demo ? p.bank.added : p.bank.notAdded}</T>
          </View>
        </Animated.View>
      ) : null}

      {/* As on the phone, the amount makes way for a payment. */}
      {arrived && !open && sheet !== 'cart' ? (
        <Animated.View entering={reduced || seen ? undefined : SlideInUp.duration(420)} style={{ position: 'absolute', top: hole ? 5 : Math.max(inset.top, 12) + 2, left: 0, right: 0, alignItems: 'center' }} pointerEvents="box-none">
          <Pill data={pill} startSmall onPress={ask} />
        </Animated.View>
      ) : null}
      {banner && !open ? <View pointerEvents="box-none" style={{ position: 'absolute', top: under, left: 10, right: 10 }}><Banner key={banner.title + banner.detail} said={banner} onPress={ask} onSkip={sheet === 'paid' ? undefined : skip} /></View> : null}
      {paused && nudge ? <Pause says={nudge} tone={pill.tone} top={under} onGo={() => setPaused(false)} onLeave={leave} /> : null}
      {open ? (
        <Animated.View entering={reduced ? undefined : FadeIn.duration(160)} exiting={reduced ? undefined : FadeOut.duration(90)} style={{ position: 'absolute', inset: 0 }}>
          <Pressable accessibilityLabel={copy.close} onPress={() => setOpen(false)} style={{ position: 'absolute', inset: 0, backgroundColor: 'rgba(8,10,9,.5)' }} />
          <View style={{ paddingTop: hole ? 6 : Math.max(inset.top, 8), paddingHorizontal: 8 }}><Moment categoryId="food" start={skipping ? 'skip' : undefined} shop={{ kind: 'food_app', name: SHOP }} onClose={() => setOpen(false)} onAsk={() => { setOpen(false); router.push('/ask'); }} onLeaveApp={leave} /></View>
        </Animated.View>
      ) : null}
    </View>
  );
}
