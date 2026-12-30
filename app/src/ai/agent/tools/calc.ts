import { rupees } from '../../../core/format.ts';
import { formula, type Functions } from '../../../core/formula.ts';
import { agentCopy } from '../../../i18n/agent.ts';
import { failed, type Made, type Tool, type ToolCtx } from '../context.ts';
import type { Fact } from '../meaning.ts';
import { WORKED } from '../worked.ts';
import { depositAfter, emiFor, monthsFor, owedOn, savedAfter } from '../sums.ts';
import { counts, isSaid } from './workOut.ts';

/**
 * His calculator. He writes the steps of a sum as formulas, and the phone works them out to the rupee. Every number in them has to be
 * one that a result has or that they said, so a sum can be long and never begins with a guess.
 */
export type CalcArgs = { steps: { what: string; sum: string; unit?: 'rupees' | 'number' | 'percent' }[] };
/** A time that can be: a loan is paid back over one month at least, and money that waits no month has grown by nothing. */
const whole = (n: number, least = 0) => (Math.round(n) < least ? NaN : Math.round(n));
/** The second one given is a yearly rate, wherever there is one. */
const RATED = new Set(['emi', 'sip', 'grow', 'loan_left']);
const DOES: Functions = {
  min: { takes: [1, 9], run: Math.min }, max: { takes: [1, 9], run: Math.max }, round: { takes: [1, 1], run: Math.round }, ceil: { takes: [1, 1], run: Math.ceil }, floor: { takes: [1, 1], run: Math.floor }, abs: { takes: [1, 1], run: Math.abs },
  emi: { takes: [3, 3], run: (amount, rate, months) => emiFor(amount, rate, whole(months, 1)) },
  sip: { takes: [3, 3], run: (monthly, rate, months) => savedAfter(monthly, whole(months), rate) },
  grow: { takes: [3, 3], run: (amount, rate, months) => depositAfter(amount, rate, whole(months)) },
  loan_left: { takes: [3, 3], run: (emi, rate, months) => owedOn(emi, rate, whole(months)) },
  months_for: { takes: [2, 2], run: (needed, monthly) => monthsFor(needed, monthly, 0) },
};
/** "5% on top" is written as 1.05, and "10% off" as 0.9. */
const asPercent = (n: number, given: ReadonlySet<number>) => n > 0 && n < 2 && [n * 100, n * 100 - 100, 100 - n * 100].some((x) => x > 0 && [...given].some((g) => Math.abs(g - x) < 1e-6));
const MAY_BE: Fact['is'][] = ['stays', 'short', 'need', 'to_go', 'monthly', 'keeps', 'bill', 'spent', 'diff', 'free', 'saved', 'left', 'over', 'usual', 'interest'];

export function calcText({ steps }: CalcArgs, ctx: ToolCtx): Made {
  const names = new Map(ctx.talk.values);
  const facts: Fact[] = [];
  const lines: string[] = [];
  let value = 0;
  for (const [i, step] of steps.entries()) {
    const sum = step.sum.replace(/[{}]/g, '').replace(/^\s*[\w ]+=(?!=)/, '');
    const read = formula(sum, names, DOES);
    if (!read) return failed(`Step ${i + 1}, "${step.sum}", can't be worked out. Write numbers, + - * / ( ), s1 for the first step, and ${Object.keys(DOES).join(', ')}. Write a number without commas, and part two of them with a comma and a space. Never divide by zero.`);
    const made = read.written.find((n) => !counts(n, ctx.known) && !isSaid(n, ctx.known) && !asPercent(n, ctx.given));
    if (made !== undefined) return failed(`${made} in step ${i + 1} is in no result, and they never said it. Look it up first, or ask them.`);
    const rate = read.calls.find((c) => RATED.has(c.name) && !ctx.given.has(c.given[1]))?.given[1];
    // A rate he made up would be a promise nobody can keep.
    if (rate !== undefined) return failed(`They never said ${rate}% and no page did. Look the rate up with web, or ask them. Never guess one.`);
    if (!Number.isSafeInteger(Math.round(read.value))) return failed(`Step ${i + 1} comes to more than can be true. Check it.`);
    value = read.value;
    names.set(`s${i + 1}`, value);
    const unit = step.unit ?? (/\bmonths?\b|\byears?\b|\btimes\b|\bhow many\b|\bcount\b|\bpeople\b/i.test(step.what) && Math.abs(value) < 1000 ? 'number' : 'rupees');
    const shown = unit === 'rupees' ? `${value < 0 ? 'minus ' : ''}${rupees(Math.abs(value))}` : `${Math.round(value * 10) / 10}${unit === 'percent' ? '%' : ''}`;
    if (unit === 'rupees') for (const is of MAY_BE) facts.push({ amount: Math.round(Math.abs(value)), is, of: WORKED });
    lines.push(`s${i + 1}, ${step.what}: ${sum.trim()} = ${shown}${unit === 'rupees' && value < 0 ? ', which is missing' : ''}`);
  }
  return { text: lines.join('\n'), value: Math.round(value * 100) / 100, facts };
}
export const calc: Tool = { working: (_, lang) => agentCopy[lang].working.work, run: async (a: CalcArgs, ctx) => calcText(a, ctx) };
