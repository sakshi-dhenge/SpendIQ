import { nextMonth } from '../../brain/nextMonth.ts';
import { daySaid } from '../../core/aboutAnswer.ts';
import { monthName, rupees } from '../../core/format.ts';
import { goalsNow, monthLeaves } from '../../core/goal.ts';
import { moneyNow } from '../../core/moneyNow.ts';
import { paydaysTo } from '../../core/pay.ts';
import type { Talk, ToolCtx } from './context.ts';
import { changesOf, day, joined, listed, nextPay } from './facts.ts';
import type { Fact } from './meaning.ts';

/** A cost ahead, such as a wedding in February: what it takes from each pay before it, beside the goals they already save for. */

const EN = 'en-IN';
/** The day they need it by: the one they said, or the first of the month they named, because a month's first days may be the ones. */
function neededBy(said: string, now: Date): Date {
  const by = new Date(`${said}T00:00:00`);
  const last = new Date(by.getFullYear(), by.getMonth() + 1, 0).getDate() === by.getDate();
  const first = new Date(by.getFullYear(), by.getMonth(), 1);
  return last && +first > +now ? first : by;
}
/** "Next year" has no day, so its last month is the latest it can be. */
const NEXT_YEAR = /\bnext year\b|\bagle sa+l\b|अगले साल|पुढच्या वर्षी/i;
const dayOf = (heard: string, now: Date) => daySaid(heard, now) ?? (NEXT_YEAR.test(heard) ? `${now.getFullYear() + 1}-12-31` : undefined);
const QUESTION = 4;
/** A cost they told of holds for their next questions: "Goa and the wedding, are both possible?" names no amount. */
export function rememberComing(talk: Talk, heard: string, price: number | undefined, now: Date) {
  if (price) talk.coming = { price, ...(dayOf(heard, now) && { by: dayOf(heard, now) }), said: heard, turns: QUESTION };
  else if (talk.coming && --talk.coming.turns <= 0) talk.coming = undefined;
}
const EACH = /\bhow much (?:is that |would that be )?(?:a|per|every|each) month\b|\b(?:har|per) mahin\w* kitn\w*|\bkitn\w* har mahin\w*|हर महीने कितन|दर महिन्याला किती/i;
const TOGETHER = /\bboth\b|\bdono\b|\bdonhi\b|\btogether\b|दोनों|दोन्ही/i;
const FOR = /\b(?:wedding|shaa?di|lagna|trip|party|birthday|festival|diwali|function|fees?|admission)\b|शादी|लग्न|ट्रिप|यात्रा|सहल|पार्टी|जन्मदिन|वाढदिवस|दिवाळी|दिवाली|फीस/gi;
const what = (s: string) => [...s.matchAll(FOR)].map((m) => m[0].toLowerCase());
/** They go on about it, by its word or by "both". */
export const goesOnAbout = (talk: Talk, heard: string) => !!talk.coming && (TOGETHER.test(heard) || (EACH.test(heard) && heard.trim().split(/\s+/).length <= 8) || what(heard).some((w) => what(talk.coming!.said).includes(w)));

/** What it takes from each pay before its day, beside the goals they already save for, and whether a usual month has that. */
export function comingFacts(ctx: ToolCtx): { text: string; facts: Fact[] } | undefined {
  const { l, now, talk } = ctx;
  const { coming } = talk;
  if (!coming?.by) return undefined;
  const by = neededBy(coming.by, now);
  const pays = nextPay(ctx) ? paydaysTo(by, l, now) : [];
  const leaves = monthLeaves(l, now);
  if (!pays.length || leaves === undefined) return undefined;
  const each = Math.ceil(coming.price / pays.length / 10) * 10;
  const goals = goalsNow(l, now).filter((x) => !x.goal.paused && x.g.checked === 'now' && x.g.left > 0);
  const [first, ...later] = goals;
  const together = each + (first ? first.g.monthly : 0);
  const spare = leaves - together;
  const [named] = what(coming.said);
  const name = named ?? 'it';
  const fits = spare >= 0;
  return {
    text: joined([
      `From their pay: by ${monthName(by, EN)} ${pays.length === 1 ? `one pay comes, on ${day(pays[0])}: all ${rupees(each)} has to come from it` : `${pays.length} pays come, on ${listed(pays.map(day))}: ${rupees(each)} from each is enough${named ? ` for "${named}"` : ''}`}.${first && pays.length > 1 ? ` That is for this alone, and nothing in it is for ${first.goal.name}.` : ''}`,
      first && `${first.goal.name} takes ${rupees(first.g.monthly)} a month to be on time, so both together take ${rupees(together)} a month.`,
      fits ? `A usual month leaves ${rupees(leaves)}, so ${first ? 'both fit' : 'it fits'}, with ${rupees(spare)} a month to spare.${later.length ? ` ${later.map((x) => x.goal.name).join(' and ')} gets what is left of that until then.` : ''} When they ask whether it can be done, say yes first. When they ask how, or only tell of it, say ${rupees(each)} from each pay first.`
        : `${leaves < 0 ? `A usual month is already ${rupees(-leaves)} short` : `A usual month leaves ${rupees(leaves)}`}, so ${rupees(-spare)} a month is missing. Say that first, or ${rupees(each)} from each pay when they ask how much a month. Then the choice: use what is free now for it, or let ${first ? first.goal.name : 'its day'} come later.`,
    ]),
    facts: [
      { amount: each, is: 'monthly', of: 'coming', names: [name] },
      { amount: coming.price, is: 'to_go', of: 'coming', names: [name] },
      ...(first ? [{ amount: together, is: 'monthly', of: 'coming all' } as Fact] : []),
      { amount: Math.max(0, leaves), is: 'stays' },
      { amount: Math.abs(spare), is: fits ? 'stays' : 'short', of: 'coming', names: [name, ...(first ? [first.goal.name] : [])] },
      // Missing every month, so it is said as a sum a month too.
      ...(fits ? [] : [{ amount: -spare, is: 'monthly', of: 'coming short', names: [name, ...(first ? [first.goal.name] : [])] } as Fact]),
    ],
  };
}

