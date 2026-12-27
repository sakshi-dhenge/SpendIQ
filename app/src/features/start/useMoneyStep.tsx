import { useState } from 'react';
import { View } from 'react-native';
import type { Tell } from '../../core/about.ts';
import { readReply } from '../../core/aboutAnswer.ts';
import { rupees } from '../../core/format.ts';
import type { Lang } from '../../core/types.ts';
import { startCopy, type StartCopy } from '../../i18n/start.ts';
import { NightButton } from '../../ui/night.tsx';
import { AmountEdit, Chips, DayEdit, Rows, useStart, type Row } from './Rows.tsx';
import { Big, Small } from '../Coach.tsx';
import { Pair, useAnswer } from './useAnswer.tsx';
import { monthView, type StepView } from './view.ts';

const BILLS = ['rent', 'family', 'emi'] as const;
type Bill = (typeof BILLS)[number];
type Draft = { payday?: number | 'last'; pay?: number } & { [K in Bill]?: number };
const START: Record<Bill | 'pay', number> = { pay: 35_000, rent: 8000, family: 5000, emi: 3000 };

/** Bills we have no row for here, such as an SIP, are kept as they were said. */
function fromTold(told: Tell[]): { draft: Draft; others: Tell[] } {
  const draft: Draft = {};
  const others: Tell[] = [];
  for (const t of told) {
    if (t.key === 'payday') draft.payday = t.value;
    else if (t.key === 'pay') draft.pay = t.value;
    else if (t.key === 'bill') {
      if ((BILLS as readonly string[]).includes(t.subject)) draft[t.subject as Bill] = (draft[t.subject as Bill] ?? 0) + t.value.amount;
      if (t.value.day || !(BILLS as readonly string[]).includes(t.subject)) others.push(t);
    }
  }
  return { draft, others };
}

const Amount = ({ value, start, label, lang, onChange }: { value?: number; start: number; label: string; lang: Lang; onChange: (n: number) => void }) =>
  <AmountEdit value={useStart(value, start, onChange)} onChange={onChange} label={label} lang={lang} />;
function Payday({ value, onChange, t }: { value?: number | 'last'; onChange: (d: number | 'last') => void; t: StartCopy }) {
  const day = useStart(value, 1, onChange);
  return <><Chips quiet options={([1, 5, 7, 10, 'last'] as const).map((d): [number | 'last', string] => [d, t.day(d)])} value={day} onPick={onChange} /><DayEdit value={day} last onChange={onChange} t={t} /></>;
}

/** For when messages can't be read. It asks one thing, their pay. A bill they mention is kept, and the rest can come later. */
export function useMoneyStep({ lang, still, goal, next }: { lang: Lang; still: boolean; goal?: { name: string; amount: number }; next: (told: Tell[]) => void }): StepView {
  const [money, setMoney] = useState<Draft>({});
  const [others, setOthers] = useState<Tell[]>([]);
  const [missed, setMissed] = useState(false);
  const [open, setOpen] = useState<string>();
  const t = startCopy[lang];
  const ans = useAnswer('money', lang, ({ told }) => {
    const got = fromTold(told);
    setMissed(!told.length);
    if (told.length) { setMoney(got.draft); setOthers(got.others); }
  });
  const skip = { label: t.skip, onPress: () => { ans.rest(); next([]); } };

  const shown = ans.draft ? fromTold(readReply('money', ans.draft, new Date()).told).draft : money;
  const change = (d: Draft) => setMoney((m) => ({ ...m, ...d }));
  const said = !!(money.payday || money.pay || BILLS.some((id) => money[id]));
  const all: Row[] = [
    { id: 'payday', label: t.row.payday, value: shown.payday ? t.day(shown.payday) : undefined, edit: <Payday value={money.payday} t={t} onChange={(payday) => change({ payday })} /> },
    ...(['pay', ...BILLS] as const).map((id) => ({
      id, label: t.row[id], value: shown[id] ? rupees(shown[id]) : undefined,
      edit: <Amount value={money[id]} start={START[id]} label={t.row[id]} lang={lang} onChange={(n) => change({ [id]: n })} />,
    })),
  ];
  // Only what they said, so it never reads as a form. Rent is offered once there is a salary to take it from.
  const rows = all.filter((r) => r.value || r.id === open || (said && !ans.busy && r.id === 'rent'));
  const page = rows.length ? <Rows rows={rows} open={ans.busy ? undefined : open} onOpen={setOpen} lang={lang} still={still} /> : null;

  const answering = ans.card(t.next, t.money, t.moneyHint);
  if (answering) return { card: answering, page, foot: skip, back: ans.rest };
  const extra = others.filter((o): o is Extract<Tell, { key: 'bill' }> => o.key === 'bill' && !(BILLS as readonly string[]).includes(o.subject));
  const bills = [...BILLS.flatMap((id) => (money[id] ? [{ id, amount: money[id] }] : [])), ...extra.map((o) => ({ id: o.subject, amount: o.value.amount }))];
  if (!said && !bills.length)
    return { card: { at: missed ? 'missed' : 'ask', line: [t.next], title: <Big>{missed ? t.missedMoney : t.money}</Big>, below: <><Small>{missed ? t.missedMoneyNote : t.moneyNote}</Small>{ans.ways}</> }, page, foot: skip };

  const month = monthView(t, money.pay ?? 0, bills, goal);
  // A salary alone is enough to begin with.
  const v = money.pay && !bills.length && !money.payday ? { ...month, title: t.payIs(rupees(money.pay)), note: t.billsLater } : month;
  const save = () => next([
    ...(money.payday ? [{ key: 'payday', value: money.payday } as const] : []),
    ...(money.pay ? [{ key: 'pay', value: money.pay } as const] : []),
    ...BILLS.flatMap((subject): Tell[] => {
      const day = others.find((o) => o.key === 'bill' && o.subject === subject);
      return money[subject] ? [{ key: 'bill', subject, value: { amount: money[subject], ...(day?.key === 'bill' && { day: day.value.day }) } }] : [];
    }),
    ...extra,
  ]);
  return {
    card: { at: v.title === t.only ? 'only' : 'month', line: v.line, title: <Big>{v.title}</Big>, strip: v.strip, marks: v.marks, below: <View style={{ gap: 14 }}>{v.note ? <Small>{v.note}</Small> : null}<Pair>{ans.again}<NightButton flex={1} kind="light" label={t.right} onPress={save} /></Pair></View> },
    page, foot: skip,
  };
}
