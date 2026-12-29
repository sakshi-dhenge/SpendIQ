import { nextMonth } from '../../../brain/nextMonth.ts';
import type { AskAnswer } from '../../../core/ask.ts';
import { bookOf } from '../../../core/book.ts';
import { longDate, monthName, rupees } from '../../../core/format.ts';
import { isThing } from '../../../core/things.ts';
import { outcomeOf, whatIfOf, type Change } from '../../../core/whatIf.ts';
import { categoryWords } from '../../../i18n/words.ts';
import { checkedWords } from '../../../i18n/goal.ts';
import { whatIfCopy, whatIfSay, type About } from '../../../i18n/whatIf.ts';
import { failed, namesIn, type Made, type ToolCtx } from '../context.ts';
import { which } from '../which.ts';
import { whatIfFacts } from './meant.ts';

/** "What if I order half as much?" The phone works it out from their own payments, and the card lets them try it by hand. */

export type WhatIfArgs = { names?: string[]; budget?: string; keep?: 'half' | 'none'; fewer?: number; amount?: number };

const EN = 'en-IN';
const INSTEAD = /\b(?:metro|bus|auto|train|walk\w*|cycle|cook\w*|instead)\b|मेट्रो|बस से|ऑटो|रिक्षा|पैदल|खाना बना|स्वयंपाक|ऐवजी|के बजाय/i;
export const PART_OF_WEEK = /\bweek ?(?:days?|ends?)\b/i;
/** What the payments are called: orders and cabs by their own word, a single shop by its name, a budget by its own. */
function aboutOf(ids: string[], names: string[] | undefined, budget: string | undefined, ctx: ToolCtx, lang = namesIn(ctx)): About {
  const { byId } = bookOf(ctx.l.spends);
  const all = (kind: string) => ids.every((id) => byId.get(id)?.kind === kind) && (names?.length !== 1 || isThing(names[0]));
  if (all('food_app')) return { is: 'orders' };
  if (all('cab')) return { is: 'cabs' };
  if (names?.length) return { is: 'names', names };
  const c = ctx.l.categories.find((x) => x.id === budget)!;
  const w = categoryWords(lang, c);
  return { is: 'budget', name: w.name, on: w.on };
}

export function whatIfMade(a: WhatIfArgs, ctx: ToolCtx): Made {
  const { l, now, lang } = ctx;
  if (a.amount !== undefined && (!Number.isSafeInteger(Math.round(a.amount) * 12) || a.amount <= 0)) return failed('Ask for a positive monthly amount.');
  if (a.fewer !== undefined && (!Number.isSafeInteger(a.fewer) || a.fewer < 1)) return failed('Ask how many fewer.');
  const change: Change | undefined = a.keep ? { keep: a.keep } : a.fewer ? { fewer: a.fewer } : a.amount ? { extra: a.amount } : undefined;
  if (!change) return failed('Say what changes: keep "half" or "none", fewer with a count, or amount for rupees more a month.');
  const cuts = !('extra' in change);
  if (cuts && PART_OF_WEEK.test(ctx.heard)) return failed('This counts every day of the week, and they asked about weekdays or weekends only. Use look as total with days weekdays or weekends, and say that amount.');
  if (cuts && !a.names?.length && !a.budget) return failed('Say what it is about: names of shops or things, or a budget id.');
  const found = cuts ? which({ period: 'this_month', names: a.names, budget: a.budget }, ctx) : undefined;
  if (found && 'problem' in found) return failed(found.problem);
  const { names, budget } = found?.of ?? {};
  const w = whatIfOf({ ...(names && { names }), ...(budget && { budget }) }, change, l, now, nextMonth(l, now)?.over);
  if (!w) return failed('They paid nothing like that this month or in the last whole ones, so there is nothing to change. Say so.');
  const ids = w.payments.map((p) => p.id);
  const about = cuts ? (x = namesIn(ctx)) => aboutOf(ids, names, budget, ctx, x) : undefined;
  const o = outcomeOf(w, w.keeps);
  const day = (d: Date) => longDate(d, EN);
  const c = l.categories.find((x) => x.id === w.budget?.id);
  const next = monthName(new Date(`${w.next}-01T00:00:00`), EN);
  // With only the goal plan, these dates are conditional on what they recorded in the wallet.
  const unchecked = !!o.goal && !l.told?.length;
  const text = [
    `${rupees(w.keeps)} kept a month: ${about ? whatIfCopy[EN].lead(about(EN), 'fewer' in change ? change : (change as { keep: 'half' | 'none' }).keep) : 'put by on top of the plan'}.${about ? ` A usual month has ${rupees(w.usual)} of it${w.charge ? ', one charge that comes by itself' : w.of ? `, the average of the last ${w.of} whole month${w.of > 1 ? 's' : ''}` : ', going by this month alone'}, usually about ${rupees(Math.round(w.each))} each.` : ''}`,
    unchecked && 'These dates assume the recorded goal wallet is intact. The bank balance is unknown, so qualify the estimate.',
    o.short ? `A usual month takes ${rupees(o.short.was)} more than their pay, so what is kept goes there first${o.short.now ? `, and ${rupees(o.short.now)} would still be missing` : ' and closes it'}. Give no date for the goal.`
      : o.goal ? (o.goal.sooner < 1 ? `${o.goal.name} stays on ${day(o.goal.was)}: it moves by less than a day.` : `${o.goal.name}: as planned it is reached on ${day(o.goal.was)}. With ${rupees(w.keeps)} more a month it is reached on ${day(o.goal.on)}, ${o.goal.sooner} days sooner${o.goal.sooner >= 14 ? `, about ${Math.round(o.goal.sooner / 7)} weeks` : ''}.`)
        : `In a year that is ${rupees(o.year)}. Give no date for this change.`,
    `Their payments, the day and ${o.limit && c ? `a button that sets ${categoryWords(EN, c).name} to ${rupees(o.limit)} for ${next}` : 'what it does'} are drawn under your words, so say this in one or two sentences, don't describe the picture, and quote the numbers as they are.`,
    // What takes its place is in no payment of theirs.
    cuts && INSTEAD.test(ctx.heard) && 'What they would do instead costs something too, and that isn’t in this sum. Say so in a few words, and ask what it costs.',
    // The dates above are in English, and his should be written as theirs are.
    lang !== EN && `In their language: ${whatIfSay(w, about?.(lang), lang)}`,
  ].filter(Boolean).join('\n');
  const answer: AskAnswer = { headline: whatIfSay(w, about?.(lang), lang), after: about && !w.charge ? whatIfCopy[lang].basis(w.of, w.keeps === w.usual ? undefined : w.usual) : '', fraction: 0, tone: 'saved', text: '', whatIf: { is: w, label: about ? whatIfCopy[lang].label(about(lang)) : '', ...(about && { about: about(lang) }) } };
  return { text, card: { id: ctx.id, is: 'answer', a: answer }, say: [whatIfSay(w, about?.(lang), lang, true), unchecked && checkedWords({ checked: 'none' }, now, lang)].filter(Boolean).join(' '), value: w.keeps, facts: whatIfFacts(w) };
}
