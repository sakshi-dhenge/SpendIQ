import { router } from 'expo-router';
import { useEffect, useMemo, useState } from 'react';
import { Platform, Pressable, ScrollView, View } from 'react-native';
import Animated, { FadeIn, FadeOut, SlideInUp } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Circle, Ellipse, Path } from 'react-native-svg';
import { rupees } from '../core/format.ts';
import { categoryState, todayState } from '../core/money.ts';
import { useStageState } from '../features/stageState.ts';
import { Moment } from '../moment/Moment.tsx';
import { Pill } from '../moment/Pill.tsx';
import { pillFor } from '../moment/pillData.ts';
import { useCopy } from '../i18n/useCopy.ts';
import { useNow, useStore } from '../state/store.ts';
import { Icon } from '../ui/Icon.tsx';
import { T, Tap, useReducedMotion } from '../ui/kit.tsx';

/** A pretend food app, so the bubble can be tried anywhere. Every name and price here is invented. */
const MENU = [
  { id: 'biryani', from: 'Biryani House', price: 500, mins: 32, food: '#e2a03f', dots: '#7b2f14', leaf: '#4d8a4a' },
  { id: 'bowl', from: 'Bowl Story', price: 320, mins: 27, food: '#e8773c', dots: '#fff3e2', leaf: '#5d9a52' },
  { id: 'dosa', from: 'Udupi Corner', price: 180, mins: 22, food: '#d9a150', dots: '#f3e6cf', leaf: '#6aa35a' },
  { id: 'brownie', from: 'Night Bakery', price: 240, mins: 18, food: '#5a3325', dots: '#c98b5c', leaf: '#e9d3bd' },
] as const;

const Plate = ({ m, size }: { m: (typeof MENU)[number]; size: number }) => (
  <Svg width={size} height={size} viewBox="0 0 100 100">
    <Ellipse cx={50} cy={56} rx={44} ry={40} fill="rgba(80,40,10,.10)" />
    <Circle cx={50} cy={50} r={42} fill="#fff" />
    <Circle cx={50} cy={50} r={34} fill="#f4efe9" />
    <Circle cx={50} cy={50} r={29} fill={m.food} />
    {[[40, 42, 5], [58, 38, 4], [62, 54, 5.5], [46, 60, 4.5], [36, 54, 3], [52, 48, 3.4]].map(([x, y, r]) => <Circle key={`${x}${y}`} cx={x} cy={y} r={r} fill={m.dots} opacity={0.85} />)}
    <Path d="M52 30c7 0 11 4 12 10-7 0-11-4-12-10Z" fill={m.leaf} />
    <Path d="M38 66c5-3 10-2 13 2-5 3-10 2-13-2Z" fill={m.leaf} />
  </Svg>
);

