import { useEffect } from 'react';
import { View, type ViewStyle } from 'react-native';
import Animated, { Easing, useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';
import { SPLIT_WORTH, type Bill, type Comparison, type ShopId } from '../core/groceries.ts';
import { rupees } from '../core/format.ts';
import { Amount, Card, T, Tap, useReducedMotion } from '../ui/kit.tsx';
import { c } from '../ui/tokens.ts';

const H = 14;
const QUIET = c.heat[3];

/** One part of a bill. It slides to its new width so a change in the basket is seen. */
function Part({ share, style }: { share: number; style: ViewStyle }) {
  const reduced = useReducedMotion();
  const w = useSharedValue(share);
  useEffect(() => {
    w.value = withTiming(share, { duration: reduced ? 0 : 420, easing: Easing.out(Easing.cubic) });
  }, [share, reduced, w]);
  const wide = useAnimatedStyle(() => ({ width: `${w.value * 100}%` }));
  return <Animated.View style={[{ height: H }, style, wide]} />;
}

type Parts = { goods: number; delivery: number; kept?: number; short?: number };
function BillBar({ goods, delivery, kept = 0, short = 0, scale, lead }: Parts & { scale: number; lead: boolean }) {
  const ink = lead ? c.ink : QUIET;
  return (
    <View style={{ height: H, borderRadius: 4, overflow: 'hidden', flexDirection: 'row', backgroundColor: c.page }}>
      <Part share={goods / scale} style={{ backgroundColor: ink }} />
      <Part share={delivery / scale} style={{ backgroundColor: c.card, borderWidth: delivery ? 2 : 0, borderLeftWidth: 0, borderColor: ink }} />
      <Part share={kept / scale} style={{ backgroundColor: c.saved, opacity: 0.32 }} />
      <Part share={short / scale} style={{ borderWidth: short ? 1.5 : 0, borderStyle: 'dashed', borderColor: c.sub, borderLeftWidth: 0 }} />
    </View>
  );
}

const partsText = (b: Pick<Bill, 'goods' | 'delivery'>) => `${rupees(b.goods)} items${b.delivery ? ` + ${rupees(b.delivery)} delivery` : ', free delivery'}`;

const Key = ({ style, label }: { style: ViewStyle; label: string }) => (
  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}><View style={[{ width: 12, height: 12, borderRadius: 3 }, style]} /><T size="tiny" color={c.sub}>{label}</T></View>
);

/** The whole bill at each shop on one scale. Tap a shop to measure the saving against it. */
export function ShopBars({ cmp, against, onCompare }: { cmp: Comparison; against?: ShopId; onCompare: (id: ShopId) => void }) {
  const { bills, split, best } = cmp;
  const scale = Math.max(1, ...bills.map((b) => (b.shortBy ? Math.max(b.goods, b.shop.minOrder) : b.total)));
  const measured = bills.find((b) => b.shop.id === against);
  const kept = best && measured ? measured.total - best.total : 0;
  const splitParts = split && { goods: split.bills.reduce((n, b) => n + b.goods, 0), delivery: split.bills.reduce((n, b) => n + b.delivery, 0) };
  const choices = bills.filter((b) => !b.shortBy && (split || b !== cmp.single));
  return (
    <Card style={{ paddingHorizontal: 16, paddingTop: 14, paddingBottom: 14 }}>
      <T w="s">The whole bill</T>
      {choices.length > 1 ? <T size="small" color={c.sub}>Tap the shop you usually use to compare with it.</T> : null}
      <View style={{ paddingTop: 6 }}>
        {bills.map((b) => {
          const lead = !split && b === cmp.single;
          const on = b.shop.id === against;
          const tappable = choices.length > 1 && choices.includes(b);
          const note = b.shortBy ? `${rupees(b.shortBy)} short of its ${rupees(b.shop.minOrder)} minimum` : partsText(b);
          return (
            <Tap
              key={b.shop.id}
              disabled={!tappable}
              accessibilityRole={tappable ? 'radio' : 'none'}
              aria-checked={tappable ? on : undefined}
              accessibilityLabel={`${b.shop.name}, ${b.shortBy ? note : `${rupees(b.total)}, ${note}`}`}
              onPress={() => onCompare(b.shop.id)}
              style={{ paddingVertical: 9, gap: 5 }}>
              <View style={{ flexDirection: 'row', alignItems: 'baseline', gap: 8 }}>
                <T w={lead ? 's' : 'm'} color={b.shortBy ? c.sub : c.ink} style={{ flex: 1 }}>{b.shop.name}{on ? <T size="small" color={c.sub}>  comparing with this</T> : null}</T>
                {b.shortBy ? <T size="small" color={c.sub}>Won’t deliver yet</T> : <Amount value={b.total} w={lead ? 's' : 'm'} />}
              </View>
              <BillBar scale={scale} lead={lead} goods={b.goods} delivery={b.shortBy ? 0 : b.delivery} kept={lead ? kept : 0} short={b.shortBy} />
              <T size="small" color={c.sub}>{note}</T>
            </Tap>
          );
        })}
        <View style={{ paddingVertical: 9, gap: 5, minHeight: 44 }}>
          <View style={{ flexDirection: 'row', alignItems: 'baseline', gap: 8 }}>
            <T w={split ? 's' : 'm'} color={split ? c.ink : c.sub} style={{ flex: 1 }}>Two orders</T>
            {split ? <Amount value={split.total} w="s" /> : null}
          </View>
          {splitParts ? <BillBar scale={scale} lead {...splitParts} kept={kept} /> : null}
          <T size="small" color={c.sub}>{splitParts ? partsText(splitParts) : bills.filter((b) => !b.shortBy).length > 1 ? `Not worth it. It wouldn’t save you even ${rupees(SPLIT_WORTH)}.` : 'This basket is too small to divide.'}</T>
        </View>
      </View>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', columnGap: 16, rowGap: 4, paddingTop: 6 }}>
        <Key style={{ backgroundColor: c.ink }} label="Items" />
        <Key style={{ borderWidth: 2, borderColor: c.ink }} label="Delivery" />
        {kept > 0 ? <Key style={{ backgroundColor: c.saved, opacity: 0.32 }} label="What you keep" /> : null}
      </View>
    </Card>
  );
}
