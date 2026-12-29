import { router, useLocalSearchParams } from 'expo-router';
import { useState, type ReactNode } from 'react';
import { View } from 'react-native';
import Animated, { FadeIn } from 'react-native-reanimated';
import { keptOf, leaving, LIMIT_GOOD, limitUsed, minimumAdds, paidFrom, type AccountsNow, type BankNow, type CardNow, type Leaving } from '../core/accounts.ts';
import { bankOf, isCard } from '../core/banks.ts';
import { longDate, rupees } from '../core/format.ts';
import { dayKey } from '../core/money.ts';
import { running } from '../core/repeats.ts';
import type { Spend } from '../core/types.ts';
import { whenTold } from '../features/Accounts.tsx';
import { CardBack } from '../features/CardBack.tsx';
import { Deck, type Account } from '../features/Deck.tsx';
import { SpendRow } from '../features/SpendRow.tsx';
import { useAccounts } from '../features/useAccounts.ts';
import { accountCopy } from '../i18n/accounts.ts';
import { payeeName } from '../i18n/payee.ts';
import { useCopy } from '../i18n/useCopy.ts';
import { useRepeatChoices } from '../state/repeats.ts';
import { useNow, useStore } from '../state/store.ts';
import { DayTile } from '../ui/DayTile.tsx';
import { Amount, Badge, Cap, Card, Chip, COLUMN, Hair, Panel, T, useReducedMotion } from '../ui/kit.tsx';
import { Level } from '../ui/Level.tsx';
import { Row } from '../ui/Row.tsx';
import { Screen } from '../ui/Screen.tsx';
import { c } from '../ui/tokens.ts';

/** How many of each are shown before they ask for more. A card bill is always shown: the sum under the list would be wrong without it. */
const AHEAD = 3;
const BEHIND = 4;
const MORE = 10;

/** Every bank account and card they have. The one in front decides what is below it. */
export default function AccountsPage() {
  const { of } = useLocalSearchParams<{ of?: string }>();
  const s = useStore();
  const t = useNow();
  const { lang } = useCopy();
  const { page: say, sheet, ...home } = accountCopy[lang];
  const { accounts: a } = useAccounts(s, t);
  const still = useReducedMotion();
  const told = (b: BankNow) => {
    const when = whenTold(b.at, t, lang);
    return b.worked ? home.worked(when) : b.account ? when[0].toUpperCase() + when.slice(1) : home.told('', when);
  };
  // The card whose bill comes first is the one to look at.
  const cards = [...a.cards].sort((x, y) => (x.bill?.due ?? '9').localeCompare(y.bill?.due ?? '9'));
  const banks = [...a.banks.map((b) => b.account), ...a.quiet];
  const all: Account[] = [
    ...a.banks.map((b) => ({ name: b.account, credit: false, amount: b.amount, note: told(b) })),
    ...a.quiet.map((name) => ({ name, credit: false, note: sheet.quiet })),
    ...cards.map((k) => ({ name: k.account, credit: true, amount: k.owed, note: k.billed ? say.owed : say.month })),
  ];
  const [at, setAt] = useState(of === 'card' && cards.length ? banks.length : of && isCard(of) ? Math.max(0, all.findIndex((x) => x.name === of)) : 0);
  const now = all[Math.min(at, all.length - 1)];
  const card = cards.find((k) => k.account === now?.name);
  return (
    <Screen title={say.title} back>
      {all.length ? <Deck accounts={all} at={at} onAt={setAt} /> : null}
      <Animated.View key={now?.name ?? 'none'} entering={still ? undefined : FadeIn.duration(220)} style={{ gap: 12, paddingTop: 4 }}>
        {card ? <CardPart k={card} a={a} /> : <BankPart name={now?.name} a={a} onBill={(name) => setAt(all.findIndex((x) => x.name === name))} />}
      </Animated.View>
    </Screen>
  );
}

function Paid({ title, sum, rows, whole }: { title: string; sum?: number; rows: Spend[]; whole?: boolean }) {
  const { categories } = useStore();
  const say = accountCopy[useCopy().lang].page;
  const [shown, setShown] = useState(BEHIND);
  return (
    <Panel>
      <Cap right={sum === undefined ? undefined : <T size="small" w="s" color={c.sub} style={COLUMN}>{rupees(sum)}</T>}>{title}</Cap>
      {rows.slice(0, shown).map((s, i) => <SpendRow key={s.id} s={s} whole={whole} inAccount withDate first={!i} category={categories.find((k) => k.id === s.categoryId)} />)}
      {rows.length > shown ? <View style={{ alignItems: 'flex-start', paddingTop: 4, paddingBottom: 12 }}><Chip label={say.more} onPress={() => setShown(shown + MORE)} /></View> : null}
    </Panel>
  );
}

const Sum = ({ label, value, color }: { label: string; value: number; color?: string }) => (
  <View>
    <Hair />
    <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12, paddingVertical: 12 }}>
      <T w="m" style={{ flexShrink: 1 }}>{label}</T><Amount value={value} size="big" w="s" color={color} />
    </View>
  </View>
);

