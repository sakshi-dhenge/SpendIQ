import { nextMonth, repeatIs } from '../../brain/nextMonth.ts';
import { bookOf, isSpent, monthOf } from '../../core/book.ts';
import { rupees } from '../../core/format.ts';
import { categoryState } from '../../core/money.ts';
import { monthsOf } from '../../core/months.ts';
import { running } from '../../core/repeats.ts';
import { saidPrices } from '../../services/parse.ts';
import type { ToolCtx } from './context.ts';
import { changesOf, joined, listed, partOf, payee, SMALL } from './facts.ts';
import type { Fact } from './meaning.ts';

/** Open questions with an answer in their own month: whether a budget gets too much, what it should get, what was wasted, and what dearer prices would do. */

type Told = { text: string; facts: Fact[] };
const sum = (all: number[]) => Math.round(all.reduce((n, x) => n + x, 0));
const tens = (n: number) => Math.round(n / 10) * 10;

/** What a budget had by this day last month, and what a usual whole month gives it. */
function budgetSoFar(id: string, { l, now }: ToolCtx) {
  const upTo = (at: Date) => sum((bookOf(l.spends).months.get(monthOf(at)) ?? []).filter((e) => isSpent(e) && e.s.categoryId === id && e.ts <= +now && new Date(e.ts).getDate() <= now.getDate()).map((e) => e.s.amount));
  const whole = monthsOf(l.spends, now, (s) => s.categoryId === id).filter((m) => m.whole).slice(0, 3);
  return { here: upTo(now), then: upTo(new Date(now.getFullYear(), now.getMonth() - 1, 1)), usual: whole.length ? Math.round(sum(whole.map((m) => m.spent)) / whole.length) : undefined };
}
const TOO_MUCH = /\btoo much\b|\boverspen\w*|\ba lot\b|\b(?:bahut|zyada|jyada|jast)\b|ज़्यादा|ज्यादा|बहुत|जास्त/i;
/** "Am I spending too much on shopping?" */
export const asksTooMuchOn = (heard: string) => TOO_MUCH.test(heard) && /\b(?:am i|do i|are we|did i|have i|kya|is my|is it)\b|[?？]|क्या|का\s*$/i.test(heard) && !saidPrices(heard).length;
export function tooMuchOnText(ctx: ToolCtx, id: string): Told | undefined {
  const c = ctx.l.categories.find((x) => x.id === id);
  if (!c || !(c.limit > 0)) return undefined;
  const { here, then, usual } = budgetSoFar(id, ctx);
  const left = categoryState(c, ctx.l.spends, ctx.now).left;
  const name = partOf(id, ctx);
  const [change] = changesOf(ctx, undefined, 9).filter((x) => x.budget === id);
  return {
    text: joined([
      `They ask whether ${name} gets too much. Say this first: ${left < 0 ? `yes, it is ${rupees(-left)} over its budget` : then && here > then ? `a little, it is within its budget but ${rupees(here - then)} more than by this day last month` : `no, ${name} is within its budget${then ? ` and ${rupees(then - here)} less than by this day last month` : ''}`}.`,
      `${rupees(here)} of ${rupees(c.limit)} is spent this month${left >= 0 ? `, and ${rupees(left)} is left` : ''}.${usual ? ` A usual whole month takes ${rupees(usual)}.` : ''}`,
      change?.keeps ? `If they want it lower: ${change.text}.` : '',
      'Two or three sentences.',
    ]),
    facts: [{ amount: here, is: 'spent', of: id }, ...(then ? [{ amount: Math.abs(here - then), is: 'diff', of: id } as Fact] : []), ...(usual ? [{ amount: usual, is: 'usual', of: id } as Fact] : [])],
  };
}
/** What the change is, by its first sentence that says one, without the amounts that led to it. */
const CHANGE = (text: string) => /(?:One fewer|One less|Half|Metro)[^.]*\./.exec(`${text}.`)?.[0].replace(/, half as many[^.]*/, '') ?? `${text}.`;
/** "How much should I spend on food?" */
export const asksHowMuchOn = (heard: string) => /\bhow much (?:should|must|ought) (?:i|we) (?:spend|budget|keep|give|put)\b|\bwhat should (?:my|our) .{2,20} budget be\b|\bkitna (?:kharch|budget) (?:karna|hona|rakhna) chahiye\b|कितना (?:खर्च|बजट) .*चाहिए|किती खर्च कर(?:ावा|ायला)/i.test(heard) && !saidPrices(heard).length;
export function howMuchOnText(ctx: ToolCtx, id: string): Told | undefined {
  const c = ctx.l.categories.find((x) => x.id === id);
  const { usual } = budgetSoFar(id, ctx);
  if (!c || !usual) return undefined;
  const cut = changesOf(ctx, undefined, 9).filter((x) => x.budget === id && x.keeps && x.keeps < usual * 0.6).sort((a, b) => b.keeps - a.keeps)[0];
  const low = cut && Math.round((usual - cut.keeps) / 100) * 100;
  const high = Math.round(usual / 100) * 100;
  return {
    text: joined([
      `They ask what ${partOf(id, ctx)} should get in a month. Say this first: about ${rupees(high)}, which is what a usual month of theirs takes.${low ? ` Or about ${rupees(low)}, with one change: ${CHANGE(cut!.text)}` : ''}`,
      c.limit > high * 1.1 ? `Their budget is ${rupees(c.limit)}, which is more than they usually need, so it can come down.` : c.limit < high ? `Their budget is ${rupees(c.limit)}, which a usual month goes over.` : `Their budget is ${rupees(c.limit)}, which suits that.`,
      'Two or three sentences. No rule about shares of the pay.',
    ]),
    facts: [{ amount: high, is: 'suggested', of: id }, { amount: high, is: 'usual', of: id }, ...(low ? [{ amount: low, is: 'suggested', of: id } as Fact, { amount: low, is: 'limit', of: 'wanted' } as Fact] : [])],
  };
}

