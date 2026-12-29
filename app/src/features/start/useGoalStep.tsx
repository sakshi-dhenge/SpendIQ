import { useState } from 'react';
import { View } from 'react-native';
import type { Tell, Values } from '../../core/about.ts';
import { readAnswer } from '../../core/aboutAnswer.ts';
import { rupees, shortDate } from '../../core/format.ts';
import { dayKey, monthlyPlan } from '../../core/money.ts';
import type { Lang } from '../../core/types.ts';
import { aboutCopy, goalDate } from '../../i18n/about.ts';
import { startCopy } from '../../i18n/start.ts';
import { Pair, T, Whisper } from '../../ui/kit.tsx';
import { NightButton } from '../../ui/night.tsx';
import { PAD } from '../../ui/tokens.ts';
import { AmountEdit, Chips, DateEdit, monthEnd, Rows, TextEdit, useStart, type Row } from './Rows.tsx';
import { Big, Small } from '../Coach.tsx';
import { canTalk, useAnswer } from './useAnswer.tsx';
import type { StepView } from './view.ts';

type Draft = Partial<Values['goal']> & { why?: string };
const DAY = 86_400_000;
const NONE = 'none';

const fromTold = (told: Tell[]): Draft => {
  const d: Draft = {};
  for (const t of told) {
    if (t.key === 'goal') Object.assign(d, t.value);
    if (t.key === 'goalWhy') d.why = t.value;
  }
  return d;
};

const FirstAmount = ({ value, onChange, lang }: { value?: number; onChange: (n: number) => void; lang: Lang }) =>
  <AmountEdit value={useStart(value, 20_000, onChange)} onChange={onChange} label={startCopy[lang].row.amount} lang={lang} />;
const FirstDate = ({ value, onChange, lang, now }: { value?: string; onChange: (d: string) => void; lang: Lang; now: Date }) =>
  <DateEdit now={now} value={useStart(value, monthEnd(dayKey(now), 3, now), onChange)} onChange={onChange} lang={lang} />;

const missingFrom = (d: Draft) => (!d.name ? undefined : !d.amount ? 'amount' : !d.by ? 'by' : undefined);

/** `known` is what they said earlier, for asking again outside the first run. There, passing on it means leaving the page. `today` is the sample month's own clock. */
export function useGoalStep({ lang, still, known, today = () => new Date(), next }: { lang: Lang; still: boolean; known?: Draft; today?: () => Date; next: (goal: Tell[]) => void }): StepView {
  const [goal, setGoal] = useState<Draft>(known ?? {});
  const [mood, setMood] = useState<'ask' | 'missed' | 'none' | 'got'>(known?.name ? 'got' : 'ask');
  /** Asked for by the coach, and not yet confirmed with Continue. */
  const [need, setNeed] = useState<'amount' | 'by' | undefined>(() => missingFrom(known ?? {}));
  const [open, setOpen] = useState<string | undefined>(need);
  const t = startCopy[lang];
  const q = aboutCopy[lang].ask.goal;

  const settle = (d: Draft) => {
    setGoal(d);
    setMood(d.name ? 'got' : 'missed');
    const missing = missingFrom(d);
    setNeed(missing);
    setOpen(missing);
  };
  const ask = (missing: 'amount' | 'by') => { setNeed(missing); setOpen(missing); };
  const over = () => { setGoal({}); setMood('ask'); setNeed(undefined); setOpen(undefined); };
  const ans = useAnswer('goal', lang, (h) => settle(fromTold(h.told)), today);
  const skip = { label: t.skip, onPress: () => { ans.rest(); next([]); } };

  const shown = ans.draft ? fromTold(readAnswer('goal', ans.draft, today()).told) : ans.busy ? {} : goal;
  const change = (d: Draft) => setGoal((g) => ({ ...g, ...d }));
  const rows: Row[] = [
    { id: 'name', label: t.row.name, value: shown.name, edit: <TextEdit value={goal.name} max={28} lang={lang} label={t.row.name} onChange={(name) => name && change({ name })} /> },
    { id: 'why', label: t.row.why, value: shown.why, edit: <TextEdit value={goal.why} max={80} lang={lang} label={t.row.why} onChange={(why) => change({ why })} /> },
    { id: 'amount', label: t.row.amount, value: shown.amount && rupees(shown.amount), edit: <FirstAmount value={goal.amount} lang={lang} onChange={(amount) => change({ amount })} /> },
    { id: 'by', label: t.row.by, value: shown.by && goalDate(shown.by, today(), lang), edit: <FirstDate value={goal.by} now={today()} lang={lang} onChange={(by) => change({ by })} /> },
  ].filter((r) => r.value || need === r.id) as Row[];
  const page = rows.length ? (
    <View style={{ gap: 12 }}>
      <Rows rows={rows} open={ans.busy ? undefined : open} onOpen={setOpen} lang={lang} still={still} />
      {ans.busy ? null : <Whisper>{t.fix}</Whisper>}
    </View>
  ) : null;

  const answering = ans.card(undefined, q.title, t.goalHint);
  if (answering) return { ...answering, page, foot: skip, back: ans.rest };
  if (mood === 'none') return { card: { at: 'none', title: <Big>{t.unsure}</Big>, below: <Small>{t.unsureNote}</Small> }, actions: <NightButton kind="light" label={t.ok} onPress={() => next([])} />, back: () => setMood('ask') };
  if (mood !== 'got') {
    return {
      card: { at: mood, title: <Big>{mood === 'missed' ? t.missedGoal : q.title}</Big>, below: <Small>{mood === 'missed' ? t.missedGoalNote : canTalk() ? t.friend : t.friendType}</Small> },
      actions: ans.ways,
      page: (
        <View style={{ gap: 8 }}>
          <Whisper>{t.pick}</Whisper>
          <View style={{ paddingHorizontal: PAD }}><Chips options={[...t.ideas.map(([label, name]): [string, string] => [name, label]), ...(known ? [] : [[NONE, t.notSure] as [string, string]])]} onPick={(name) => (name === NONE ? setMood('none') : settle({ name }))} /></View>
        </View>
      ),
      foot: skip,
    };
  }
  const name = goal.name!;
  if (need) {
    const go = () => { const then = need === 'amount' && !goal.by ? 'by' as const : undefined; setNeed(then); setOpen(then); };
    return { card: { at: need, line: [name], title: <Big>{need === 'amount' ? t.howMuch : t.byWhen}</Big>, below: <Small>{need === 'amount' ? t.howMuchNote : t.byWhenNote}</Small> }, actions: <NightButton kind="light" label={t.ok} onPress={go} />, page, foot: skip, back: need === 'by' && goal.amount ? () => ask('amount') : over };
  }
  const by = new Date(`${goal.by}T00:00:00`);
  const days = Math.max(1, Math.round((by.getTime() - new Date(`${dayKey(today())}T00:00:00`).getTime()) / DAY));
  return {
    card: {
      at: 'got', line: [name, rupees(goal.amount!)], title: <Big>{t.aMonth(rupees(monthlyPlan({ target: goal.amount!, planDays: days })))}</Big>,
      strip: { m: 'time' },
      labels: [shortDate(today(), lang), `${shortDate(by, lang)}${days > 300 ? ` ${by.getFullYear()}` : ''}`],
    },
    actions: <Pair>{ans.again}<NightButton kind="light" label={t.right} onPress={() => next([{ key: 'goal', value: { name, amount: goal.amount, by: goal.by } }, ...(goal.why ? [{ key: 'goalWhy', value: goal.why } as const] : [])])} /></Pair>,
    page, foot: skip, ...(known && { back: () => ask('by') }),
  };
}