export default function Shop() {
  const { categories, spends, profile } = useStore();
  const { copy } = useCopy();
  const say = copy.shop;
  const t = useNow();
  const inset = useSafeAreaInsets();
  const reduced = useReducedMotion();
  // The demo phone has a camera hole to wrap around. Real phones may not take taps up there.
  const hole = Platform.OS === 'web' && inset.top >= 40;
  const [arrived, setArrived] = useState(false);
  const [open, setOpen] = useState(false);
  const [seen, setSeen] = useState(false);
  const food = categories.find((k) => k.id === 'food') ?? categories[0];
  const pill = useMemo(() => pillFor(food, categoryState(food, spends, t), todayState(food, spends, t), profile.lang), [food, spends, t.getTime(), profile.lang]);
  useEffect(() => {
    const id = setTimeout(() => setArrived(true), 700);
    return () => clearTimeout(id);
  }, []);
  useEffect(() => {
    useStageState.setState({ covered: open });
    return () => useStageState.setState({ covered: false });
  }, [open]);
  return (
    <View style={{ flex: 1, backgroundColor: '#fff' }}>
      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingTop: hole ? inset.top + 14 : Math.max(inset.top, 12) + 46, paddingHorizontal: 18, paddingBottom: 32, gap: 18 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
          <View style={{ flex: 1 }}>
            <T w="s" size="h1" color="#b3261e">Khaana</T>
            <T size="small" color="#6d625c">{say.note}</T>
          </View>
          <Tap accessibilityLabel={say.leave} onPress={() => (router.canGoBack() ? router.back() : router.replace('/'))} style={{ width: 44, height: 44, borderRadius: 22, backgroundColor: '#f6f1ed', alignItems: 'center', justifyContent: 'center' }}><Icon name="close" size={18} /></Tap>
        </View>
        <View style={{ height: 48, borderRadius: 14, backgroundColor: '#f6f1ed', flexDirection: 'row', alignItems: 'center', gap: 10, paddingHorizontal: 14 }}>
          <Icon name="search" size={18} color="#6d625c" />
          <T color="#6d625c">{say.search}</T>
        </View>
        <View style={{ borderRadius: 22, backgroundColor: '#fff1e3', padding: 18, overflow: 'hidden', minHeight: 178, justifyContent: 'space-between' }}>
          <View style={{ position: 'absolute', right: -34, top: -8 }}><Plate m={MENU[0]} size={200} /></View>
          <View style={{ width: '58%', gap: 4 }}>
            <T w="s" size="h1">{say.hungry(MENU[0].mins)}</T>
            <T size="small" color="#6d625c">{`${say.menu[MENU[0].id]}, ${rupees(MENU[0].price)}`}</T>
          </View>
          <View style={{ alignSelf: 'flex-start', minHeight: 40, borderRadius: 12, backgroundColor: '#b3261e', justifyContent: 'center', paddingHorizontal: 18 }}><T w="s" color="#fff" style={{ fontSize: 14 }}>{say.order}</T></View>
        </View>
        <T w="s" size="big">{say.near}</T>
        {MENU.slice(1).map((m) => (
          <View key={m.id} style={{ flexDirection: 'row', alignItems: 'center', gap: 14 }}>
            <View style={{ width: 84, height: 84, borderRadius: 20, backgroundColor: '#fbf4ee', alignItems: 'center', justifyContent: 'center' }}><Plate m={m} size={72} /></View>
            <View style={{ flex: 1, gap: 2 }}>
              <T w="s">{say.menu[m.id]}</T>
              <T size="small" color="#6d625c">{say.mins(m.from, m.mins)}</T>
              <T w="m">{rupees(m.price)}</T>
            </View>
            <View style={{ minHeight: 40, borderRadius: 12, borderWidth: 1, borderColor: '#e6cfc6', justifyContent: 'center', paddingHorizontal: 18 }}><T w="s" color="#b3261e" style={{ fontSize: 14 }}>{say.add}</T></View>
          </View>
        ))}
      </ScrollView>
      {arrived && !open ? (
        <Animated.View entering={reduced || seen ? undefined : SlideInUp.duration(420)} style={{ position: 'absolute', top: hole ? 5 : Math.max(inset.top, 12) + 2, left: 0, right: 0, alignItems: 'center' }} pointerEvents="box-none">
          <Pill data={pill} startSmall={seen} onPress={() => { setSeen(true); setOpen(true); }} />
        </Animated.View>
      ) : null}
      {open ? (
        <Animated.View entering={reduced ? undefined : FadeIn.duration(160)} exiting={reduced ? undefined : FadeOut.duration(90)} style={{ position: 'absolute', inset: 0 }}>
          <Pressable accessibilityLabel={copy.close} onPress={() => setOpen(false)} style={{ position: 'absolute', inset: 0, backgroundColor: 'rgba(8,10,9,.5)' }} />
          <View style={{ paddingTop: hole ? 6 : Math.max(inset.top, 8), paddingHorizontal: 8 }}><Moment categoryId="food" onClose={() => setOpen(false)} onLeaveApp={() => (router.canGoBack() ? router.back() : router.replace('/'))} /></View>
        </Animated.View>
      ) : null}
    </View>
  );
}
