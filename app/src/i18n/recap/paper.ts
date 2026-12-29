import type { AheadPage, Bought, CabsPage, CoverPage, DecidePage, Fact, OrdersPage, Page, Recap, StoryPage, UnboughtPage } from '../../brain/recap/index.ts';
import { dayName, dueDay, longDate, monthName, rupees } from '../../core/format.ts';
import type { Lang } from '../../core/types.ts';

/** The month being told and the one before it. */
type In = { month: string; before: string; soFar: boolean; at: Date };
type AheadGoal = Extract<AheadPage['end'], { goal: string }>;
type Early = Extract<AheadPage['end'], { how: 'early' }>;

const en = {
  paper: (month: string) => `The ${month}`,
  sections: { story: 'The month so far', whole: 'The whole month', habit: 'The habit', unbought: 'Not bought', decide: 'Small ads', ahead: 'Where it leads' },
  edition: (soFar: boolean) => (soFar ? 'So far' : 'The month'),
  from: (d: Date) => `1 to ${longDate(d, 'en-IN')} ${d.getFullYear()}`,
  on: (d: Date) => `${dayName(d, 'en-IN')}, ${longDate(d, 'en-IN')} ${d.getFullYear()}`,
  picture: 'File picture',
  weather: (over: number) => (over ? 'Budget weather: some cloud' : 'Budget weather: fair'),
  budgets: (all: number, over: number) => (!over ? (all === 1 ? 'Your one budget is within its limit.' : `All ${small(all)} are within their limits.`) : `${Small(all - over)} of ${small(all)} ${all - over === 1 ? 'is within its limit' : 'are within their limits'}.`),

  bigBuy: { headphones: (m: string) => `${m} bought the headphones`, sunglasses: (m: string) => `${m} bought the sunglasses` },
  bigBill: (m: string) => `${m} paid one big bill`,
  explains: (p: StoryPage, x: In) => `${x.month} ${x.soFar ? 'is' : 'was'} ${rupees(p.less)} lower${x.soFar ? ' so far' : ''}, and one purchase explains it.`,
  paidAt: (b: Bought) => (b.item && b.item !== b.shop ? `${b.item}, from ${b.shop} on ${longDate(b.on, 'en-IN')}.` : `Paid at ${b.shop} on ${longDate(b.on, 'en-IN')}.`),
  thisExplains: (p: StoryPage, x: In) => `${x.month} ${x.soFar ? 'is' : 'was'} ${rupees(p.less)} lower${x.soFar ? ' so far' : ''}, and this explains it.`,

  lower: (n: number, x: In) => `${x.month} ${x.soFar ? 'is' : 'was'} ${rupees(n)} lower`,
  higher: (n: number, x: In) => `${x.month} ${x.soFar ? 'is' : 'was'} ${rupees(n)} higher`,
  against: (p: StoryPage, x: In) => `Against ${x.before}${x.soFar ? `, by the ${nth(p.till)}` : ''}. ${p.big.thing === 'headphones' || p.big.thing === 'sunglasses' ? `One pair of ${p.big.thing} explains it.` : 'One payment explains it.'}`,
  without: (p: StoryPage, x: In, fine: boolean) => `Against ${x.before} without ${p.big.thing === 'headphones' || p.big.thing === 'sunglasses' ? `its ${p.big.thing}` : 'that payment'}.${fine ? ' Still within every budget.' : ''}`,
  takeOut: (b: Bought) => (b.thing === 'headphones' || b.thing === 'sunglasses' ? `Take out the ${b.thing}` : 'Take out that payment'),
  putBack: (b: Bought) => (b.thing === 'headphones' || b.thing === 'sunglasses' ? 'Put them back' : 'Put it back'),
  day: (n: number) => nth(n),
  regular: 'Regular payments are left out.',

  dinner: 'Dinner arrived by app',
  food: 'Food arrived by app',
  ordersLine: (p: OrdersPage) => (p.late === undefined ? `${Small(p.count)} orders.` : p.late === p.count ? `${Small(p.count)} orders, all after 8 pm.` : p.late ? `${Small(p.count)} orders, ${small(p.late)} after 8 pm.` : `${Small(p.count)} orders, none after 8 pm.`),
  after: 'After 8 pm',
  earlier: 'Before 8 pm',
  ordersText: (p: OrdersPage, x: In) => {
    const came = `They came to ${rupees(p.spent)}.`;
    if (!p.before?.count) return came;
    const [n, cost] = [p.count - p.before.count, p.spent - p.before.spent];
    const then = `${x.soFar ? `By this day in ${x.before}` : `In ${x.before}`}, ${small(p.before.count)} order${p.before.count === 1 ? '' : 's'} had cost ${rupees(p.before.spent)}.`;
    if (!cost) return `${came} ${then}`;
    const money = `${rupees(Math.abs(cost))} ${cost > 0 ? 'more' : 'less'}`;
    const orders = `${small(Math.abs(n))} ${n > 0 ? 'more' : 'fewer'} order${Math.abs(n) === 1 ? '' : 's'}`;
    return `${came} ${then} That is ${n ? `${orders}${n > 0 === cost > 0 ? ' and' : ', for'} ${money}` : `the same number, for ${money}`}.`;
  },
  cabs: (p: CabsPage) => `${Small(p.count)} cabs, ${small(p.metro.count)} metro rides`,
  cabsLine: 'The same city, two prices.',
  cab: 'By cab',
  metro: 'By metro',
  rides: (n: number) => (n === 1 ? 'One ride' : `${Small(n)} rides`),
  each: (n: number) => `About ${rupees(n)} a ride`,
  cabsText: (p: CabsPage) => `Taking the metro for ${small(p.swaps)} of the cab rides would keep about ${rupees(p.keeps)}.`,

  stays: { headphones: 'Headphones stay in the shop', sunglasses: 'Sunglasses stay in the shop', pizza: 'The pizza stays with the baker' },
  notThis: (item: string) => `${item}? Not this time`,
  left: 'Looked at, and left there',
  quiet: (days: number, x: In) => `No purchase was recorded on ${small(days)} days ${x.soFar ? 'this month' : `in ${x.month}`}. On each, you had said no to something.`,
  passed: (n: number, x: In) => `You said no to ${n === 1 ? 'one thing' : `${small(n)} things`} ${x.soFar ? 'this month' : `in ${x.month}`}.`,
  notWanted: 'Not wanted',
  refusals: (p: UnboughtPage, x: In) => `${Small(p.count)} refusal${p.count === 1 ? '' : 's'}${x.soFar ? ' so far' : ''}, ${rupees(p.amount)} in all.`,

  letGo: 'To let go',
  charge: (p: DecidePage) => `${p.charge.merchant}, ${rupees(p.charge.amount)}`,
  renews: (p: DecidePage) => `Renews ${dueDay(p.charge.inDays, p.charge.on, 'en-IN')}.${p.opened ? ` Last opened on ${longDate(p.opened, 'en-IN')}.` : ''}`,
  asking: 'Did you stop it?',
  kept: 'You are keeping it.',
  cancelled: 'You told us that you stopped it.',

  early: (e: Early) => `${place(e.goal)}, ${small(e.days)} days early`,
  onTrack: (e: AheadGoal) => `${place(e.goal)} is on its way`,
  leftFor: (n: number, x: In) => `${rupees(n)} left for ${x.month}`,
  likely: (e: AheadGoal, now: Date) => `Likely by ${far(e.on, now)}${e.how === 'early' ? ' now' : ''}.`,
  was: (e: Early) => `It was ${e.was.getMonth() === e.on.getMonth() ? `the ${nth(e.was.getDate())}` : longDate(e.was, 'en-IN')}, before your ${e.skips === 1 ? 'skip' : `${small(e.skips)} skips`}.`,
  fewer: (f: { count: number; keeps: number }) => `${Small(f.count)} fewer food orders a month would keep about ${rupees(f.keeps)}.`,
  ways: 'See ways to save',
  end: (x: In) => `That was ${x.month}${x.soFar ? ', so far' : ''}.`,
};
export type PaperWords = typeof en;

