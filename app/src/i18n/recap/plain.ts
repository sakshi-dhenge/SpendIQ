import { display, spokenRows } from './features.ts';
import type { BadgePage, Page, Recap } from '../../brain/recap/index.ts';
import { count, monthName, rupees } from '../../core/format.ts';
import { skipAmount } from '../skips.ts';

/** The words of the plain look. It is for checking the facts, so it is in English only and is never drawn by chance. */
const EN = 'en-IN';
export type Told = { title: string; lines: string[] };

const DAYS = ['Sundays', 'Mondays', 'Tuesdays', 'Wednesdays', 'Thursdays', 'Fridays', 'Saturdays'];
const clock = (h: number) => (h % 24 === 0 ? 'midnight' : h === 12 ? 'noon' : `${h % 12} ${h < 12 ? 'am' : 'pm'}`);
const part = (n: number) => `${Math.round(n * 100)}%`;
const names = (of: string[]) => (of.length > 1 ? `${of.slice(0, -1).join(', ')} and ${of.at(-1)}` : of.join(''));

function badge({ who, count: n, of }: BadgePage): Told {
  switch (who) {
    case 'slayer': return { title: 'The Subscription Slayer', lines: [`${count(n, 'plan')} cancelled`] };
    case 'midnight': return { title: 'The Midnight Foodie', lines: [`${n} of ${of} food orders came after 11 pm`] };
    case 'after8': return { title: 'The After-8 Foodie', lines: [`${n} of ${of} food orders came after 8 pm`] };
    case 'minimalist': return { title: 'The Minimalist', lines: [`${count(n, 'budget')}, none over its limit, and less spent than last month`] };
    case 'sayer': return { title: 'The Naysayer', lines: [`Said no ${n} times`] };
    case 'tracker': return { title: 'The Tracker', lines: [`${count(n, 'payment')} in one place`] };
  }
}

export function told(p: Page, r: Recap): Told {
  const before = monthName(new Date(r.at.getFullYear(), r.at.getMonth() - 1, 1), EN);
  switch (p.is) {
    case 'feature': {
      const d = display(p, r.at, EN);
      return { title: d.title, lines: [d.hero, ...spokenRows(d), d.line] };
    }
    case 'headline': {
      const b = p.before;
      const than = `${r.soFar ? `by ${p.till} ` : ''}${before}`;
      return { title: `${rupees(p.total)}${r.soFar ? ' so far' : ''}`, lines: [...(b ? [b.way === 'same' ? `About the same as ${than}` : `${b.percent}% ${b.way} than ${than}`] : []), count(p.count, 'payment')] };
    }
    case 'danger': return { title: `${DAYS[p.weekday]}, ${clock(p.from)} to ${clock(p.to)}`, lines: [`${p.percent}% of food and shopping money`, `${rupees(p.spent)} of ${rupees(p.of)}, in ${count(p.count, 'payment')}`] };
    case 'loyal': return { title: p.shop, lines: [`${count(p.visits, p.food ? 'order' : 'visit')}, ${rupees(p.spent)}`, `About ${rupees(p.each)} each time`] };
    case 'leak': return { title: `${rupees(p.spent)} in small payments`, lines: [`${count(p.count, 'payment')} under ${rupees(p.under)}, travel left out`, ...(p.places.length ? [`Most often ${names(p.places.map((x) => x.name))}`] : [])] };
    case 'veto': return { title: `${skipAmount(EN, p)} not spent`, lines: [`Said no ${count(p.count, 'time')}`, ...(p.cancelled.length ? [`Cancelled: ${names(p.cancelled.map((x) => x.name))}`] : [])] };
    case 'goal': return { title: `${p.goal}, ${part(p.now)}`, lines: [`From ${part(p.was)} at the start of the month`, `${rupees(p.saved)} of ${rupees(p.target)}`, [p.fromPlan ? `${rupees(p.fromPlan)} from your plan` : '', p.fromSkips ? `${rupees(p.fromSkips)} from saying no` : ''].filter(Boolean).join(', ')] };
    case 'badge': return badge(p);
  }
}
/** A page aloud, as whole sentences. */
export const aloud = (p: Page, r: Recap) => { const { title, lines } = told(p, r); return `${[title, ...lines].join('. ')}.`; };
