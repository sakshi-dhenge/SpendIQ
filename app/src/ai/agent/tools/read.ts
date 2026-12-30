import { agentCopy } from '../../../i18n/agent.ts';
import type { Made, Tool, ToolCtx } from '../context.ts';
import { goalsNow } from '../../../core/goal.ts';
import { rupees } from '../../../core/format.ts';
import { hasGoal } from '../../../core/money.ts';
import { monthlyCost, running } from '../../../core/repeats.ts';
import { repeatIs } from '../../../brain/nextMonth.ts';
import { isCard } from '../../../core/banks.ts';
import { cardOf } from '../../../core/cards.ts';
import { budgetsText, cardName, day, payee } from '../facts.ts';
import type { Fact } from '../meaning.ts';
import { sheetOf } from '../sheet.ts';
import type { TOPICS } from '../tools.ts';
import { status } from './status.ts';

/** How they stand at this moment, one matter at a time. Every figure comes from `sheet.ts`, so no two answers differ. */
export type ReadArgs = { topic: (typeof TOPICS)[number]; place?: string };
const LINES: Partial<Record<ReadArgs['topic'], RegExp>> = {
  bank: /^(?:bank|free|short)\b/, cards: /^cards?\b/, bills: /^(?:late|due|rent)\b/, pay: /^pay:/,
  regular: /^(?:subscriptions|loans and EMIs|rent|insurance|investing|phone, internet|to people|other regular)\b/, budgets: /^budgets:/, goals: /^goal\b/,
};
const FROM = { cut_back: 'ways', loans: 'loans', small_payments: 'small', best_card: 'which_card' } as const;

/** Each goal in a line: what is there, what is to go, what it takes a month and whether a usual month has that. */
export function goalLines(ctx: ToolCtx, facts: Fact[]): string[] {
  const { l, now } = ctx;
  if (!hasGoal(l.goal)) return ['They have no goal yet. They can set one with a name, an amount and a date.'];
  return goalsNow(l, now).map(({ goal, g }) => {
    const saved = `goal ${goal.name}: ${rupees(g.saved)} of ${rupees(goal.target)} is saved, ${Math.floor((g.saved / goal.target) * 100)}%`;
    if (g.left <= 0) return `${saved}. It is reached.`;
    const on = (d: Date) => `${day(d)} ${d.getFullYear()}`;
    if (goal.paused) return `${saved}, ${rupees(g.left)} to go. It is paused.`;
    if (g.checked !== 'now') return `${saved}, ${rupees(g.left)} to go by ${on(g.by)}. The bank can't be checked now, so give no day for it.`;
    const months = Math.max(1, Math.round(g.left / Math.max(1, g.monthly)));
    facts.push({ amount: g.monthly, is: 'monthly', of: 'goal' });
    return `${saved}, ${rupees(g.left)} to go by ${on(g.by)}. That takes ${rupees(g.monthly)} a month, ${months} more ${months === 1 ? 'month' : 'months'}.${g.leaves === undefined ? '' : ` A usual month leaves ${rupees(Math.max(0, g.leaves))}, so ${g.fits ? 'it is on time' : `that is ${rupees(g.monthly - Math.max(0, g.leaves))} a month too little${g.arrivesOn ? `, and with what a month leaves it is reached around ${on(g.arrivesOn)}` : ''}`}.`}`;
  });
}

/** "The Regalia" is the name on the card, and the bank's messages only say HDFC. */
function called({ l, now }: ToolCtx): string {
  const cards = [...new Set(l.spends.flatMap((s) => (s.account && isCard(s.account) ? [s.account] : [])))];
  const names = cards.flatMap((a) => { const k = cardOf(l, a, now); return k ? [`${cardName(a)} is the ${k.name}`] : []; });
  return names.length ? `The names of their cards: ${names.join('; ')}.` : cards.length === 1 ? 'It is the only card they have, so when they call it by another name, such as Regalia or Millennia, they mean this one.' : '';
}
/** A gym or an app that no list knows is a subscription to whoever pays it every month. */
export function alsoSubscribed(ctx: ToolCtx, facts: Fact[]): string {
  const all = running(ctx.l.spends, ctx.now, ctx.l.choices).map((u) => ({ u, is: repeatIs(u, ctx.l) }));
  const [sure, more] = [all.filter((x) => x.is === 'plan'), all.filter((x) => x.is === 'other')];
  if (!sure.length && !more.length) return '';
  const n = Math.round(monthlyCost([...sure, ...more].map((x) => x.u)));
  facts.push({ amount: n, is: 'monthly', of: 'plan' });
  return `RESULT: ${sure.length + more.length} ${more.length ? 'subscriptions and other things renew by themselves and can be stopped' : 'subscriptions renew by themselves'}, ${rupees(n)} a month in all: ${[...sure, ...more].map((x) => `${payee(x.u, ctx)} ${rupees(x.u.amount)}`).join('; ')}.`;
}

export const read: Tool = {
  working: (a: ReadArgs, lang) => { const say = agentCopy[lang].working; return a.topic === 'bills' || a.topic === 'regular' ? say.bills : ['bank', 'cards', 'pay', 'best_card'].includes(a.topic) ? say.bank : say.status; },
  async run(a: ReadArgs, ctx): Promise<Made> {
    const { topic } = a;
    if (topic in FROM) return status.run({ of: FROM[topic as keyof typeof FROM], ...(a.place && { place: a.place }) } as never, ctx);
    const sheet = sheetOf(ctx);
    const lines = topic === 'goals' ? goalLines(ctx, sheet.facts) : sheet.lines.filter((x) => LINES[topic]!.test(x));
    // The picture and the phone's own sentence are the ones the app has for it.
    const of = topic === 'bank' ? 'bank' : topic === 'cards' ? 'card' : topic === 'bills' || topic === 'regular' ? 'bills' : topic === 'budgets' ? 'left' : topic === 'goals' ? 'goal' : undefined;
    const own = of && await status.run({ of } as never, ctx);
    const more = topic === 'budgets' ? budgetsText(ctx) : topic === 'regular' ? alsoSubscribed(ctx, sheet.facts) : topic === 'cards' ? called(ctx) : '';
    return { text: (topic === 'regular' && more ? [more, ...lines.filter((x) => !/^(?:subscriptions|other regular)/.test(x))] : [...lines, more]).filter(Boolean).join('\n') || 'Nothing is known of it yet.', facts: [...sheet.facts, ...(own?.facts ?? [])], ...(own?.card && { card: own.card, say: own.say }) };
  },
};
