import { LATE_FROM, type AheadPage, type CoverPage, type DecidePage, type HabitPage, type Page, type Recap, type StoryPage, type UnboughtPage, type WorthPage } from '../../brain/recap/index.ts';
import { count, longDate, monthName, rupees, shortDate } from '../../core/format.ts';

/** The words of the plain look. It is for checking the facts, so it is in English only and is never drawn by chance. */
const EN = 'en-IN';
const day = (d: Date) => longDate(d, EN);
const thing = (x: { item?: string; shop?: string }) => x.item ?? x.shop ?? '';
export type Told = { title: string; lines: string[] };

const month = (r: Recap) => monthName(r.at, EN);
const before = (r: Recap) => monthName(new Date(r.at.getFullYear(), r.at.getMonth() - 1, 1), EN);

const cover = (p: CoverPage, r: Recap): Told => ({
  title: `${month(r)}${r.soFar ? ' so far' : ''}`,
  lines: [told(p.lead, r).title, ...(p.budgets ? [p.budgets.over.length ? `${count(p.budgets.over.length, 'budget')} over the limit` : `All ${p.budgets.count} budgets are within their limits`] : [])],
});
const story = (p: StoryPage, r: Recap): Told => ({
  title: `${month(r)} is ${rupees(p.less)} lower`,
  lines: [`${rupees(p.now)} by day ${p.till}, and ${rupees(p.before)} in ${before(r)}`, `${thing(p.big)}, ${rupees(p.big.amount)}, ${p.big.shop}, ${day(p.big.on)}`, `Without it ${before(r)} was ${rupees(p.without.before)}, and ${month(r)} is ${rupees(p.without.more)} higher`],
});
const habit = (p: HabitPage, r: Recap): Told => (p.of === 'orders'
  ? { title: `${p.count} food orders`, lines: [`${rupees(p.spent)} in all`, ...(p.late === undefined ? [] : [`${p.late} after ${LATE_FROM - 12} pm`]), ...(p.before ? [`${p.before.count} for ${rupees(p.before.spent)} by this day in ${before(r)}`] : [])] }
  : { title: `${p.count} cabs, ${rupees(p.spent)}`, lines: [`${p.metro.count} metro rides, ${rupees(p.metro.spent)}`, `${p.swaps} rides by metro would keep ${rupees(p.keeps)}`] });
const unbought = (p: UnboughtPage): Told => ({
  title: p.quiet.length ? `${p.quiet.length} days with nothing bought` : `You passed on ${count(p.count, 'thing')}`,
  lines: [...(p.quiet.length ? p.quiet.flatMap((d) => d.skips) : p.skips).map((s) => `${s.item ?? s.budget}, ${rupees(s.amount)}, ${shortDate(s.on, EN)}`), `${count(p.count, 'skip')}, ${rupees(p.amount)} in all`],
});
const worth = (p: WorthPage): Told => ({
  title: `${p.bought.item}: worth it?`,
  lines: [`${rupees(p.bought.amount)} at ${p.bought.shop} on ${day(p.bought.on)}`, ...p.earlier.map((x) => `${monthName(x.on, EN)}: ${rupees(x.amount)}`), ...p.said.map((s) => `${s.subject}: worth it ${s.yes} of ${s.of}`)],
});
const decide = (p: DecidePage): Told => ({
  title: `${p.charge.merchant}, ${rupees(p.charge.amount)}`,
  lines: [p.charge.inDays === 1 ? 'Renews tomorrow' : `Renews on ${day(p.charge.on)}`, ...(p.opened ? [`Last opened on ${day(p.opened)}`] : [])],
});
const ahead = ({ end, fewer }: AheadPage): Told => ({
  title: end.how === 'left' ? `${rupees(end.left)} left this month` : end.how === 'early' ? `${end.goal}, ${end.days} days early` : `${end.goal} is on track`,
  lines: [...(end.how === 'left' ? [] : [`Likely by ${day(end.on)}`]), ...(end.how === 'early' ? [`It was ${day(end.was)} before ${count(end.skips, 'skip')}`] : []), ...(fewer ? [`${fewer.count} fewer food orders a month would keep about ${rupees(fewer.keeps)}`] : [])],
});

export function told(p: Page, r: Recap): Told {
  switch (p.is) {
    case 'cover': return cover(p, r);
    case 'story': return story(p, r);
    case 'habit': return habit(p, r);
    case 'unbought': return unbought(p);
    case 'worth': return worth(p);
    case 'decide': return decide(p);
    case 'ahead': return ahead(p);
  }
}
export const plainCopy = { out: 'Take it out', putBack: 'Put it back', yes: 'Worth it', no: 'Not worth it', change: 'Change my answer', ways: 'See ways to save', done: { kept: 'You are keeping it', cancelled: 'You cancelled it' } };
