import { waysAnswer } from '../../../brain/ways.ts';
import { current } from '../../../core/about.ts';
import { answer, budgetFor, leavingNext, monthAnswer, type AskAnswer, type AskRoute } from '../../../core/ask.ts';
import { dueDay, longDate, rupees } from '../../../core/format.ts';
import { categoryState, dayKey, missingStart } from '../../../core/money.ts';
import { comesFirst, moneyNow } from '../../../core/moneyNow.ts';
import { stopOf } from '../../../core/langs.ts';
import type { Lang } from '../../../core/types.ts';
import { factLine } from '../../../i18n/about.ts';
import { agentCopy } from '../../../i18n/agent.ts';
import { scopeCopy } from '../../../i18n/scope.ts';
import { planCopy } from '../../../i18n/plan.ts';
import { useAbout } from '../../../state/about.ts';
import { knowsFor } from '../../knows.ts';
import { categoryWords } from '../../../i18n/words.ts';
import { failed, namesIn, type Made, type Tool, type ToolCtx } from '../context.ts';
import { guessCategory, saidPrices } from '../../../services/parse.ts';
import type { Fact } from '../meaning.ts';
import { focusGoal, goalProgress, goalsAsked } from '../namedGoals.ts';
import { billsText, budgetsText, goalText, loansOf, loansText, moneyText, monthPlan, nextMonthText, orderText, SMALL, smallText, stepFacts, usualFor, waysText, whichCard } from '../facts.ts';
import { placeSaid } from '../which.ts';
import { backFacts, planFacts, smallFacts } from './meant.ts';

/** What is left, what is coming and what is known, in the words the rest of the app uses for it. */

export type StatusArgs = { of: 'left' | 'budget' | 'goal' | 'bills' | 'bank' | 'card' | 'free' | 'saved' | 'ways' | 'next_month' | 'which_card' | 'knows' | 'did' | 'small' | 'loans'; budget?: string; place?: string };
type Answered = Exclude<AskRoute, { kind: 'shop' }>;

/** An answer in words, for the model or, with its figure in bold, for them. */
export const inWords = (a: AskAnswer, lang: Lang) => [a.after ? `**${a.headline}** ${a.after}` : a.headline, a.text, ...(a.lines?.length ? [''] : [])].filter(Boolean).map((x) => ended(x, lang)).join(' ') + (a.lines ?? []).map((x) => `\n- ${x}`).join('');
export const aloud = (a: AskAnswer) => [a.after ? `${a.headline} ${a.after}` : a.headline, a.text, ...(a.lines ?? [])].filter(Boolean).map((x) => ended(x)).join(' ');
const ended = (s: string, lang?: Lang) => (/[.?!।:]$/.test(s.trim()) ? s : `${s}${lang ? stopOf(lang) : '.'}`);
const MOST = 6;
const CAN_I = /\b(?:can|may|should) (?:i|we)\b|\b(?:mangwa|kha|le|kar) (?:sakt[aei]|lu|loon|lun)\b|सकत[ाेी]|(?:मँगवा|मंगवा|खा|ले) (?:लूँ|लूं)|शकत[ोेा]|मागवू का|घेऊ का/i;
/** Pay that goes up does so every month. */
const MONTHLY = /\b(?:salary|pay|income|raise|hike|pagar|tankhwah)\b|सैलरी|तनख़?्वाह|पगार|\b(?:a|per|every|each) month\b|\bmonthly\b|\b(?:har|dar) mahin\w*|हर महीने|महीने के|दर महिन|महिन्याला/i;

/** Shows an answer of `core/ask.ts`. */
export const answerCard = (a: AskAnswer, inEnglish: string, ctx: Pick<ToolCtx, 'id' | 'lang'>): Made => ({ text: inEnglish, card: { id: ctx.id, is: 'answer', a }, say: inWords(a, ctx.lang) });
/** A budget's room is a yes only while the bank is known and nothing is short. */
export const canPay = (l: ToolCtx['l'], now: Date) => (moneyNow({ ...l, told: l.told ?? [] }, now, l.choices).free?.free ?? -1) >= 0;
export function routeCard(route: Answered, ctx: ToolCtx): Made {
  const { l, now, lang } = ctx;
  if (route.kind === 'talk' && route.about === 'okay' && comesFirst(0, l, now)) route = { kind: 'money', of: 'free' };
  if (route.kind === 'money') return answerCard(answer(route, l, now, lang), moneyText(route.of, ctx), ctx);
  if (route.kind === 'talk' && route.about === 'save') return answerCard(waysAnswer(l, now, lang, guessCategory(ctx.heard, l.categories)) ?? answer(route, l, now, lang), waysText(ctx), ctx);
  if (route.kind === 'goal') {
    const goals = goalsAsked(ctx.heard, l);
    // A goal asked for by its name is told as fully as any other: its day, its pace and whether it is on time.
    if (goals) return answerCard(goalProgress(goals, l, now, lang), goals.length === 1 ? goalText({ ...ctx, l: focusGoal(l, goals[0]) }) : aloud(goalProgress(goals, l, now, 'en-IN')), ctx);
    // "20,000 for Goa" is drawn with the 20,000 in it. An amount a month is another question.
    const put = MONTHLY.test(ctx.heard) ? undefined : saidPrices(ctx.heard).find((n) => n >= 100);
    return answerCard(answer({ ...route, ...(put && { put }) }, l, now, lang), goalText(ctx), ctx);
  }
  if ((route.kind === 'left' || route.kind === 'today') && !missingStart(l, now)) return answerCard(answer(route, l, now, lang), budgetsText(ctx), ctx);
  const of = (x: Lang) => answer(route, l, now, x);
  // "Can I order dinner?" wants a yes or a no before the amount.
  if (route.kind === 'category_left' && CAN_I.test(ctx.heard) && !missingStart(l, now)) {
    const made = answerCard(of(lang), aloud(of('en-IN')), ctx);
    const left = categoryState(budgetFor(route.categoryId, l.categories), l.spends, now).left;
    if (left <= 0) return { ...made, say: `${agentCopy[lang].notFrom} ${made.say}` };
    if (canPay(l, now)) return { ...made, say: agentCopy[lang].yesTo(left) };
    // The budget has room, and the bank doesn't or can't be seen. Both are said, and no yes.
    const bank = routeCard({ kind: 'money', of: 'free' }, ctx);
    return { ...made, say: `${made.say}\n\n${bank.say}`, text: `${made.text} That is only the budget's room, and no yes yet. ${bank.text}`, facts: [...(made.facts ?? []), ...(bank.facts ?? [])] };
  }
  return answerCard(of(lang), aloud(of('en-IN')), ctx);
}

