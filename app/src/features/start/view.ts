import type { ReactNode } from 'react';
import type { Tell } from '../../core/about.ts';
import { rupees } from '../../core/format.ts';
import type { StartCopy } from '../../i18n/start.ts';
import type { Mark } from '../../moment/Strip.tsx';
import { barsPerPart, type StripMode } from '../../moment/strip.ts';
import { night } from '../../ui/tokens.ts';
import type { CoachView } from '../Coach.tsx';

/** One step of the first run: what the coach says, what is under it, and the quiet way past it. */
export type StepView = { card: CoachView & { at: string }; page?: ReactNode; /** Full buttons kept at the bottom, for a step whose choices are the point of it. */ actions?: ReactNode; foot?: { label: string; onPress: () => void }; /** One thought back, inside the step. */ back?: () => void };

/** What they agreed to as it was, and what they changed. */
export type Told = { chose: Tell[]; said: Tell[] };
/** One line at the bottom, with a way back. */
export type Say = (text: string, undo: () => void) => void;

export type Bills = { id: string; amount: number }[];

/** The month as one sentence and one bar: what goes out, what the goal takes, and the rest. */
export function monthView(t: StartCopy, pay: number, bills: Bills, goal: { name: string; amount: number } | undefined): { line: [string, string?]; title: string; note?: string; strip?: StripMode; marks?: Mark[] } {
  const out = bills.reduce((n, b) => n + b.amount, 0);
  const line: [string, string?] = [t.each, pay ? rupees(pay) : undefined];
  if (!pay || !out) return { line, title: out ? t.out(rupees(out)) : t.only };
  const rest = pay - out;
  if (rest < 0) return { line, title: t.short(rupees(-rest)) };
  const cut = goal && goal.amount < rest ? goal.amount : 0;
  const parts = [
    ...bills.map((b) => ({ v: b.amount, colour: night.quiet as string, text: t.part[b.id as keyof StartCopy['part']] ?? '' })),
    ...(cut ? [{ v: cut, colour: night.saved as string, text: goal!.name }] : []),
    ...(rest - cut > 0 ? [{ v: rest - cut, colour: night.ink as string, text: t.rest }] : []),
  ];
  const bars = barsPerPart(parts);
  return {
    line, title: t.left(rupees(rest)), note: cut ? t.forGoal(rupees(cut), rupees(rest - cut)) : goal ? t.tight(rupees(goal.amount)) : undefined,
    strip: { m: 'split', parts: parts.map(({ v, colour }) => ({ v, colour })) },
    marks: parts.map(({ text }, i) => ({ text, bar: bars.slice(0, i).reduce((n, b) => n + b, 0), end: i === parts.length - 1 })),
  };
}