/** A trip, a wedding or a thing with a price they said: where it can come from, and what stays. */
export function towardsText(price: number, ctx: ToolCtx, lent = false): string {
  const { l, now } = ctx;
  const free = moneyNow({ ...l, told: l.told ?? [] }, now, l.choices).free?.free;
  const projection = nextMonth(l, now);
  const over = projection?.over;
  const ahead = comingFacts(ctx);
  const [most] = changesOf(ctx).filter((c) => c.keeps > 0).sort((a, b) => b.keeps - a.keeps);
  return joined([
    `They asked about ${rupees(price)} for one thing, not about the whole month.`,
    ahead?.text,
    free === undefined ? 'What is in the bank is not known.' : free >= price ? `${rupees(free)} is free in the bank today, after the bills, the budgets and the goal. Setting ${rupees(price)} aside from it leaves ${rupees(free - price)} free.` : free > 0 ? `${rupees(free)} is free in the bank today${lent ? '' : ahead ? ' as well, and any of it can go towards this now' : `, so ${rupees(price - free)} is still to find`}.` : 'Nothing is free in the bank today.',
    !projection ? 'There is no whole month to estimate the surplus from.' : over === undefined ? 'Their pay is not known.' : over === 0 ? 'A usual month leaves nothing over.' : over > 0 ? `A usual month leaves ${rupees(over)} of their pay.` : `A usual month is ${rupees(-over)} short, so this comes on top of that.`,
    !lent && most && `The change that covers the most of it: ${most.text}.`,
    !lent && !ahead && 'Say where it comes from and what stays, as the first sentence.',
  ]);
}
/** How long an emergency fund takes from what a usual month leaves, after the goals they save for already. */
export function fundPace(low: number, { l, now }: ToolCtx): { text: string; facts: Fact[] } | undefined {
  const leaves = monthLeaves(l, now);
  if (leaves === undefined) return undefined;
  const goals = goalsNow(l, now).filter((x) => !x.goal.paused && x.g.checked === 'now' && x.g.left > 0);
  const has = goals.find((x) => /emergency|इमरजेंसी|इमर्जन्सी|आपत्काल/i.test(x.goal.name));
  const others = goals.filter((x) => x !== has).reduce((n, x) => n + x.g.monthly, 0);
  const rest = leaves - others;
  if (rest <= 0) return { text: 'A usual month leaves nothing for it now, so begin with a small fixed amount on payday and say that.', facts: [] };
  const left = Math.max(0, low - (has?.g.saved ?? 0));
  const months = Math.ceil(left / rest);
  return {
    text: `How long it takes to build: a usual month leaves ${rupees(leaves)}${others ? `, and their goals take ${rupees(others)} of it, so ${rupees(rest)} is left for this` : ''}. ${has ? `${rupees(has.g.saved)} is saved for it already. ` : ''}The first ${rupees(low)} is there in about ${months} month${months === 1 ? '' : 's'} at that pace.`,
    facts: [{ amount: low, is: 'suggested', of: 'fund' }, { amount: leaves, is: 'stays' }, ...(has ? [{ amount: has.g.saved, is: 'saved', of: 'fund' } as Fact] : []), ...(others ? [{ amount: others, is: 'monthly', of: 'coming all' }, { amount: rest, is: 'stays', of: 'coming' }] as Fact[] : [])],
  };
}
/** What each amount of `towardsText` is, for the check. */
export function towardsFacts(price: number, ctx: ToolCtx): Fact[] {
  const { l, now } = ctx;
  const free = moneyNow({ ...l, told: l.told ?? [] }, now, l.choices).free?.free;
  const over = nextMonth(l, now)?.over;
  return [
    ...(free === undefined || free <= 0 ? [] : [{ amount: Math.abs(free - price), is: free >= price ? 'free' : 'to_go', of: 'coming' } as Fact]),
    ...(over ? [{ amount: Math.abs(over), is: over > 0 ? 'stays' : 'short' } as Fact] : []),
    ...changesOf(ctx).flatMap((c): Fact[] => [{ amount: c.keeps, is: 'keeps', names: [c.what] }, { amount: c.amount, is: 'spent', names: [c.what] }]),
    ...(comingFacts(ctx)?.facts ?? []),
  ];
}
