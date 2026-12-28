import { waysAnswer } from '../../../brain/ways.ts';
import { chargesOf } from '../../../brain/insights/look.ts';
import { current } from '../../../core/about.ts';
import { answer, type AskAnswer, type AskRoute } from '../../../core/ask.ts';
import { dueDay, rupees, shortDate } from '../../../core/format.ts';
import { categoryState, missingStart } from '../../../core/money.ts';
import { comesFirst } from '../../../core/moneyNow.ts';
import { running } from '../../../core/repeats.ts';
import type { Lang } from '../../../core/types.ts';
import { factLine } from '../../../i18n/about.ts';
import { agentCopy } from '../../../i18n/agent.ts';
import { planCopy } from '../../../i18n/plan.ts';
import { useAbout } from '../../../state/about.ts';
import { knowsFor } from '../../knows.ts';
import { failed, payeeOf, type Made, type Tool, type ToolCtx } from '../context.ts';
import { placeSaid } from '../which.ts';

/** What is left, what is coming and what is known, in the words the rest of the app uses for it. */

export type StatusArgs = { of: 'left' | 'budget' | 'goal' | 'bills' | 'bank' | 'card' | 'free' | 'saved' | 'ways' | 'knows' | 'did'; budget?: string };
type Answered = Exclude<AskRoute, { kind: 'shop' }>;

/** An answer as it is read aloud. */
export const aloud = (a: AskAnswer) => [a.after ? `${a.headline} ${a.after}` : a.headline, a.text, ...(a.lines ?? [])].filter(Boolean).map(ended).join(' ');
const ended = (s: string) => (/[.?!।:]$/.test(s.trim()) ? s : `${s}.`);
const PRIVATE = 'It is on their screen, and the phone read it out to them. You are not told the amount. Say nothing of how much it is.';
const MOST = 6;

/** Shows an answer of `core/ask.ts`. A balance stays on the phone: the model only hears that it is there. */
export function answerCard(a: AskAnswer, inEnglish: string, ctx: Pick<ToolCtx, 'id'>): Made {
  const note = a.tone === 'low' || a.plan?.first ? ' There is a shortfall. Cover essentials and bills before new purchases.' : '';
  return { text: a.here ? PRIVATE + note : inEnglish, card: { id: ctx.id, is: 'answer', a }, say: '' };
}
export function routeCard(route: Answered, ctx: ToolCtx): Made {
  const { l, now, lang } = ctx;
  if (route.kind === 'talk' && route.about === 'okay' && comesFirst(0, l, now)) route = { kind: 'money', of: 'free' };
  const of = (x: Lang) => (route.kind === 'talk' && route.about === 'save' && waysAnswer(l, now, x)) || answer(route, l, now, x);
  return answerCard(of(lang), aloud(of('en-IN')), ctx);
}

function bills(ctx: ToolCtx): Made {
  const { l, now, lang } = ctx;
  const all = running(l.spends, now, l.choices);
  const a = answer({ kind: 'next_debit' }, l, now, lang);
  if (!all.length) return answerCard(a, 'No regular charge is coming, as far as their payments show.', ctx);
  const line = planCopy[lang].noRepeat.line;
  const lines = all.slice(1, MOST).map((u) => line(u.merchant, u.amount, dueDay(u.inDays, u.on, lang)));
  const end = new Date(now.getFullYear(), now.getMonth() + 1, 1);
  const soon = all.filter((u) => u.on < end);
  const payee = (u: (typeof all)[number]) => { const last = chargesOf(u, l.spends).at(-1); return last ? payeeOf(ctx, last.id) : 'a regular charge'; };
  const text = [`${rupees(soon.reduce((n, u) => n + u.amount, 0))}: regular charges still due this month, ${soon.length} of them.`,
    all.slice(0, 8).map((u) => `${payee(u)}, ${rupees(u.amount)}, on ${shortDate(u.on, 'en-IN')}${u.inDays < 2 ? ` (${dueDay(u.inDays, u.on, 'en-IN')})` : ''}${u.owed ? ', has to be paid' : ''}`).join('; ')].join('\n');
  // The first line on the card is the next charge, and in the text it is the sum, so {c1} follows the text.
  return { ...answerCard({ ...a, text: lines.length ? '' : a.text, lines }, text, ctx), value: soon.reduce((n, u) => n + u.amount, 0) || undefined };
}

function knows(ctx: ToolCtx): Made {
  const { l, now, lang } = ctx;
  const facts = current(useAbout.getState().book, now);
  const a = answer({ kind: 'about' }, l, now, lang);
  const known = knowsFor(facts, l, ctx.heard, now, ctx.talk.names);
  const lines = facts.slice(0, MOST).map((f) => factLine(f, lang, l.categories));
  // Pay is among them.
  return { text: `What they told you is listed on their screen.${known.length ? ` You know: ${known.join('; ')}.` : ' There is little so far.'}`, say: '', card: { id: ctx.id, is: 'answer', a: { ...a, lines, ...(facts.some((f) => f.key === 'pay') && { here: true as const }) } } };
}

export const status: Tool = {
  working: (a: StatusArgs, lang) => { const say = agentCopy[lang].working; return ['bank', 'card', 'free'].includes(a.of) ? say.bank : a.of === 'bills' ? say.bills : a.of === 'knows' || a.of === 'did' ? say.knows : say.status; },
  async run(a: StatusArgs, ctx) {
    const { l, now } = ctx;
    if (a.of === 'bank' || a.of === 'card' || a.of === 'free') return routeCard({ kind: 'money', of: a.of }, ctx);
    if (a.of === 'bills') return bills(ctx);
    if (a.of === 'knows') return knows(ctx);
    if (a.of === 'ways') return routeCard({ kind: 'talk', about: 'save' }, ctx);
    if (a.of === 'budget') {
      const found = placeSaid(a.budget ?? '', l);
      if (!('budget' in found)) return failed(`Name a budget by its id: ${l.categories.map((c) => c.id).join(', ')}. For a shop, use look.`);
      const made = routeCard({ kind: 'category_left', categoryId: found.budget }, ctx);
      const c = l.categories.find((x) => x.id === found.budget)!;
      const { spent } = categoryState(c, l.spends, now);
      return missingStart(l, now) ? made : { ...made, text: `${made.text}\n${c.name}: ${rupees(spent)} spent of ${rupees(c.limit)} this month.` };
    }
    return routeCard({ kind: a.of }, ctx);
  },
};
