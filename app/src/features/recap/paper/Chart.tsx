import { useEffect, useState } from 'react';
import { PixelRatio, View } from 'react-native';
import Animated, { Easing, useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';
import Svg, { Path } from 'react-native-svg';
import type { StoryPage } from '../../../brain/recap/index.ts';
import { rupees } from '../../../core/format.ts';
import type { Lang } from '../../../core/types.ts';
import { itemWords } from '../../../i18n/items.ts';
import { paperCopy } from '../../../i18n/recap/paper.ts';
import { chartOf, FOOT } from './chart.ts';
import { widthOf } from './fit.ts';
import { INK, PAPER, RED } from './style.ts';
import { Kick, Swap, useSheet, Words } from './Print.tsx';

type Props = { page: StoryPage; out: boolean; months: { now: string; before: string }; lang: Lang };
const LABEL = 21;
/** The most of the chart that the name of the payment takes. */
const WIDE = 0.46;

export function Chart(props: Props) {
  const [box, set] = useState<{ width: number; height: number }>();
  return (
    <View style={{ flex: 1, minHeight: 120, marginTop: 8, marginBottom: 4 }} onLayout={(e) => set(e.nativeEvent.layout)}>
      {box && box.height > 80 ? <Lines {...props} w={box.width} h={box.height} /> : null}
    </View>
  );
}

function Lines({ page, out, months, lang, w, h }: Props & { w: number; h: number }) {
  const { still } = useSheet();
  const t = paperCopy[lang];
  const names = { now: `${months.now} ${rupees(page.now)}`, before: `${months.before} ${rupees(page.before)}`, without: `${months.before} ${rupees(page.without.before)}` };
  const x = chartOf(page, w, h, Math.ceil(Math.max(widthOf(names.now), widthOf(names.without)) * LABEL * 1.02 * Math.min(1.2, PixelRatio.getFontScale())) + 2);
  const p = useSharedValue(out ? 1 : 0);
  useEffect(() => { p.value = still ? Number(out) : withTiming(Number(out), { duration: 650, easing: Easing.out(Easing.cubic) }); }, [out, still]);
  const fall = useAnimatedStyle(() => ({ transform: [{ translateY: p.value * x.drop }] }), [x.drop]);
  const name = useAnimatedStyle(() => ({ opacity: 1 - p.value }));
  // The name stands above the step. When the line comes up to there, it stands beside the step, where only one line passes.
  const above = 32 + (x.base - 34) * 0.08;
  const isTall = x.height(Math.max(x.x, w * WIDE)) <= above + 52;
  const left = x.x < w * (isTall ? 0.6 : 0.5);
  const nameTop = isTall ? (left ? x.top + 10 : 32) : above;
  const middle = (Math.max(x.top, nameTop + 50) + x.start) / 2;
  const all = { position: 'absolute', left: 0, top: 0 } as const;
  return (
    <View accessible accessibilityRole="image" accessibilityLabel={`${names.now}. ${out ? names.without : names.before}.`} style={{ width: w, height: h }}>
      <Svg width={w} height={h} style={all}>
        <Path d={x.dots} stroke={INK} strokeWidth={2} strokeLinecap="round" fill="none" opacity={0.55} />
        <Path d={`M0 ${x.base}H${w}`} stroke={INK} strokeWidth={1.5} />
        <Path d={x.first} stroke={RED} strokeWidth={3.5} fill="none" />
      </Svg>
      <Animated.View style={[all, name]}>
        <Svg width={w} height={h}>{isTall ? null : <Path d={`M${x.x} ${nameTop + 48}V${x.top}`} stroke={RED} strokeWidth={1.5} />}</Svg>
      </Animated.View>
      <View style={[all, { width: w, height: x.start + 1.7, overflow: 'hidden' }]}>
        <Animated.View style={fall}><Svg width={w} height={h}><Path d={x.second} stroke={RED} strokeWidth={3.5} fill="none" /></Svg></Animated.View>
      </View>
      {x.isCut ? <Animated.View style={[all, name]}><Svg width={w} height={h}><Path d={`M${x.x - 8} ${middle + 3}l16 -6`} stroke={PAPER} strokeWidth={9} /><Path d={`M${x.x - 8} ${middle - 2}l16 -6M${x.x - 8} ${middle + 8}l16 -6`} stroke={RED} strokeWidth={2} /></Svg></Animated.View> : null}
      <Svg width={w} height={h} style={all}><Path d={x.now} stroke={INK} strokeWidth={5} fill="none" /></Svg>
      <Animated.View style={[{ position: 'absolute', top: nameTop, maxWidth: w * WIDE }, left ? { left: isTall ? x.x + 10 : 0 } : { right: w - x.x + 8 }, name]}>
        <Words size={18} line={1.25} lines={1} color={RED}>{page.big.item ? itemWords(lang, page.big.item) : page.big.shop}</Words>
        <Words size={18} line={1.25} color={RED} style={left ? null : { textAlign: 'right' }}>{rupees(page.big.amount)}</Words>
      </Animated.View>
      <Swap on={out} style={{ position: 'absolute', top: 0, left: 0, width: w }}
        first={<Kick color={RED} style={{ textAlign: 'right' }}>{names.before}</Kick>} second={<Kick style={{ textAlign: 'right' }}>{names.now}</Kick>} />
      <Swap on={out} style={{ position: 'absolute', top: x.low.y, left: 0, width: w }}
        first={<Kick style={{ textAlign: 'right' }}>{names.now}</Kick>} second={<Kick color={RED} style={{ textAlign: 'right' }}>{names.without}</Kick>} />
      <View style={{ position: 'absolute', top: h - FOOT + 2, left: 0, width: w, flexDirection: 'row', justifyContent: 'space-between' }}>
        <Words size={18} line={1.3}>{t.day(1)}</Words>
        <Words size={18} line={1.3}>{t.day(page.till)}</Words>
      </View>
    </View>
  );
}
