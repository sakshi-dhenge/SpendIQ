import { useMemo, useState } from 'react';
import { View } from 'react-native';
import { oneDecimal, rupees } from '../core/format.ts';
import { addOne, amountText, applyTip, compare, goalGain, itemOf, ITEMS, MAX_QTY, packText, savingAgainst, setQty, STARTER, tipFor, unitName, unitPrice, type Bill, type ShopId, type Tip } from '../core/groceries.ts';
import { goalState } from '../core/money.ts';
import { useBasket } from '../features/groceryBasket.ts';
import { ShopBars } from '../features/ShopBars.tsx';
import { useNow, useStore } from '../state/store.ts';
import { Screen } from '../ui/Screen.tsx';
import { Amount, Badge, Button, Card, SavedBadge, T, Tap } from '../ui/kit.tsx';
import { c, radius } from '../ui/tokens.ts';

const days = (n: number) => {
  const s = oneDecimal(n);
  return s === '0' ? 'a little' : `${s} ${s === '1' ? 'day' : 'days'}`;
};
const names = (bills: Bill[]) => bills.map((b) => b.shop.name).join(' + ');

export default function Groceries() {
  const { goal, skips } = useStore();
  const t = useNow();
  const { lines, set } = useBasket();
  const [usual, setUsual] = useState<ShopId>();
  const [away, setAway] = useState(false);
  const cmp = useMemo(() => compare(lines), [lines]);
  const { best } = cmp;
  const tip = useMemo(() => best && tipFor(lines, best), [lines, best]);
  const saving = savingAgainst(cmp, usual);
  const gain = goalGain(saving?.amount ?? 0, goal, goalState(goal, skips, t).left);
  const nearest = cmp.bills.reduce((a, b) => (b.shortBy < a.shortBy ? b : a));
  const open = cmp.bills.filter((b) => !b.shortBy).length;
  const shown = best?.bills ?? [nearest];
  const headline = !best
    ? `${rupees(nearest.shortBy)} more and ${nearest.shop.name} will deliver`
    : best.bills.length > 1
      ? `Order from ${best.bills.map((b) => b.shop.name).join(' and ')}`
      : open === 1
        ? `Only ${best.bills[0].shop.name} delivers an order this small`
        : `Order from ${best.bills[0].shop.name}`;

  return (
    <Screen
      title="Groceries"
      back
      right={lines.length ? <Tap accessibilityLabel="Empty the basket" onPress={() => set([])} style={{ minHeight: 44, minWidth: 44, paddingHorizontal: 8, justifyContent: 'center' }}><T w="m" color={c.sub}>Clear</T></Tap> : null}
      onScrollY={(y) => setAway(y > 200)}
      pinned={
        away && best ? (
          <View style={{ backgroundColor: c.card, borderTopWidth: 1, borderColor: c.line, paddingHorizontal: 20, paddingVertical: 10, flexDirection: 'row', alignItems: 'center', gap: 12 }}>
            <View style={{ flex: 1 }}>
              <T w="m" numberOfLines={1}>{names(best.bills)}</T>
              <T size="small" color={saving?.amount ? c.saved : c.sub}>{saving?.amount ? `${rupees(saving.amount)} less than ${saving.shop.name}` : 'Sample prices'}</T>
            </View>
            <Amount value={best.total} size="h1" w="s" />
          </View>
        ) : null
      }>
      <View style={{ paddingHorizontal: 6, gap: 6 }}>
        <T size="small" color={c.sub}>Sample prices from made-up shops</T>
        {!lines.length ? (
          <>
            <T size="title" w="s">What do you need?</T>
            <T color={c.sub}>Tap a few things below. I’ll find the cheapest way to get them.</T>
          </>
        ) : (
          <>
            <T size={best ? 'h1' : 'title'} w="s" aria-live="polite">{headline}</T>
            {best ? (
              <View style={{ flexDirection: 'row', alignItems: 'baseline', gap: 8, flexWrap: 'wrap' }}><Amount value={best.total} size="hero" w="s" /><T color={c.sub}>{best.bills.length > 1 ? 'for both, delivered' : 'delivered'}</T></View>
            ) : (
              <T color={c.sub}>Your basket comes to {rupees(nearest.goods)} there. If nothing else is running out, it can wait.</T>
            )}
            {saving ? <T w="s" size="big" color={saving.amount ? c.saved : c.ink}>{saving.amount ? `${rupees(saving.amount)} less than ${saving.shop.name}` : `Same price at ${saving.shop.name}`}</T> : null}
            {gain ? <T color={c.sub}>{gain.once >= 1 ? `Keep it for ${goal.name} and you’re ${days(gain.once)} closer.` : `Do this every week and ${goal.name} is ${days(gain.weekly)} closer.`}</T> : null}
          </>
        )}
      </View>
      {lines.length ? <ShopBars cmp={cmp} against={saving?.shop.id} onCompare={setUsual} /> : <Button label="Start with a usual basket" icon="groceries" onPress={() => set(STARTER)} />}
      {best ? <TipCard tip={tip} inBasket={lines.some((l) => l.itemId === tip?.itemId)} onApply={() => tip && set(applyTip(lines, tip))} /> : null}
      <Card style={{ padding: 16, gap: 12 }}>
        <T w="s">Your basket</T>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
          {ITEMS.map((i) => {
            const on = lines.some((l) => l.itemId === i.id);
            return (
              <Tap key={i.id} accessibilityRole="checkbox" aria-checked={on} accessibilityLabel={i.name} onPress={() => set(on ? setQty(lines, i.id, 0) : addOne(lines, i.id))} style={{ minHeight: 44, paddingHorizontal: 13, borderRadius: radius.button - 2, justifyContent: 'center', backgroundColor: on ? c.ink : c.page }}>
                <T size="small" w="m" color={on ? '#fff' : c.ink}>{i.name}</T>
              </Tap>
            );
          })}
        </View>
        {lines.length ? (
          <View>
            {lines.map((l) => {
              const i = itemOf(l.itemId);
              const bill = shown.find((b) => b.lines.some((p) => p.itemId === l.itemId))!;
              const p = bill.lines.find((x) => x.itemId === l.itemId)!;
              return (
                <View key={l.itemId} style={{ flexDirection: 'row', alignItems: 'center', minHeight: 64, paddingVertical: 8, borderTopWidth: 1, borderColor: c.line }}>
                  <View style={{ flex: 1, paddingRight: 8 }}>
                    <T w="m">{i.name}  <T color={c.sub}>{rupees(p.cost)}</T></T>
                    <T size="small" color={c.sub}>{packText(p.packs, i.unit)}</T>
                    <T size="small" color={c.sub}>{`${rupees(unitPrice(p.cost, p.amount, i.unit))} a ${unitName(i.unit)}`}</T>
                    {shown.length > 1 ? <T size="small" w="m">{bill.shop.name}</T> : null}
                  </View>
                  <Step label={`Less ${i.name}`} sign="−" onPress={() => set(setQty(lines, l.itemId, l.qty - 1))} />
                  <T w="s" style={{ minWidth: 64, textAlign: 'center' }}>{amountText(p.amount, i.unit)}</T>
                  <Step label={`More ${i.name}`} sign="+" disabled={l.qty >= MAX_QTY} onPress={() => set(addOne(lines, l.itemId))} />
                </View>
              );
            })}
          </View>
        ) : null}
      </Card>
      <T size="small" color={c.sub} style={{ paddingHorizontal: 4 }}>These shops and prices are made up to show how it works. They aren’t live, and SpendIQ doesn’t place the order.</T>
    </Screen>
  );
}