/** The regular payments still to come, with the next one leading the card. */
function bills(ctx: ToolCtx): Made {
  const { l, now, lang } = ctx;
  const a = answer({ kind: 'next_debit' }, l, now, lang);
  const { text, value } = billsText(ctx);
  const line = planCopy[lang].noRepeat.line;
  // As on Accounts, a later card bill stays visible even when other payments fill the list.
  const lines = leavingNext(l, now, lang).filter((u, i) => i > 0 && (i < MOST || u.bill)).map((u) => line(u.merchant, u.amount, dueDay(u.inDays, u.on, lang)));
  // The first line on the card is the next one, and in the text it is the sum, so {c1} follows the text.
  return { ...answerCard({ ...a, text: lines.length ? '' : a.text, lines }, text, ctx), value: value || undefined };
}

function knows(ctx: ToolCtx): Made {
  const { l, now, lang } = ctx;
  const facts = current(useAbout.getState().book, now);
  const a = answer({ kind: 'about' }, l, now, lang);
  const known = knowsFor(facts, l, ctx.heard, now, ctx.talk.names);
  const lines = facts.slice(0, MOST).map((f) => factLine(f, lang, l.categories));
  return { text: `What they told you is listed on their screen.${known.length ? ` You know: ${known.join('; ')}.` : ' There is little so far.'}`, say: inWords(a, lang), card: { id: ctx.id, is: 'answer', a: { ...a, lines } } };
}

export const status: Tool = {
  working: (a: StatusArgs, lang) => { const say = agentCopy[lang].working; return ['bank', 'card', 'free', 'next_month', 'which_card'].includes(a.of) ? say.bank : a.of === 'bills' ? say.bills : a.of === 'knows' || a.of === 'did' ? say.knows : say.status; },
  async run(a: StatusArgs, ctx) {
    const { l, now, lang } = ctx;
    const meaning = <T extends Made>(made: T, facts: () => Fact[]): T => ({ ...made, facts: facts() });
    const owed = () => orderText(ctx)?.facts ?? [];
    if (a.of === 'bank' || a.of === 'card' || a.of === 'free') return meaning(routeCard({ kind: 'money', of: a.of }, ctx), owed);
    if (a.of === 'bills') return bills(ctx);
    if (a.of === 'knows') return knows(ctx);
    if (a.of === 'ways') return routeCard({ kind: 'talk', about: 'save', ...(a.budget && { budget: a.budget }) }, ctx);
    if (a.of === 'which_card') { const made = whichCard(ctx, a.place); return meaning(made, () => backFacts(made.text)); }
    if (a.of === 'loans') {
      const { loans, emi, card, due, free } = loansOf(ctx);
      const text = loansText(ctx);
      return { text, say: scopeCopy[lang].loans({ emi, card, ...(loans[0] && !(due && due < dayKey(loans[0].on)) && { first: longDate(loans[0].on, lang) }), ...(due && { due: longDate(new Date(`${due}T00:00:00`), lang) }), ...(free !== undefined && { free }) }), value: emi || undefined, facts: [...owed(), ...(emi ? loans.flatMap((u) => (['bill', 'monthly'] as const).map((is): Fact => ({ amount: u.amount, is, of: 'loan' }))) : []), ...(emi ? (['bill', 'monthly'] as const).map((is): Fact => ({ amount: emi, is, of: 'loan' })) : []), ...stepFacts(ctx, text)] };
    }
    if (a.of === 'small') return meaning({ text: smallText(ctx) }, () => smallFacts(ctx, SMALL));
    if (a.of === 'next_month') {
      const plan = monthPlan(ctx);
      return plan ? meaning(answerCard(monthAnswer(plan, lang), nextMonthText(ctx), ctx), () => planFacts(plan, saidPrices(ctx.heard), ctx)) : { text: nextMonthText(ctx) };
    }
    if (a.of === 'budget') {
      const found = placeSaid(a.budget ?? '', l);
      if (!('budget' in found)) return failed(`Name a budget by its id: ${l.categories.map((c) => c.id).join(', ')}. For a shop, use look.`);
      const made = routeCard({ kind: 'category_left', categoryId: found.budget }, ctx);
      const c = l.categories.find((x) => x.id === found.budget)!;
      const { spent } = categoryState(c, l.spends, now);
      return missingStart(l, now) ? made : { ...made, text: `${made.text}\n${categoryWords(namesIn(ctx), c).name}: ${rupees(spent)} spent of ${rupees(c.limit)} this month.${usualFor(c.id, ctx) ? `\n${usualFor(c.id, ctx)}` : ''}` };
    }
    return routeCard({ kind: a.of }, ctx);
  },
};
