import { useMemo, useState } from 'react';
import { View } from 'react-native';
import { oneDecimal, rupees } from '../core/format.ts';
import { addOne, amountText, applyTip, compare, goalGain, itemOf, ITEMS, MAX_QTY, packText, savingAgainst, setQty, STARTER, tipFor, unitPrice, type Bill, type ShopId, type Tip } from '../core/groceries.ts';
import { goalState } from '../core/money.ts';
import { useBasket } from '../features/groceryBasket.ts';
import { ShopBars } from '../features/ShopBars.tsx';
import { groceryCopy, itemName, UNIT_NAME } from '../i18n/groceries.ts';
import { useCopy } from '../i18n/useCopy.ts';
import { useNow, useStore } from '../state/store.ts';
import { Screen } from '../ui/Screen.tsx';
import { Amount, Badge, Button, Card, SavedBadge, T, Tap } from '../ui/kit.tsx';
import { c, radius } from '../ui/tokens.ts';

const names = (bills: Bill[]) => bills.map((b) => b.shop.name).join(' + ');

export default function Groceries() {
  const { goal, skips } = useStore();
  const { lang } = useCopy();
  const say = groceryCopy[lang];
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
    ? say.short(nearest.shortBy, nearest.shop.name)
    : best.bills.length > 1
      ? say.orderBoth(best.bills[0].shop.name, best.bills[1].shop.name)
      : open === 1
        ? say.orderOnly(best.bills[0].shop.name)
        : say.order(best.bills[0].shop.name);

  return (
    <Screen
      title={say.title}
      back
      right={lines.length ? <Tap accessibilityLabel={say.clearLabel} onPress={() => set([])} style={{ minHeight: 44, minWidth: 44, paddingHorizontal: 8, justifyContent: 'center' }}><T w="m" color={c.sub}>{say.clear}</T></Tap> : null}
      onScrollY={(y) => setAway(y > 200)}
      pinned={
        away && best ? (
          <View style={{ backgroundColor: c.card, borderTopWidth: 1, borderColor: c.line, paddingHorizontal: 20, paddingVertical: 10, flexDirection: 'row', alignItems: 'center', gap: 12 }}>
            <View style={{ flex: 1 }}>
              <T w="m" numberOfLines={1}>{names(best.bills)}</T>
              <T size="small" color={saving?.amount ? c.saved : c.sub}>{saving?.amount ? say.less(saving.amount, saving.shop.name) : say.samplePrices}</T>
            </View>
            <Amount value={best.total} size="h1" w="s" />
          </View>
        ) : null
      }>
      <View style={{ paddingHorizontal: 6, gap: 6 }}>
        <T size="small" color={c.sub}>{say.sampleNote}</T>
        {!lines.length ? (
          <>
            <T size="title" w="s">{say.empty}</T>
            <T color={c.sub}>{say.emptyNote}</T>
          </>
        ) : (
          <>
            <T size={best ? 'h1' : 'title'} w="s" aria-live="polite">{headline}</T>
            {best ? (
              <View style={{ flexDirection: 'row', alignItems: 'baseline', gap: 8, flexWrap: 'wrap' }}><Amount value={best.total} size="hero" w="s" /><T color={c.sub}>{best.bills.length > 1 ? say.deliveredBoth : say.delivered}</T></View>
            ) : (
              <T color={c.sub}>{say.shortNote(nearest.goods)}</T>
            )}
            {saving ? <T w="s" size="big" color={saving.amount ? c.saved : c.ink}>{saving.amount ? say.less(saving.amount, saving.shop.name) : say.same(saving.shop.name)}</T> : null}
            {gain ? <T color={c.sub}>{gain.once >= 1 ? say.keepOnce(goal.name, oneDecimal(gain.once)) : say.keepWeekly(goal.name, oneDecimal(gain.weekly))}</T> : null}
          </>
        )}
      </View>
      {lines.length ? <ShopBars cmp={cmp} against={saving?.shop.id} onCompare={setUsual} /> : <Button label={say.start} icon="groceries" onPress={() => set(STARTER)} />}
      {best ? <TipCard tip={tip} inBasket={lines.some((l) => l.itemId === tip?.itemId)} onApply={() => tip && set(applyTip(lines, tip))} /> : null}
      <Card style={{ padding: 16, gap: 12 }}>
        <T w="s">{say.basket}</T>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
          {ITEMS.map((i) => {
            const on = lines.some((l) => l.itemId === i.id);
            return (
              <Tap key={i.id} accessibilityRole="checkbox" aria-checked={on} accessibilityLabel={itemName(i, lang)} onPress={() => set(on ? setQty(lines, i.id, 0) : addOne(lines, i.id))} style={{ minHeight: 44, paddingHorizontal: 13, borderRadius: radius.button - 2, justifyContent: 'center', backgroundColor: on ? c.ink : c.page }}>
                <T size="small" w="m" color={on ? '#fff' : c.ink}>{itemName(i, lang)}</T>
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
                    <T w="m">{itemName(i, lang)}  <T color={c.sub}>{rupees(p.cost)}</T></T>
                    <T size="small" color={c.sub}>{packText(p.packs, i.unit, lang)}</T>
                    <T size="small" color={c.sub}>{say.unitPrice(unitPrice(p.cost, p.amount, i.unit), UNIT_NAME[lang][i.unit])}</T>
                    {shown.length > 1 ? <T size="small" w="m">{bill.shop.name}</T> : null}
                  </View>
                  <Step label={say.lessOf(itemName(i, lang))} sign="−" onPress={() => set(setQty(lines, l.itemId, l.qty - 1))} />
                  <T w="s" style={{ minWidth: 64, textAlign: 'center' }}>{amountText(p.amount, i.unit, lang)}</T>
                  <Step label={say.moreOf(itemName(i, lang))} sign="+" disabled={l.qty >= MAX_QTY} onPress={() => set(addOne(lines, l.itemId))} />
                </View>
              );
            })}
          </View>
        ) : null}
      </Card>
      <T size="small" color={c.sub} style={{ paddingHorizontal: 4 }}>{say.foot}</T>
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
  const { lang } = useCopy();
  const say = groceryCopy[lang].tip;
  const i = tip && itemOf(tip.itemId);
  const name = i ? itemName(i, lang) : '';
  const title = !tip || !i ? say.none
    : tip.kind === 'pack' ? say.pack(name, packText(tip.packs, i.unit, lang))
    : inBasket ? say.addMore(name, amountText(i.step, i.unit, lang), tip.saves) : say.add(name, tip.saves);
  const body = !tip ? say.noneNote : tip.kind === 'pack' ? say.packNote(tip.saves, tip.shop.name) : say.addNote(tip.cost, tip.shop.fee);
  return (
    <Card style={{ minHeight: 84, padding: 16, flexDirection: 'row', alignItems: 'center', gap: 12 }}>
      {tip ? <SavedBadge /> : <Badge icon="check" fg={c.sub} />}
      <View style={{ flex: 1 }}><T w="m">{title}</T><T size="small" color={c.sub}>{body}</T></View>
      {tip ? (
        <Tap accessibilityLabel={title} onPress={onApply} style={{ minHeight: 44, minWidth: 64, paddingHorizontal: 12, borderRadius: radius.button - 2, backgroundColor: c.ink, alignItems: 'center', justifyContent: 'center' }}>
          <T w="s" color="#fff">{tip.kind === 'pack' ? say.switch : say.addButton}</T>
        </Tap>
      ) : null}
    </Card>
  );
}
