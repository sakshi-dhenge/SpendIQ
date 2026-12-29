import { nextMonth } from '../../brain/nextMonth.ts';
import { rupees, shortDate } from '../../core/format.ts';
import { goalState } from '../../core/goal.ts';
import { hasGoal } from '../../core/money.ts';
import { moneyNow } from '../../core/moneyNow.ts';
import { safeEmi } from './advice.ts';
import type { ToolCtx } from './context.ts';
import { changesOf, joined, listed, nextPay, partOf } from './facts.ts';
import { signsOf } from './insight.ts';
import type { Fact } from './meaning.ts';

/**
 * Their month in a few lines, for a question that wants advice and has no answer worked out for it. A model that looks around by itself
 * picks one budget and reasons from that, so it gets the figures advice is made of, each with what it already contains.
 */

/** They want to be told what is wise, and not a figure alone. */
const ADVICE = /\bshould (?:i|we)\b|\bam i (?:\w+ )?(?:ready|okay|ok|right|wrong|able|doing|too|being)\b|\b(?:smart|best|better|right|wis|sensibl)\w* (?:\w+ )?(?:thing|way|use|move|choice|decision|idea|time|option)\b|\bworth (?:it|paying|buying|taking|having)\b|\bis it (?:\w+ )?(?:okay|ok|fine|wise|smart|good|better|sensible|risky|bad|wrong)\b|\bwhat (?:do|should|can|could|would) (?:i|you|we)\b|\bhow (?:do|can|should|could) (?:i|we)\b|\bgoing wrong\b|\bhelp me\b|\badvice\b|\badvise\b|\bsuggest\w*|\brecommend\w*|\bcan i afford\b|\bready (?:to|for)\b|\bkya (?:mujhe|main|hum|mai)\b|\bkya kar\w*|\bchahiye\b|\bsahi (?:hai|rahega|hoga)\b|\bbatao\b|\bkaise\b|\bkay kar\w*|क्या कर|चाहिए|सलाह|कैसे|काय कर|कसं|कसे|पाहिजे|योग्य/i;
export const wantsAdvice = (heard: string) => ADVICE.test(heard);

export function briefText(ctx: ToolCtx): { text: string; facts: Fact[] } | undefined {
  const { l, now } = ctx;
  const EN = 'en-IN';
  const { accounts: a, free } = moneyNow({ ...l, told: l.told ?? [] }, now, l.choices);
  const n = nextMonth(l, now);
  const g = hasGoal(l.goal) && !l.goal.paused ? goalState(l, now) : undefined;
  const bill = a.cards.flatMap((k) => (k.bill ? [k.bill] : []))[0];
  const [top] = changesOf(ctx).filter((x) => x.keeps).sort((x, y) => y.keeps - x.keeps);
  const reserve = signsOf(ctx).find((x) => /without pay/.test(x.text));
  const [pay, emi] = [nextPay(ctx), safeEmi(ctx)];
  if (!n && a.inBank === undefined) return undefined;
  const lines = [
    n?.pay && n.over !== undefined && `Pay is ${rupees(n.pay)} a month${pay ? `, next on ${shortDate(pay.on, EN)}` : ''}. A usual month takes ${rupees(n.usual + n.apart)} in all and ${n.over < 0 ? `is ${rupees(-n.over)} short` : `leaves ${rupees(n.over)}`}.`,
    n && n.parts.length > 0 && `Everyday spending in a usual month: ${listed(n.parts.slice(0, 4).map((p) => `${partOf(p.id, ctx)} ${rupees(p.usual)}`))}.`,
    a.inBank !== undefined && free && `${a.inBank < 0 ? `The bank is overdrawn by ${rupees(-a.inBank)}` : `The bank has ${rupees(a.inBank)} now`}. ${free.free >= 0 ? `Really free of that: ${rupees(free.free)}. The bills, the budgets and the goals are already taken off, so take nothing off it again.` : `It is ${rupees(-free.free)} short for what is due.`}`,
    bill && `A card bill of ${rupees(bill.left)} is due on ${shortDate(new Date(`${bill.due}T00:00:00`), EN)}${a.inBank !== undefined && a.inBank >= bill.left ? ', and the bank covers it' : ''}.`,
    g && g.checked === 'now' && g.left > 0 && `${l.goal.name}: ${rupees(g.left)} to go, ${rupees(g.monthly)} a month, ${g.fits ? 'on time' : 'late at this pace'}.`,
    reserve && `Reserve: ${reserve.text}.`,
    emi && emi.most > 0 && `A new EMI is safe up to about ${rupees(emi.most)} a month.`,
    top && `The habit that costs the most: ${top.text}.`,
  ].filter((x) => !!x);
  return {
    text: joined([
      'For advice, this is how their month stands. Answer what they asked first, as a verdict or one thing to do, then one or two reasons out of these that really bear on it. Never list them, and say what isn\'t known instead of guessing:',
      ...lines.map((x) => `- ${x}`),
    ]),
    facts: [
      ...(n ? [{ amount: Math.round(n.usual + n.apart), is: 'usual' } as Fact, ...n.parts.slice(0, 4).map((p): Fact => ({ amount: Math.round(p.usual), is: 'usual', of: p.id }))] : []),
      ...(n?.over !== undefined ? [{ amount: Math.abs(n.over), is: n.over < 0 ? 'short' : 'stays' } as Fact] : []),
      ...(emi?.most ? (['suggested', 'bill'] as const).map((is): Fact => ({ amount: emi.most, is, of: 'loan:safe' })) : []),
    ],
  };
}