export const WASTES = /\b(?:how much|what|where|which)\b.*\b(?:wast\w*|blow\w*|blew|unnecessary|not needed|avoidable)\b|\bam i wasting\b|\bkitna (?:waste|barbaad|barbad|uda)\w*|\bfaltu\b|\bfizool\b|फ़?िज़?ूल|फालतू|बर्बाद|वाया/i;
export function wasteText(ctx: ToolCtx): Told | undefined {
  const { l, now } = ctx;
  const rows = (bookOf(l.spends).months.get(monthOf(now)) ?? []).filter((e) => isSpent(e) && e.ts <= +now);
  const small = rows.filter((e) => e.s.amount < SMALL);
  const plans = running(l.spends, now, l.choices).filter((u) => repeatIs(u, l) === 'plan').slice(0, 3);
  const [top] = changesOf(ctx).filter((x) => x.keeps).sort((a, b) => b.keeps - a.keeps);
  if (!top && !plans.length) return undefined;
  return {
    text: joined([
      `They ask what was wasted. Begin with one kind sentence: no payment shows that, only they know what was worth it. Then write ${top && plans.length ? 'both of these as rows' : 'this as a row'}, with the names and the amounts written out, because nothing is drawn:`,
      top && `- ${top.text}.`,
      plans.length > 0 && `- What renews by itself, if it wasn't opened this month: ${listed(plans.map((u) => `${payee(u, ctx)} ${rupees(u.amount)}`))}.`,
      small.length >= 6 && `If they want a third: ${small.length} payments under ${rupees(SMALL)}, ${rupees(sum(small.map((e) => e.s.amount)))} together.`,
      'Never call anything of theirs a waste.',
    ]),
    facts: [{ amount: sum(small.map((e) => e.s.amount)), is: 'spent', of: 'small' }],
  };
}

