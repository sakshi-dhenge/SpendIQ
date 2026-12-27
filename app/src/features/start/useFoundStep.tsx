import { useMemo, useState } from 'react';
import { View } from 'react-native';
import type { BillKind, Tell } from '../../core/about.ts';
import { rupees } from '../../core/format.ts';
import type { FirstLook } from '../../core/messageImport.ts';
import type { Lang } from '../../core/types.ts';
import { aboutCopy } from '../../i18n/about.ts';
import { startCopy } from '../../i18n/start.ts';
import { Card, T, Tap } from '../../ui/kit.tsx';
import { NightButton, Rise } from '../../ui/night.tsx';
import { c } from '../../ui/tokens.ts';
import { AmountEdit, Chips, DayEdit, Rows, type Row } from './Rows.tsx';
import { Big, Small } from './StartCard.tsx';
import { monthView, type Say, type StepView, type Told } from './view.ts';

type Item = { id: 'pay' | BillKind; amount: number; day?: number | 'last'; events: number; mine?: true; gone?: true; fresh?: true };
/** A second one is asked only when the first wasn't rent. More would be an interview. */
const MOST_ASKED = 2;

const itemsFrom = (look: FirstLook): Item[] => {
  const payday = look.noticed.find((n) => n.key === 'payday');
  return look.noticed.flatMap((n): Item[] =>
    n.key === 'pay' ? [{ id: 'pay', amount: n.value, day: payday?.key === 'payday' ? payday.value : undefined, events: n.events }]
      : n.key === 'bill' ? [{ id: n.subject as BillKind, amount: n.value.amount, day: n.value.day, events: n.events }] : []);
};
const order = (d?: number | 'last') => (d === 'last' ? 31 : d ?? 32);

/** What the messages say about the month. One tap agrees to all of it. A payee we can't place is asked about, never assumed. */
export function useFoundStep({ look, lang, still, goal, from, skip, next, say }: { look?: FirstLook; /** Whose messages these are. */ from: string; skip: string; lang: Lang; still: boolean; goal?: { name: string; amount: number }; next: (told: Told) => void; say: Say }): StepView {
  const start = useMemo(() => (look ? itemsFrom(look) : []), [look]);
  const [edited, setItems] = useState<Item[]>();
  const [answered, setAnswered] = useState(0);
  const [open, setOpen] = useState<string>();
  const t = startCopy[lang];
  const items = edited ?? start;
  const set = (id: string, to: Partial<Item>) => setItems((was) => (was ?? start).map((x) => (x.id === id ? { ...x, ...to } : x)));
  const who = items.some((x) => x.id === 'rent' && !x.gone) ? undefined : look?.isThisRent.slice(0, MOST_ASKED)[answered];

  const live = items.filter((x) => !x.gone);
  const pay = live.find((x) => x.id === 'pay');
  const bills = live.filter((x) => x.id !== 'pay');
  const v = monthView(t, pay?.amount ?? 0, bills, goal);

  const remove = (id: string) => {
    setOpen(undefined);
    set(id, { gone: true });
    say(t.removed, () => set(id, { gone: undefined }));
  };
  const place = (id: 'rent' | 'family') => {
    if (!who) return;
    const { amount, day } = who.ifYes.value;
    const had = items.find((x) => x.id === id && !x.gone);
    // Two payments home are one line, with no single day.
    const item: Item = had ? { ...had, amount: had.amount + amount, day: undefined, events: had.events + who.events } : { id, amount, day, events: who.events, fresh: true };
    setItems([...items.filter((x) => x.id !== id), item]);
    setAnswered((n) => n + 1);
  };
  const neither = () => {
    setAnswered((n) => n + 1);
    say(t.notBill, () => setAnswered((n) => n - 1));
  };

  const rows = [...items].sort((a, b) => order(a.day) - order(b.day)).map((x): Row => {
    const label = x.id === 'pay' ? t.row.pay : aboutCopy[lang].bills[x.id];
    return {
      id: x.id, label, value: rupees(x.amount), gone: x.gone, fresh: x.fresh, source: x.mine ? t.changed(x.day) : t.source(x.events, x.day),
      edit: (
        <>
          <AmountEdit value={x.amount} label={label} lang={lang} onChange={(amount) => set(x.id, { amount, mine: true })} />
          {x.day === undefined ? null : <DayEdit value={x.day} last={x.id === 'pay'} t={t} onChange={(day) => set(x.id, { day, mine: true })} />}
          <Tap onPress={() => remove(x.id)} style={{ minHeight: 46, borderRadius: 14, backgroundColor: c.page, alignItems: 'center', justifyContent: 'center' }}><T w="s">{t.remove}</T></Tap>
        </>
      ),
    };
  });

  const agree = () => {
    const told = (x: Item): Tell[] => {
      const day = typeof x.day === 'number' ? { day: x.day } : null;
      return x.id === 'pay' ? [...(x.day ? [{ key: 'payday', value: x.day } as const] : []), { key: 'pay', value: x.amount }] : [{ key: 'bill', subject: x.id, value: { amount: x.amount, ...day } }];
    };
    next({ chose: live.filter((x) => !x.mine).flatMap(told), said: live.filter((x) => x.mine).flatMap(told) });
  };
  const notYet = who && t.notYet(rupees(who.ifYes.value.amount), who.payee);
  const note = live.length ? notYet ?? v.note : undefined;
  const empty = !live.length && !who;
  return {
    card: {
      at: empty ? 'empty' : live.length ? 'month' : 'who', line: v.line, strip: v.strip, marks: v.marks,
      title: <Big>{live.length ? v.title : notYet ?? t.gone}</Big>,
      below: <View style={{ gap: 14 }}>{note ? <Small>{note}</Small> : null}<NightButton kind="light" label={live.length ? t.looksRight : t.ok} onPress={agree} /></View>,
    },
    page: (
      <View style={{ gap: 8 }}>
        {live.length ? <T color={c.sub} style={{ fontSize: 14, paddingHorizontal: 8, paddingBottom: 2 }}>{from}</T> : null}
        <Rows rows={rows} open={open} onOpen={setOpen} lang={lang} still={still} />
        {who ? (
          <Rise key={who.payee} still={still}>
            <Card style={{ borderRadius: 20, paddingHorizontal: 18, paddingVertical: 16 }}>
              <T w="s" style={{ fontSize: 16, lineHeight: 22 }}>{t.who(rupees(who.ifYes.value.amount), who.payee)}</T>
              <T color={c.sub} style={{ fontSize: 14, lineHeight: 20, marginTop: 2, marginBottom: 12 }}>{t.source(who.events, who.ifYes.value.day)}</T>
              <Chips quiet options={[['rent', t.whoRent], ['family', t.whoFamily], ['no', t.whoNeither]]} onPick={(x) => (x === 'no' ? neither() : place(x as 'rent' | 'family'))} />
            </Card>
          </Rise>
        ) : null}
      </View>
    ),
    foot: { label: skip, onPress: () => next({ chose: [], said: [] }) },
  };
}