function BankPart({ name, a, onBill }: { name?: string; a: AccountsNow; onBill: (card: string) => void }) {
  const s = useStore();
  const t = useNow();
  const { lang } = useCopy();
  const { page: say, sheet } = accountCopy[lang];
  const choices = useRepeatChoices((x) => x.choices);
  const bank = a.banks.find((b) => b.account === name);
  const write = () => router.push({ pathname: '/money', params: { of: 'bank', account: name ?? '' } });
  const soon = name === undefined ? [] : leaving(name, a, running(s.spends, t, choices), s.told, t).filter((x, i) => i < AHEAD || x.bill);
  const after = bank ? bank.amount - soon.reduce((n, x) => n + x.amount, 0) : 0;
  const paid = name === undefined ? [] : paidFrom(name, a, s.spends, t);
  const when = (x: Leaving) => (x.inDays < 0 ? say.late : say.soon[x.inDays] ?? say.inDays(x.inDays));
  return (
    <>
      {bank ? (
        <Panel>
          <Cap>{say.next}</Cap>
          {soon.map((x, i) => <Row key={x.key} first={!i} icon={<DayTile on={x.on} soon={x.inDays <= 1} />} title={x.bill ? say.bill(bankOf(x.name)) : payeeName(x.name, lang)} note={when(x)} right={<Amount value={x.amount} w="s" />} onPress={() => (x.bill ? onBill(x.name) : router.push('/repeats'))} />)}
          {soon.length ? <Sum label={after < 0 ? say.short : say.then} value={Math.abs(after)} color={after < 0 ? c.over : undefined} /> : <T color={c.sub} style={{ paddingTop: 4, paddingBottom: 12 }}>{say.quiet}</T>}
        </Panel>
      ) : null}
      {paid.length ? <Paid title={say.lately} rows={paid} whole /> : null}
      <Card>
        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12 }}>
          <T size="small" color={c.sub} style={{ flexShrink: 1 }}>{bank ? sheet.private : sheet.quiet}</T>
          <Chip label={bank ? sheet.fix : sheet.put} onPress={write} />
        </View>
      </Card>
    </>
  );
}

function CardPart({ k, a }: { k: CardNow; a: AccountsNow }) {
  const t = useNow();
  const { lang } = useCopy();
  const { page: say, sheet } = accountCopy[lang];
  const { bill } = k;
  const late = !!bill && bill.due < dayKey(t);
  const days = bill ? Math.round((Date.parse(`${bill.due}T00:00:00`) - Date.parse(`${dayKey(t)}T00:00:00`)) / 86_400_000) : 0;
  const lacks = bill && a.inBank !== undefined ? bill.left - a.inBank : undefined;
  const adds = bill && minimumAdds(bill);
  const used = limitUsed(k);
  const share = !used ? 0 : Math.max(1, Math.round(used * 100));
  const high = used !== undefined && used > LIMIT_GOOD;
  return (
    <>
      {bill ? (
        <Card>
          <View>
            <T size="big" w="s" accessibilityRole="header">{(late ? say.was : say.due)(bill.left, longDate(new Date(`${bill.due}T00:00:00`), lang))}</T>
            <T color={lacks !== undefined && lacks > 0 && !late ? c.low : c.sub}>{late ? sheet.late : [`${say.soon[days] ?? say.inDays(days)}.`, lacks === undefined ? '' : lacks > 0 ? say.lacks(lacks) : say.covers].join(' ')}</T>
          </View>
          {adds && bill.least ? (
            <View style={{ gap: 8 }}>
              <Pair a={<T size="small" color={c.sub}>{say.paying}</T>} b={<T size="small" color={c.sub}>{say.interest}</T>} />
              <Pair a={<T w="m">{say.all}</T>} b={<T w="s" color={c.saved}>{say.nothing}</T>} />
              <Pair a={<T w="m">{say.least(bill.least)}</T>} b={<T w="s" color={c.low}>{say.about(adds)}</T>} />
              <T size="small" color={c.sub}>{say.rate}</T>
            </View>
          ) : null}
        </Card>
      ) : (
        <Panel><Row first icon={<Badge icon={k.billed ? 'check' : 'bills'} saved={k.billed} />} title={k.billed ? say.paid : say.noBill} note={k.billed ? say.paidNote : undefined} /></Panel>
      )}
      <CardBack account={k.account} />
      {k.bought.length ? <Paid title={k.billed ? say.onNext : say.month} sum={k.bought.reduce((n, s) => n + keptOf(s), 0)} rows={k.bought} whole /> : null}
      {k.limit !== undefined ? (
        <Card style={{ gap: 8 }}>
          <Pair a={<T w="m">{say.limit}</T>} b={<Amount value={k.limit} w="s" />} />
          <Level fraction={used ?? 0} color={high ? c.low : c.ink} />
          <T size="small" color={high ? c.low : c.sub}>{(high ? say.high : say.good)(share)}</T>
        </Card>
      ) : null}
    </>
  );
}

const Pair = ({ a, b }: { a: ReactNode; b: ReactNode }) => <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12 }}>{a}{b}</View>;
