import type { AskAnswer } from '../../core/ask.ts';
import { tillMonthEnd } from '../../core/format.ts';
import { daysCloser, goalState } from '../../core/goal.ts';
import { categoryState, hasGoal, missingStart } from '../../core/money.ts';
import type { Lang } from '../../core/types.ts';
import { askedCopy } from '../../i18n/asked.ts';
import { coachCopy } from '../../i18n/coach.ts';
import { categoryWords } from '../../i18n/words.ts';
import { guessCategory, saidPrices } from '../../services/parse.ts';
import type { World } from './context.ts';
import type { Read } from './phone.ts';
import { reads } from './plainFacts.ts';

/** "I want to keep 1,000 more this month, where from?" The budgets with the most left can spare it, and what stays there is said too. */

const KEEP = /\b(?:save|cut|spare|keep|put (?:by|away|aside))\b|\bbacha\w*|\bvacha?v\w*|बचा|वाचव/i;
const NOW = /\b(?:this|is|iss|ya) (?:month|mahin\w*)\b|(?:इस|या) मह|\bmonth ?end\b|(?:31|30|28) dec\w*/i;
const WHERE = /\bwhere\b|\bcan i\b|\bhow\b|\bwhat (?:should|can|do)\b|\bkaha\w*|\bkaise\b|\bkya\b|\bkas[ae]\b|\bkuthun?\b|\bkay\b|कहाँ|कहां|कैसे|क्या|कुठ|कसे|कसं|काय/i;
/** Every month, a goal or a rate is another sum. */
const LONGER = /\b(?:every|each|per|a) month\b|\bmonthly\b|\bhar mahin\w*|\bdar mahin\w*|हर मह|दर मह|\byears?\b|\bsaal\b|साल|वर्ष|\bsip\b|\bfd\b|\bwhat if\b|\bif i\b|\bagar\b|अगर/i;

export function keepIn(heard: string): number | undefined {
  const [amount, more] = saidPrices(heard);
  return amount >= 50 && !more && KEEP.test(heard) && NOW.test(heard) && WHERE.test(heard) && !LONGER.test(heard) ? amount : undefined;
}

function keepAnswer(amount: number, only: string | undefined, l: World, now: Date, lang: Lang): AskAnswer {
  const copy = askedCopy[lang].keep;
  const till = tillMonthEnd(now, lang);
  const rows = l.categories.map((c) => ({ c, w: categoryWords(lang, c), left: categoryState(c, l.spends, now).left })).filter((x) => x.left > 0).sort((a, b) => b.left - a.left);
  const plain = { after: '', fraction: 0, tone: 'plain', text: '' } as const;
  const days = hasGoal(l.goal) ? Math.round(daysCloser(amount, goalState(l, now))) : 0;
  const sooner = days > 0 ? ` ${coachCopy[lang].answers.talk.sooner(l.goal.name, days)}` : '';
  const from = only ? rows.find((x) => x.c.id === only) : rows[0];
  if (from && from.left >= amount) return { ...plain, tone: 'saved', headline: copy.from(amount, from.w), text: `${copy.fromText(from.left, till, from.left - amount, from.w)}${sooner}` };
  const all = rows.reduce((n, x) => n + x.left, 0);
  if (only) {
    const c = l.categories.find((x) => x.id === only)!;
    const left = Math.max(0, categoryState(c, l.spends, now).left);
    const rest = rows.find((x) => x.c.id !== only && x.left >= amount - left);
    return { ...plain, headline: copy.not(categoryWords(lang, c)), text: [copy.notText(left, amount - left, categoryWords(lang, c)), rest && copy.rest(rest.w, rest.left)].filter(Boolean).join(' ') };
  }
  if (all < amount) return { ...plain, tone: 'low', headline: copy.most(Math.max(0, all)), text: copy.mostText(amount - Math.max(0, all)) };
  let need = amount;
  const lines = rows.flatMap((x) => { const n = Math.min(need, x.left); need -= n; return n > 0 ? [copy.line(x.w.name, n, x.left)] : []; });
  return { ...plain, tone: 'saved', headline: copy.few(amount), text: sooner.trim(), lines };
}

/** `before` is what they asked just before: "Only from food, is that enough?" goes on from the amount in it. */
export function keepRead(heard: string, before: string, l: World, now: Date, lang: Lang): Read | undefined {
  if (missingStart(l, now)) return undefined;
  const budget = guessCategory(heard, l.categories);
  const mine = keepIn(heard);
  const again = !mine && budget && !saidPrices(heard).length && ENOUGH.test(heard) ? keepIn(before) : undefined;
  const amount = mine ?? again;
  return amount ? reads('left', (x) => keepAnswer(amount, budget, l, now, x), lang) : undefined;
}
const ENOUGH = /\benough\b|\bonly\b|\bjust\b|\bsirf\b|\bho ja\w*|\bfrom\b|\bband\b|सिर्फ|हो जा|बंद|फक्त|पुर|होईल/i;