export const DEARER = /\bprices? (?:go|goes|going|went|rise|rises|increase\w*|keep)\b|\beverything (?:gets|is getting|becomes) (?:\w+ )?(?:expensive|costl\w*)\b|\b(?:inflation|mehngai|mehangai|mahagai)\b.*\b(?:me|my|i|mera|mere|mujhe|maz\w*|affect\w*|hit\w*)\b|(?:महंगाई|महागाई).*(?:मुझ|मेर|माझ|मला)/i;
/** What dearer prices would add to a month like theirs. EMIs and what they invest don't rise with them. */
export function dearerText(ctx: ToolCtx): Told | undefined {
  const { l, now } = ctx;
  const n = nextMonth(l, now);
  const whole = monthsOf(l.spends, now).filter((m) => m.whole).slice(0, 3);
  const everyday = whole.length ? sum(whole.map((m) => m.spent)) / whole.length : 0;
  if (!everyday) return undefined;
  const RISE = 6;
  const more = tens((everyday * RISE) / 100);
  return {
    text: joined([
      `They ask what dearer prices would do to them. Say this first: if everyday prices rose by ${RISE}%, a usual month would take about ${rupees(more)} more. That is only an example, because nobody knows next year's rate.`,
      `Why: about ${rupees(tens(everyday))} of a usual month is everyday spending. EMIs and what they invest stay the same.${n?.over !== undefined && n.over > more ? ` A usual month leaves ${rupees(n.over)}, so it still fits.` : ''}`,
      'One step: raise what goes aside on payday when the pay rises. Two or three sentences.',
    ]),
    facts: [{ amount: more, is: 'suggested', of: 'dearer' }, { amount: more, is: 'diff', of: 'dearer' }, { amount: tens(everyday), is: 'usual' }, ...(n?.over !== undefined ? [{ amount: Math.abs(n.over), is: n.over >= 0 ? 'stays' : 'short' } as Fact] : [])],
  };
}

export const STRESSED = /(?=.*\b(?:stress\w*|sad|upset|bored|angry|tired|drunk|mood|emotional\w*|low)\b)(?=.*\b(?:do i|am i|when i)\b)(?=.*\b(?:spen[dt]\w*|order\w*|buy\w*|shop\w*)\b)/i;
/** `when` is what is known of the days and hours. */
export const stressedText = (when: Told | undefined): Told | undefined => when && { ...when, text: `They ask whether a mood makes them spend. Say first that payments show the day and the hour, and never how they felt, so only they can tell. Then what is seen, for them to compare with their own days:\n${when.text}\nEnd with one thing to try: note in a word how they felt beside the next three orders.` };

export const PUSH = /\b(?:motivate|inspire|encourage|push) me\b|\bneed (?:some )?motivation\b|\bmotivation\b|\bhimmat\b|प्रेरणा|हौसला|हिम्मत/i;
export const pushText = (nice: Told | undefined, top: string | undefined): Told | undefined => nice && { ...nice, text: `They want a push. Three warm, short sentences: what they already do well, the best of the points below with its figure; what it brings; and one small step for today${top ? `, which is: ${top}` : ''}. No other amounts, no list, and no slogans.\n${nice.text.split('\n').slice(1).join('\n')}` };

/** "Is Zomato Gold worth it?" is a plan of a shop, and no gold. */
export const MEMBERSHIP = /\b(?:zomato gold|swiggy one|zepto pass|flipkart (?:plus|black)|amazon prime|uber one|myntra insider|bb ?star|blinkit pass)\b/i;
export function membershipText(ctx: ToolCtx): Told {
  const { l, now, heard } = ctx;
  const said = MEMBERSHIP.exec(heard)?.[0] ?? '';
  const shop = said.split(/\s+/)[0].toLowerCase();
  const mine = (bookOf(l.spends).months.get(monthOf(now)) ?? []).filter((e) => e.paid && e.ts <= +now && e.name.toLowerCase().includes(shop));
  const count = mine.length;
  return {
    text: joined([
      `They ask whether a paid membership, ${said}, is worth it. Say this first: only when the delivery fees it takes off come to more than its price.`,
      count ? `Theirs: ${count} payment${count === 1 ? '' : 's'} there this month, ${rupees(sum(mine.map((e) => e.s.amount)))} in all.${count < 6 ? ' That is not many, so it hardly pays for itself, and a membership tempts to order more.' : ' That is often enough for it to pay, if nothing is ordered only because of it.'}` : 'They paid nothing there this month, so say no.',
      'Its price today and the fees are in no payment, so give neither and say where to look: the last few bills in the app show the fee. Two or three sentences.',
    ]),
    facts: [],
  };
}