const COUNTS = ['none', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve'];
const small = (n: number) => COUNTS[n] ?? String(n);
const Small = (n: number) => { const w = small(n); return w[0].toUpperCase() + w.slice(1); };
const nth = (n: number) => `${n}${n % 100 > 10 && n % 100 < 14 ? 'th' : ['th', 'st', 'nd', 'rd'][n % 10] ?? 'th'}`;
/** "Goa trip" is Goa in a headline. */
const place = (goal: string) => goal.replace(/ trip$/i, '') || goal;
const far = (d: Date, now: Date) => longDate(d, 'en-IN') + (+d - +now > 300 * 86_400_000 ? ` ${d.getFullYear()}` : '');

export const paperCopy: Record<Lang, PaperWords> = { 'en-IN': en, 'hi-IN': en, 'mr-IN': en };

export const insideOf = (r: Recap, lang: Lang): In => ({ month: monthName(r.at, lang), before: monthName(new Date(r.at.getFullYear(), r.at.getMonth() - 1, 1), lang), soFar: r.soFar, at: r.at });
/** All of them within their limits, as the cover said. */
export const isFine = (r: Recap) => { const [first] = r.pages; return first.is === 'cover' && !!first.budgets && !first.budgets.over.length; };

type Told = { title: string; lines: string[] };
const goalLines = (p: AheadPage, t: PaperWords, x: In, now: Date): Told => {
  const { end, fewer } = p;
  const more = fewer ? [t.fewer(fewer)] : [];
  if (end.how === 'left') return { title: t.leftFor(end.left, x), lines: more };
  return { title: end.how === 'early' ? t.early(end) : t.onTrack(end), lines: [t.likely(end, now), ...(end.how === 'early' ? [t.was(end)] : []), ...more] };
};
const isDinner = (p: OrdersPage) => (p.late ?? 0) * 2 > p.count;

/** What a page says, in the order it is read. The drawing takes its words from here too, so Listen reads what is on the page. */
export function told(p: Page, r: Recap, lang: Lang, now = r.at): Told {
  const [t, x] = [paperCopy[lang], insideOf(r, lang)];
  switch (p.is) {
    case 'cover': return coverOf(p, r, lang, now);
    case 'story': return { title: t.lower(p.less, x), lines: [t.against(p, x)] };
    case 'habit': return p.of === 'orders' ? { title: isDinner(p) ? t.dinner : t.food, lines: [t.ordersLine(p), t.ordersText(p, x)] } : { title: t.cabs(p), lines: [t.cabsLine, t.cabsText(p)] };
    case 'unbought': {
      const { thing, item } = p.largest;
      const title = thing && thing in t.stays ? t.stays[thing as keyof typeof t.stays] : item ? t.notThis(item) : t.left;
      return { title, lines: [p.quiet.length ? t.quiet(p.quiet.length, x) : t.passed(p.count, x), t.refusals(p, x)] };
    }
    case 'decide': return { title: t.letGo, lines: [`${t.charge(p)}.`, t.renews(p)] };
    case 'ahead': return goalLines(p, t, x, now);
  }
}

/** The cover opens with the strongest fact. Only a purchase with its own picture is named in the headline. */
function coverOf({ lead }: CoverPage, r: Recap, lang: Lang, now: Date): Told {
  const [t, x] = [paperCopy[lang], insideOf(r, lang)];
  if (lead.is !== 'story') { const { title, lines } = told(lead, r, lang, now); return { title, lines: [lines[0]] }; }
  const { thing } = lead.big;
  if (thing && thing in t.bigBuy) return { title: t.bigBuy[thing as keyof typeof t.bigBuy](x.before), lines: [t.explains(lead, x)] };
  return { title: t.bigBill(x.before), lines: [t.paidAt(lead.big), t.thisExplains(lead, x)] };
}

/** The number drawn large when there is no picture for the fact. */
export function figureOf(f: Fact): string {
  switch (f.is) {
    case 'story': return rupees(f.big.amount);
    case 'habit': return f.of === 'orders' ? String(f.count) : rupees(f.spent);
    case 'unbought': return rupees(f.largest.amount);
    case 'decide': return rupees(f.charge.amount);
    case 'ahead': return f.end.how === 'left' ? rupees(f.end.left) : String(f.end.on.getDate());
  }
}

export const saidOf = (p: Page, r: Recap, lang: Lang, now?: Date) => { const { title, lines } = told(p, r, lang, now); return [title, ...lines].map((s) => (/[.?!।]$/.test(s) ? s : `${s}.`)).join(' '); };
