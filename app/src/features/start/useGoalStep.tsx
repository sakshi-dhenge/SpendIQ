import { useState } from 'react';
import { View } from 'react-native';
import type { Tell, Values } from '../../core/about.ts';
import { readAnswer } from '../../core/aboutAnswer.ts';
import { rupees, shortDate } from '../../core/format.ts';
import { dayKey } from '../../core/money.ts';
import type { Lang } from '../../core/types.ts';
import { aboutCopy, goalDate } from '../../i18n/about.ts';
import { startCopy } from '../../i18n/start.ts';
import { T } from '../../ui/kit.tsx';
import { NightButton } from '../../ui/night.tsx';
import { c } from '../../ui/tokens.ts';
import { AmountEdit, Chips, DateEdit, monthEnd, Rows, TextEdit, useStart, type Row } from './Rows.tsx';
import { Big, Small } from './StartCard.tsx';
import { canTalk, Pair, useAnswer } from './useAnswer.tsx';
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
const FirstDate = ({ value, onChange, lang }: { value?: string; onChange: (d: string) => void; lang: Lang }) =>
  <DateEdit value={useStart(value, monthEnd(dayKey(new Date()), 3), onChange)} onChange={onChange} lang={lang} />;

const missingFrom = (d: Draft) => (!d.name ? undefined : !d.amount ? 'amount' : !d.by ? 'by' : undefined);

/** `known` is what they said earlier, for asking again outside the first run. There, passing on it means leaving the page. */
export function useGoalStep({ lang, still, known, next }: { lang: Lang; still: boolean; known?: Draft; next: (goal: Tell[]) => void }): StepView {
  const [goal, setGoal] = useState<Draft>(known ?? {});
  const [mood, setMood] = useState<'ask' | 'missed' | 'none' | 'got'>(known?.name ? 'got' : 'ask');
  /** Asked for by the coach, and not yet confirmed with Continue. */
  const [need, setNeed] = useState<'amount' | 'by' | undefined>(() => missingFrom(known ?? {}));
  const [open, setOpen] = useState<string | undefined>(need);
  const t = startCopy[lang];
  const line: [string] | undefined = known ? undefined : [t.first];
  const q = aboutCopy[lang].ask.goal;

  const settle = (d: Draft) => {
    setGoal(d);
    setMood(d.name ? 'got' : 'missed');
    const missing = missingFrom(d);
    setNeed(missing);
    setOpen(missing);
  };
  const ans = useAnswer('goal', lang, (h) => settle(fromTold(h.told)));
  const skip = { label: t.skip, onPress: () => { ans.rest(); next([]); } };

  const shown = ans.draft ? fromTold(readAnswer('goal', ans.draft, new Date()).told) : ans.busy ? {} : goal;
  const change = (d: Draft) => setGoal((g) => ({ ...g, ...d }));
  const rows: Row[] = [
    { id: 'name', label: t.row.name, value: shown.name, edit: <TextEdit value={goal.name} max={28} lang={lang} label={t.row.name} onChange={(name) => name && change({ name })} /> },
    { id: 'why', label: t.row.why, value: shown.why, edit: <TextEdit value={goal.why} max={80} lang={lang} label={t.row.why} onChange={(why) => change({ why })} /> },
    { id: 'amount', label: t.row.amount, value: shown.amount && rupees(shown.amount), edit: <FirstAmount value={goal.amount} lang={lang} onChange={(amount) => change({ amount })} /> },
    { id: 'by', label: t.row.by, value: shown.by && goalDate(shown.by, new Date(), lang), edit: <FirstDate value={goal.by} lang={lang} onChange={(by) => change({ by })} /> },
  ].filter((r) => r.value || need === r.id) as Row[];
  const page = rows.length ? (
    <View style={{ gap: 12 }}>
      <Rows rows={rows} open={ans.busy ? undefined : open} onOpen={setOpen} lang={lang} still={still} />
      {ans.busy ? null : <T color={c.sub} style={{ fontSize: 14, paddingHorizontal: 8 }}>{t.fix}</T>}
    </View>
  ) : null;

  const answering = ans.card(line?.[0], q.title, t.goalHint);
  if (answering) return { card: answering, page, foot: skip, back: ans.rest };
  if (mood === 'none') return { card: { at: 'none', line, title: <Big>{t.unsure}</Big>, below: <><Small>{t.unsureNote}</Small><NightButton kind="light" label={t.ok} onPress={() => next([])} /></> }, back: () => setMood('ask') };
  if (mood !== 'got') {
    return {
      card: { at: mood, line, title: <Big>{mood === 'missed' ? t.missedGoal : q.title}</Big>, below: <><Small>{mood === 'missed' ? t.missedGoalNote : canTalk ? t.friend : t.friendType}</Small>{ans.ways}</> },
      page: (
        <View style={{ gap: 10 }}>
          <T color={c.sub} style={{ fontSize: 14, paddingHorizontal: 8 }}>{t.pick}</T>
          <View style={{ paddingHorizontal: 4 }}><Chips options={[...t.ideas.map(([label, name]): [string, string] => [name, label]), ...(known ? [] : [[NONE, t.notSure] as [string, string]])]} onPick={(name) => (name === NONE ? setMood('none') : settle({ name }))} /></View>
        </View>
      ),
      foot: skip,
    };
  }
  const name = goal.name!;
  if (need) {
    const go = () => { const then = need === 'amount' && !goal.by ? 'by' as const : undefined; setNeed(then); setOpen(then); };
    return { card: { at: need, line: [name], title: <Big>{need === 'amount' ? t.howMuch : t.byWhen}</Big>, below: <><Small>{need === 'amount' ? t.howMuchNote : t.byWhenNote}</Small><NightButton kind="light" label={t.ok} onPress={go} /></> }, page, foot: skip, back: () => settle({}) };
  }
  const by = new Date(`${goal.by}T00:00:00`);
  const days = Math.max(1, Math.round((by.getTime() - new Date(`${dayKey(new Date())}T00:00:00`).getTime()) / DAY));
  const weeks = Math.max(1, Math.round(days / 7));
  return {
    card: {
      at: 'got', line: [name, weeks > 36 ? t.months(Math.round(days / 30.4)) : t.weeks(weeks)], title: <Big>{t.aDay(rupees(Math.ceil(goal.amount! / days)))}</Big>,
      strip: { m: 'days', days: Math.min(36, weeks), gone: 0, low: false, slim: false },
      labels: [shortDate(new Date(), lang), `${shortDate(by, lang)}${days > 300 ? ` ${by.getFullYear()}` : ''}`],
      below: <Pair>{ans.again}<NightButton flex={1} kind="light" label={t.right} onPress={() => next([{ key: 'goal', value: { name, amount: goal.amount, by: goal.by } }, ...(goal.why ? [{ key: 'goalWhy', value: goal.why } as const] : [])])} /></Pair>,
    },
    page, foot: skip,
  };
}