const Step = ({ label, sign, onPress, disabled }: { label: string; sign: string; onPress: () => void; disabled?: boolean }) => (
  <Tap accessibilityLabel={label} disabled={disabled} onPress={onPress} style={{ width: 44, height: 44, borderRadius: radius.button - 2, backgroundColor: c.page, alignItems: 'center', justifyContent: 'center', opacity: disabled ? 0.4 : 1 }}>
    <T size="big" w="s">{sign}</T>
  </Tap>
);

/** Always takes its place, even with nothing to suggest, so the basket below doesn't jump under a thumb. */
function TipCard({ tip, inBasket, onApply }: { tip?: Tip; inBasket: boolean; onApply: () => void }) {
  const i = tip && itemOf(tip.itemId);
  const name = i?.name.toLowerCase();
  const title = !tip || !i ? 'Nothing left to trim' : tip.kind === 'pack' ? `Get ${name} as ${packText(tip.packs, i.unit)}` : `Add ${inBasket ? `${amountText(i.step, i.unit)} more ` : ''}${name}, pay ${rupees(tip.saves)} less`;
  const body = !tip ? 'No pack size or extra item makes this cheaper.' : tip.kind === 'pack' ? `Same amount, ${rupees(tip.saves)} less at ${tip.shop.name}.` : `It’s ${rupees(tip.cost)}, and it removes the ${rupees(tip.shop.fee)} delivery fee.`;
  return (
    <Card style={{ minHeight: 84, padding: 16, flexDirection: 'row', alignItems: 'center', gap: 12 }}>
      {tip ? <SavedBadge /> : <Badge icon="check" fg={c.sub} />}
      <View style={{ flex: 1 }}><T w="m">{title}</T><T size="small" color={c.sub}>{body}</T></View>
      {tip ? (
        <Tap accessibilityLabel={title} onPress={onApply} style={{ minHeight: 44, minWidth: 64, paddingHorizontal: 12, borderRadius: radius.button - 2, backgroundColor: c.ink, alignItems: 'center', justifyContent: 'center' }}>
          <T w="s" color="#fff">{tip.kind === 'pack' ? 'Switch' : 'Add'}</T>
        </Tap>
      ) : null}
    </Card>
  );
}
