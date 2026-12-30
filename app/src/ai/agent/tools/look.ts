import { stopOf } from '../../../core/langs.ts';
import { drawOdd, drawRepeats } from '../../../brain/looks.ts';
import { longDate, monthName, monthShort, rupees, shortDate } from '../../../core/format.ts';
import { chargesOf } from '../../../brain/insights/look.ts';
import { repeatIs } from '../../../brain/nextMonth.ts';
import { running } from '../../../core/repeats.ts';
import { range } from '../../../core/ask.ts';
import { bookOf } from '../../../core/book.ts';
import type { Kind } from '../../../core/merchants.ts';
import { categoryState } from '../../../core/money.ts';
import { monthsOf } from '../../../core/months.ts';
import { changeOf, draw, monthsBack, REST, sameMoney, sizeOf, type By, type Drawn, type Gap, type Look, type Money, type MonthPart, type Mover, type Part, type Show } from '../../../core/screen.ts';
import { agentCopy } from '../../../i18n/agent.ts';
import { leadingText, partName, wordsFor } from '../../../i18n/screen.ts';
import { numberWord } from '../../../services/parse.ts';
import { formCopy } from '../../../i18n/forms.ts';
import { storyCopy } from '../../../i18n/story.ts';
import { categoryWords } from '../../../i18n/words.ts';
import { failed, namesIn, payeeOf, who, type Made, type Tool, type ToolCtx } from '../context.ts';
import { CHOSEN } from '../../../brain/habits.ts';
import { repeatsText } from '../facts.ts';
import { datesOf, daysOf, labelOf, which, type Filters } from '../which.ts';

/** Reads past payments. Every result begins with its amount and says which payments and which days are in it. */

export type LookArgs = Filters & {
  as: 'total' | 'split' | 'versus' | 'list' | 'rows' | 'months' | 'repeats' | 'odd' | 'forecast'; by?: By;
  than_period?: string; than_from?: string; than_to?: string; than_names?: string[]; than_budget?: string;
  order?: 'largest' | 'latest'; show?: 'count' | 'average'; top?: number;
};
const ROWS = 40;
const LISTED = 10;
const EN = 'en-IN';
const pays = (n: number) => (n === 1 ? '1 payment' : `${n} payments`);
const day = (key: string) => shortDate(new Date(`${key}T00:00:00`), EN);
const percent = (a: number, b: number) => (b ? `${Math.round((100 * a) / b)}%` : '0%');

/** The other side of a comparison. Whatever isn't said is the same on both. */
function than(a: LookArgs, of: Money, ctx: ToolCtx): 'last_month' | Money | { problem: string } {
  const other: Filters = {
    ...(a.than_period ? { period: a.than_period, from: a.than_from, to: a.than_to } : { period: 'same' }),
    names: a.than_names ?? (a.than_budget ? undefined : of.names), budget: a.than_budget ?? (a.than_names ? undefined : of.budget),
  };
  const read = which(other, ctx);
  if ('problem' in read) return read;
  const { period, span } = a.than_period ? read.of : of;
  const { names: _, budget: __, period: ___, span: ____, ...rest } = of;
  const { names, budget } = read.of;
  const money: Money = { ...rest, period, ...(span && { span }), ...(budget && { budget }), ...(names && { names }) };
  const sameThing = JSON.stringify([names, budget]) === JSON.stringify([of.names, of.budget]);
  // This month so far against all of last month is no comparison, so it is always up to the same day.
  if (sameThing && (!a.than_period || (monthsBack(of, ctx.now) === 0 && monthsBack(money, ctx.now) === 1))) return monthsBack(of, ctx.now) === undefined ? before(of, ctx.now) : 'last_month';
  return sameMoney(of, money) ? { problem: 'Both sides are the same payments. Change than_period, than_names or than_budget.' } : money;
}
/** The same number of days, just before. This week is held against last week up to the same weekday, and a weekend against the one before. */
export function before(of: Money, now: Date): Money {
  const back = monthsBack(of, now);
  if (back === 0) { const { span: _, ...rest } = of; return { ...rest, period: 'last_month' }; }
  if (back) return { ...of, period: 'this_month', span: { from: keyOf(new Date(now.getFullYear(), now.getMonth() - back - 1, 1)), to: keyOf(new Date(now.getFullYear(), now.getMonth() - back, 0)) } };
  const long = daysOf(of, now);
  const n = of.period === 'this_week' || of.period === 'last_week' || (long === 2 && datesIn(of, now)[0].getDay() === 6) ? 7 : long;
  const [from, to] = [...datesIn(of, now)].map((d) => new Date(d.getFullYear(), d.getMonth(), d.getDate() - n));
  return { ...of, period: 'this_month', span: { from: keyOf(from), to: keyOf(to) } };
}
const keyOf = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
function datesIn(of: Money, now: Date): [Date, Date] {
  const n = daysOf(of, now);
  const first = of.span ? new Date(`${of.span.from}T00:00:00`) : of.period === 'yesterday' ? new Date(now.getFullYear(), now.getMonth(), now.getDate() - 1)
    : new Date(now.getFullYear(), now.getMonth(), now.getDate() - ((now.getDay() + 6) % 7) - (of.period === 'last_week' ? 7 : 0));
  const start = of.period === 'today' && !of.span ? new Date(now.getFullYear(), now.getMonth(), now.getDate()) : first;
  return [start, new Date(start.getFullYear(), start.getMonth(), start.getDate() + n - 1)];
}

export function drawnFor(look: Look, { l, now }: ToolCtx): Drawn | undefined {
  if (look.as === 'repeats') return drawRepeats(l, now, look.only);
  if (look.as === 'odd') return drawOdd(l, now);
  // A rent day is not a spending habit. Keep named searches literal.
  if (look.as === 'split' && (look.by === 'weekday' || look.by === 'hour') && !look.of.names) {
    const skip = new Set<string>();
    for (const u of running(l.spends, now, l.choices)) {
      if (u.every !== 'month') continue;
      for (const s of chargesOf(u, l.spends)) if (s.amount === u.amount) skip.add(s.id);
    }
    if (skip.size) return draw(look, { ...l, spends: l.spends.filter(s => !skip.has(s.id)) }, now);
  }
  return draw(look, l, now);
}

/** What a total or a sum is made of, to open under it. */
export const insideOf = (d: Drawn, ctx: Pick<ToolCtx, 'l' | 'now'>): Drawn | undefined =>
  (d.as === 'total' || d.as === 'forecast' || (d.as === 'sum' && d.count) ? draw({ as: 'split', of: d.of, by: d.of.budget || d.of.names ? 'place' : 'budget' }, ctx.l, ctx.now) : undefined);

function why(gap: Gap, now: Date): string {
  if (gap === 'abroad') return 'some card payments were in another currency';
  if (gap === 'no_time') return 'some payments came without a time';
  const month = monthName(new Date(now.getFullYear(), now.getMonth() - gap.back, 1), EN);
  return gap.from ? `${month} was only seen from the ${gap.from}` : `${month} was not seen`;
}
const moreBy = (n: number, show?: Show) => (show === 'times' ? `${pays(Math.abs(n))} ${n > 0 ? 'more' : 'fewer'}` : `${rupees(Math.abs(n))} ${n > 0 ? 'more' : 'less'}`);
const sizeText = (x: { amount: number; count: number }, show?: Show) => (show === 'average' ? `${rupees(sizeOf(x, show))} a payment, ${rupees(x.amount)} in ${pays(x.count)}` : show === 'times' ? `${pays(x.count)}, ${rupees(x.amount)}` : `${rupees(x.amount)}, ${pays(x.count)}`);

/** A drawn look as the few lines the model reads. The server keeps the first five, so a list is one line. */
export function textOf(d: Drawn, ctx: ToolCtx): string {
  const { l, now } = ctx;
  const { byId } = bookOf(l.spends);
  const row = (id: string) => { const e = byId.get(id)!; return `${day(e.day)}, ${payeeOf(ctx, id)}, ${rupees(e.s.amount)}`; };
  const partOf = (p: Part | Mover, by: By | 'reason') => (p.name && p.ids[0] ? who(ctx, p.ids[0], p.name) : partName(p, by, l, namesIn(ctx)));
  if (d.as === 'repeats') return repeatsText(ctx);
  if (d.as === 'odd') {
    if (!d.found.length) return 'Nothing looks odd in the last month: no double payment, no price that rose, no bank fee, no amount far from usual.';
    const kinds = { double: 'maybe paid twice', price_up: 'price went up', fees: 'bank fee', unusual: 'far above usual', first_large: 'first payment there, and a large one' };
    return [`${pays(d.found.length)} of the last month worth a look.`, d.found.map((x) => `${x.ids[0] ? who(ctx, x.ids[0], x.name) : x.name}, ${rupees(x.amount)}, ${day(x.on)}: ${kinds[x.kind]}${x.was ? `, usually ${rupees(x.was)}` : ''}`).join('; ')].join('\n');
  }
  if (d.as === 'sum') return `${d.unit ? leadingOf(d) : rupees(d.value)}: ${d.title}. ${d.working}.`;
  const what = `${labelOf(d.of, ctx)}, ${datesOf(d.of, now)}`;
  const lines: (string | false | undefined)[] = [];
  if (d.as === 'forecast') {
    const end = longDate(new Date(now.getFullYear(), now.getMonth() + 1, 0), EN);
    lines.push(...(d.months ? [`${rupees(d.middle)}: where ${labelOf(d.of, ctx)} may stand on ${end}. Lowest ${rupees(d.low)}, highest ${rupees(d.high)}.`, `Spent so far, ${datesOf(d.of, now)}: ${rupees(d.amount)}. The rest is what went after this day of the month in ${d.months === 1 ? 'the last whole month' : `the last ${d.months} whole months`}.`]
      : [`${rupees(d.amount)}: ${what}. Too early to say where the month ends, because no whole month was seen yet.`]),
    d.due > 0 && `${rupees(d.due)} of regular charges are still due this month and are not in this.`);
  } else if (d.as === 'months') {
    const whole = d.months.filter((m) => m.whole);
    lines.push(`${rupees(d.amount)}: ${whole.length ? `a usual month of ${labelOf(d.of, ctx)}, the average of ${whole.length} whole ${whole.length === 1 ? 'month' : 'months'}` : `${what}. No whole month was seen yet`}.`,
      d.months.map((m) => `${monthShort(new Date(`${m.key}-01T00:00:00`), EN)} ${rupees(m.amount)} in ${pays(m.count)}${m.whole ? '' : m.back ? ' (only partly seen)' : ' (so far)'}`).join('; ') + '.', together(d.months, ctx.heard)?.say, monthsMove(d.months));
  } else if (d.as === 'list') {
    lines.push(`${rupees(d.amount)}: ${d.top ? `the ${d.order} ${d.ids.length} of ` : ''}${d.title ?? what}, ${pays(d.ids.length)}.`, d.ids.length > 0 && `${d.ids.slice(0, LISTED).map(row).join('; ')}${d.ids.length > LISTED ? `; and ${d.ids.length - LISTED} more` : ''}.`);
  } else if (d.as === 'versus') {
    const [a, b] = d.slices;
    const words = [a, b].map((x) => `${labelOf(x.of, ctx)}, ${datesOf(x.of, now)}`);
    // Last month is only counted up to the day this one has reached.
    if (d.than === 'last_month') { const back = monthsBack(d.of, now) ?? 0; const m = new Date(now.getFullYear(), now.getMonth() - back - 1, 1); const end = new Date(m.getFullYear(), m.getMonth() + 1, 0).getDate(); words[1] = `the month before, 1 to ${Math.min(d.till, end)} ${monthShort(m, EN)}`; }
    const [x, y] = [sizeOf(a, d.show), sizeOf(b, d.show)];
    // Asked as "October or November", the older one comes first, and its changes would be read the wrong way round.
    const older = d.than !== 'last_month' && +range(a.of.period, a.of.span, now)[1] <= +range(b.of.period, b.of.span, now)[0];
    lines.push(d.whole ? `${x === y ? 'The same' : moreBy(x - y, d.show)}: ${words[0]}, against ${words[1]}.` : `${sizeText(a, d.show)}: ${words[0]}. It can't be compared with ${words[1]}, because ${d.gap ? why(d.gap, now) : 'not all of it was seen'}.`,
      d.whole && `${words[0]}: ${sizeText(a, d.show)}. ${capital(words[1])}: ${sizeText(b, d.show)}.`,
      older && d.movers.length > 0 && `From ${datesOf(a.of, now)} to ${datesOf(b.of, now)}: ${d.movers.filter((m) => m.key !== REST && changeOf(m, d.show)).slice(0, 4).map((m) => `${partOf(m, 'reason')} went ${changeOf(m, d.show) < 0 ? 'up' : 'down'} by ${moreBy(changeOf(m, d.show), d.show).replace(/ (?:more|less|fewer)$/, '')}, from ${rupees(m.now)} to ${rupees(m.before)}`).join('; ')}.`,
      !older && d.movers.length > 0 && `What changed, ${datesOf(a.of, now)} first: ${d.movers.filter((m) => m.key !== REST && changeOf(m, d.show)).slice(0, 4).map((m) => `${partOf(m, 'reason')} ${rupees(m.now)} in ${pays(m.nowCount)}, against ${rupees(m.before)} in ${m.beforeCount}, so ${moreBy(changeOf(m, d.show), d.show)}`).join('; ')}.`);
  } else if (d.as === 'split') {
    lines.push(`${d.show ? sizeText(d, d.show) : rupees(d.amount)}: ${what}${d.show ? '' : `, ${pays(d.count)}`}, by ${d.by}${(d.by === 'weekday' || d.by === 'hour') && !d.of.names ? ', without what comes every month, such as rent' : ''}.`,
      d.count > 0 && `${d.parts.map((p) => `${partOf(p, d.by)} ${sizeText(p, d.show)}${d.show ? '' : `, ${percent(p.amount, d.amount)}`}`).join('; ')}.`,
      d.by === 'day' && d.count > 0 && daysWithout(d, ctx),
      (d.by === 'budget' || d.by === 'place') && !d.of.names && !d.of.budget && byItself(d.parts, (p) => partOf(p, d.by), ctx),
      d.by === 'budget' && d.count > 0 && largestPlaces(d.of, ctx), (d.by === 'hour' || d.by === 'weekday') && whatIn(d.parts, (p) => partOf(p, d.by), ctx),
      // The month before still has its rent in it, so the two don't stand side by side.
      !((d.by === 'hour' || d.by === 'weekday') && !d.of.names) && beside(d, ctx));
  } else {
    const each = d.count ? Math.round(d.amount / d.count) : 0;
    lines.push(d.show === 'average' ? `${rupees(each)}: an average payment, ${what}. ${pays(d.count)}, ${rupees(d.amount)} in all.` : d.show ? `${pays(d.count)}: ${what}, ${rupees(d.amount)} in all.` : `${rupees(d.amount)}: ${what}, ${pays(d.count)}.`);
    if (d.count) {
      const top = d.top && byId.get(d.top);
      lines.push([d.show !== 'average' && `${rupees(each)} a payment`, top && `the largest was ${payeeOf(ctx, d.top!)}, ${rupees(top.s.amount)}, ${day(top.day)}`].filter(Boolean).join(', ') + '.');
    }
    const chosen = d.of.names && d.count > 2 ? insideIds(d, ctx) : [];
    if (chosen.length && chosen.every((e) => e.kind && CHOSEN.includes(e.kind))) {
      const whole = monthsOf(l.spends, now, (s) => chosen.some((e) => e.key === byId.get(s.id)?.key)).filter((m) => m.whole).slice(0, 3);
      const usual = whole.length ? Math.round(whole.reduce((n, m) => n + m.spent, 0) / whole.length / 10) * 10 : 0;
      const two = Math.round((2 * d.amount) / d.count / 10) * 10;
      lines.push(usual > 0 ? `From now on, half as many keep about ${rupees(Math.round(usual / 20) * 10)} a month, and stopping altogether about ${rupees(usual)}, going by a usual month.` : `From now on, two fewer of these a month keep about ${rupees(two)}.`);
      const c = l.categories.find((x) => x.id === chosen[0].s.categoryId);
      const left = c && categoryState(c, l.spends, now).left;
      if (c && left! < 0) lines.push(`The ${categoryWords(namesIn(ctx), c).name} budget it comes out of is ${rupees(-left!)} over.`);
    }
    // What it was made of, so that nobody has to ask a second time.
    if (d.count > 1 && !(d.of.names?.length === 1)) lines.push(largestPlaces(d.of, ctx));
    if (d.of.budget && d.of.period === 'this_month' && !d.of.names && !d.of.span) { const c = l.categories.find((x) => x.id === d.of.budget); const left = c && categoryState(c, l.spends, now).left; if (c) lines.push(`The budget is ${rupees(c.limit)}: ${rupees(Math.abs(left!))} ${left! < 0 ? 'over' : 'left'}.`); }
    lines.push(beside(d, ctx));
  }
  if (d.untimed && !(d.as === 'versus' && d.gap)) lines.push(`${pays(d.untimed)} came without a time and are left out.`);
  return lines.filter(Boolean).join('\n');
}
/** What a month on month answer says, so that nobody has to subtract: each step, and the highest. */
function monthsMove(all: MonthPart[]): string | undefined {
  const seen = all.filter((m) => m.count);
  if (seen.length < 2) return undefined;
  const name = (m: MonthPart) => `${monthName(new Date(`${m.key}-01T00:00:00`), EN)}${m.back ? '' : ' so far'}`;
  const top = seen.reduce((a, b) => (b.amount > a.amount ? b : a));
  return `${seen.slice(1).map((m, i) => `${name(m)} is ${m.amount === seen[i].amount ? 'the same as' : `${moreBy(m.amount - seen[i].amount)} than`} ${name(seen[i])}`).join('; ')}. The highest is ${name(top)}, ${rupees(top.amount)}.`;
}
const SPAN = /\b(?:last|past|previous|pichh?l\w*) (\S+) (?:months?|mahin\w*)\b|(?:पिछले|मागच्या|गेल्या) (\S+) (?:महीन|महिन)/iu;
/** "In the last two months" asks for one amount, and each month alone leaves the sum to them. */
export function together(all: MonthPart[], heard: string): { say: string; amount: number } | undefined {
  const word = (SPAN.exec(heard)?.slice(1).find(Boolean) ?? '').toLowerCase();
  const n = Number(word) || numberWord(word) || 0;
  const whole = all.filter((m) => m.back).slice(-n);
  if (n < 2 || whole.length !== n) return undefined;
  const amount = whole.reduce((sum, m) => sum + m.amount, 0);
  const names = whole.map((m) => monthName(new Date(`${m.key}-01T00:00:00`), EN));
  return { amount, say: `Say this first: ${n === 2 ? names.join(' and ') : `${names[0]} to ${names.at(-1)}`} together: ${rupees(amount)}.` };
}
/** The same money by this day of the month before. */
function beside(d: Extract<Drawn, { as: 'total' | 'split' }>, ctx: ToolCtx): string | undefined {
  const { l, now } = ctx;
  const back = monthsBack(d.of, now);
  const v = d.count && back !== undefined ? draw({ as: 'versus', of: d.of, than: 'last_month' }, l, now) : undefined;
  if (v?.as !== 'versus') return undefined;
  const [a, b] = v.slices;
  const m = monthName(new Date(now.getFullYear(), now.getMonth() - back! - 1, 1), EN);
  const [grew] = a.amount > b.amount && v.movers.length > 1 ? v.movers.filter((x) => x.key !== REST && x.now > x.before).sort((x, y) => y.now - y.before - (x.now - x.before)) : [];
  return v.whole ? `${m}${v.till < 31 ? ' by the same day' : ''}: ${rupees(b.amount)}, ${pays(b.count)}. That is ${a.amount === b.amount ? 'the same' : `${moreBy(a.amount - b.amount)} now`}.${grew ? ` What grew the most: ${grew.name && grew.ids[0] ? who(ctx, grew.ids[0], grew.name) : partName(grew, 'reason', l, namesIn(ctx))}, by ${rupees(Math.round(grew.now - grew.before))}.` : ''}` : `It can't be compared with ${m}, because ${v.gap ? why(v.gap, now) : 'not all of it was seen'}.`;
}
const insideIds = (d: Extract<Drawn, { as: 'total' }>, { l, now }: ToolCtx) => { const all = draw({ as: 'list', of: d.of, order: 'latest' }, l, now); return all?.as === 'list' ? all.ids.map((id) => bookOf(l.spends).byId.get(id)!) : []; };
/** Where most of it went, by place, and how much is everything else. */
/** The largest part of a month is often rent, which is no answer to "where did my money go?" So it is named as what it is, with what they chose beside it. */
function besideRent(parts: Part[], ctx: ToolCtx) {
  const { l, now } = ctx;
  const regular = running(l.spends, now, l.choices).flatMap((u) => {
    const is = repeatIs(u, l);
    return u.every !== 'month' || is === 'plan' || is === 'other' ? [] : chargesOf(u, l.spends).map((s) => ({ s, is }));
  });
  const inPart = (p: Part) => regular.filter((x) => p.ids.includes(x.s.id));
  const chosen = parts.filter((p) => p.key !== REST).map((p) => { const own = inPart(p); return { p, amount: p.amount - own.reduce((n, x) => n + x.s.amount, 0), count: p.count - own.length }; }).sort((a, b) => b.amount - a.amount)[0];
  const [top] = parts[0] ? inPart(parts[0]).sort((a, b) => b.s.amount - a.s.amount) : [];
  return top && chosen && top.s.amount > chosen.amount ? { top, chosen } : undefined;
}
function byItself(parts: Part[], name: (p: Part) => string, ctx: ToolCtx): string | undefined {
  const found = besideRent(parts, ctx);
  if (!found) return undefined;
  const { top, chosen } = found;
  return `${rupees(top.s.amount)} to ${payeeOf(ctx, top.s.id)} goes every month, the same amount${top.is === 'person' || top.is === 'rent' ? ', so it looks like rent' : ''}. Say that in a few words, and then the largest they choose themselves: ${name(chosen.p)}, ${rupees(chosen.amount)} in ${pays(chosen.count)}.`;
}
function largestPlaces(of: Money, ctx: ToolCtx): string | undefined {
  const by = draw({ as: 'split', of, by: 'place' }, ctx.l, ctx.now);
  if (by?.as !== 'split' || by.parts.length < 2) return undefined;
  const top = by.parts.filter((p) => p.key !== REST).slice(0, 4);
  const rest = by.amount - top.reduce((n, p) => n + p.amount, 0);
  // "Food" is delivery and eating out, which people ask about apart.
  const kinds = new Map<Kind, { amount: number; count: number }>();
  for (const e of by.parts.flatMap((p) => p.ids).map((id) => bookOf(ctx.l.spends).byId.get(id)!)) { const k = kinds.get(e.kind ?? 'local') ?? { amount: 0, count: 0 }; k.amount += e.s.amount; k.count++; kinds.set(e.kind ?? 'local', k); }
  const sorts = of.budget && kinds.size > 1 ? ` By kind: ${[...kinds].sort((a, b) => b[1].amount - a[1].amount).map(([kind, k]) => `${partName({ key: kind, name: '', kind, amount: 0, count: 0, ids: [] }, 'reason', ctx.l, namesIn(ctx)).toLowerCase()} ${rupees(k.amount)} in ${pays(k.count)}`).join('; ')}.` : '';
  return `The places that got the most of it: ${top.map((p) => `${p.name && p.ids[0] ? who(ctx, p.ids[0], p.name) : p.name} ${rupees(p.amount)} in ${p.count}`).join('; ')}${rest > 0 ? `; everywhere else ${rupees(rest)}` : ''}.${sorts}`;
}
/** The days so far on which nothing was paid, which nobody can tell from the ones that were. */
function daysWithout(d: Extract<Drawn, { as: 'split' }>, ctx: ToolCtx): string | undefined {
  const [from, end] = range(d.of.period, d.of.span, ctx.now);
  const { byId } = bookOf(ctx.l.spends);
  const paid = new Set(d.parts.flatMap((p) => p.ids).map((id) => byId.get(id)!.day));
  const none: string[] = [];
  let days = 0;
  for (let x = from; x < end && x <= ctx.now && days < 31; x = new Date(x.getFullYear(), x.getMonth(), x.getDate() + 1)) { days++; if (!paid.has(keyOf(x))) none.push(day(keyOf(x))); }
  return days < 2 ? undefined : none.length ? `Paid on ${days - none.length} of ${days} days. Nothing was paid on ${none.length} of ${days} days: ${none.join(', ')}.` : 'Something was paid on every day.';
}
/** What went in the part of the day or week that took the most, by what it was for. */
function whatIn(parts: Part[], name: (p: Part) => string, ctx: ToolCtx): string | undefined {
  const [top] = [...parts].sort((a, b) => b.amount - a.amount);
  if (!top || top.ids.length < 2) return undefined;
  const { byId } = bookOf(ctx.l.spends);
  const rows = top.ids.flatMap((id) => byId.get(id) ?? []).sort((a, b) => b.s.amount - a.s.amount);
  const chosen = rows.filter((e) => e.kind && CHOSEN.includes(e.kind));
  const list = (all: typeof rows) => all.slice(0, 3).map((e) => `${payeeOf(ctx, e.s.id)} ${rupees(e.s.amount)} on ${day(e.day)}`).join('; ');
  return `Largest in ${name(top)}: ${list(rows)}.${chosen.length ? ` Of these they chose themselves: ${list(chosen)}.` : ''}`;
}
const leadingOf = (d: Extract<Drawn, { as: 'sum' }>) => `${Math.round(d.value * 10) / 10}${d.unit === 'percent' ? '%' : ''}`;
const capital = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

/** This month first, because it is the one they can still change, and then the ones before it. */
function monthsSay({ of, months }: Extract<Drawn, { as: 'months' }>, { l, now, lang }: ToolCtx): string | undefined {
  const last = months.at(-1);
  const before = months.filter((m) => m.back && m.count).slice(-2);
  if (!last || last.back || !last.count || !before.length) return undefined;
  const { span: _, ...rest } = of;
  const total = draw({ as: 'total', of: { ...rest, period: 'this_month' } }, l, now);
  return total && `**${rupees(last.amount)}** ${wordsFor(total, l, now, lang).lead}${stopOf(lang)} ${formCopy[lang].monthsWere(before.map((m) => ({ name: monthName(new Date(`${m.key}-01T00:00:00`), lang), amount: rupees(m.amount) })))}`;
}

/** Makes the card and the text of a look. The phone's own first look goes through it too. */
export function lookCard(look: Look, drawn: Drawn, ctx: ToolCtx, notes: string[] = []): Made {
  const inside = insideOf(drawn, ctx);
  const { lead, note } = wordsFor(drawn, ctx.l, ctx.now, ctx.lang);
  const rent = drawn.as === 'split' && drawn.by === 'budget' && !drawn.show && !drawn.of.names && !drawn.of.budget ? besideRent(drawn.parts, ctx) : undefined;
  const said = rent && drawn.as === 'split' ? storyCopy[ctx.lang].where(partName(rent.chosen.p, 'budget', ctx.l, ctx.lang), rent.chosen.amount, [], true, rent.top.s.amount) : note;
  const months = drawn.as === 'months' && !/\bmost\b|\bleast\b|\bhighest\b|\blowest\b|\bsabse\b|\busual\w*|\baverage\b|सबसे|सर्वात|सगळ्यात/i.test(ctx.heard) ? monthsSay(drawn, ctx) : undefined;
  const own = months ?? (drawn.as === 'odd' ? note : `**${leadingText(drawn, ctx.lang)}** ${drawn.as === 'sum' ? drawn.title : lead}${stopOf(ctx.lang)} ${said}`.trim());
  const [first, ...more] = textOf(drawn, ctx).split('\n');
  return { text: [first, ...notes, coverage(drawn, ctx), ...more].filter(Boolean).join('\n'), card: { id: ctx.id, is: 'look', look, drawn, ...(inside && { inside }) }, say: own };
}
/** Said only when a stretch began before the payments we have. */
function coverage(d: Drawn, { l, now }: ToolCtx): string {
  if (d.as === 'months' || d.as === 'forecast' || d.as === 'versus' || d.as === 'repeats' || d.as === 'odd') return '';
  const back = monthsBack(d.of, now) ?? (d.of.span ? (now.getFullYear() - Number(d.of.span.from.slice(0, 4))) * 12 + now.getMonth() + 1 - Number(d.of.span.from.slice(5, 7)) : 0);
  const months = monthsOf(l.spends, now);
  if (back >= months.length) return `Payments are only known from ${monthName(new Date(now.getFullYear(), now.getMonth() - months.length + 1, 1), EN)}.`;
  const from = months[back]?.from;
  return from && from > 4 && back === months.length - 1 ? `That month was only seen from the ${from}.` : '';
}

/** Numbered payments to pick from. Only what the answer picks is shown. */
function rows(a: LookArgs, of: Money, ctx: ToolCtx, notes: string[]): Made {
  const d = draw({ as: 'list', of, order: a.order ?? 'latest' }, ctx.l, ctx.now)!;
  const all = d.as === 'list' ? d.ids : [];
  const ids = all.slice(0, Math.min(a.top ?? ROWS, ROWS));
  const { byId } = bookOf(ctx.l.spends);
  const line = (id: string, n: number) => {
    const e = byId.get(id)!;
    const at = new Date(e.ts);
    const time = e.part === 'no_time' ? '' : ` ${at.getHours()}:${String(at.getMinutes()).padStart(2, '0')}`;
    return `${n} | ${day(e.day)}${time} | ${payeeOf(ctx, id)} | ${rupees(e.s.amount)}`;
  };
  return { text: [`Rows of ${labelOf(of, ctx)}, ${datesOf(of, ctx.now)}: ${ids.length} of ${pays(all.length)}. Name the ones that answer it in pick.`, ...notes, ...ids.map(line)].join('\n'), rows: ids };
}

export const look: Tool = {
  working: (a: LookArgs, lang) => {
    const say = agentCopy[lang].working;
    return a.as === 'versus' ? say.compare : a.as === 'repeats' ? say.repeats : a.as === 'odd' ? say.odd : a.as === 'forecast' ? say.forecast : a.names?.length ? say.lookAt(a.names.slice(0, 2)) : say.look;
  },
  async run(a: LookArgs, ctx) {
    if (a.as === 'repeats' || a.as === 'odd') { const l: Look = { as: a.as }; return lookCard(l, drawnFor(l, ctx)!, ctx); }
    const read = which(a, ctx);
    if ('problem' in read) return failed(read.problem);
    const { of, notes } = read;
    if (a.as === 'rows') return rows(a, of, ctx, notes);
    const show = a.show && { show: a.show === 'count' ? ('times' as const) : a.show };
    let l: Look;
    if (a.as === 'versus') {
      const other = than(a, of, ctx);
      if (typeof other === 'object' && 'problem' in other) return failed(other.problem);
      l = { as: 'versus', of, than: other, ...show };
    } else if (a.as === 'split') l = { as: 'split', of, by: a.by ?? (of.budget || of.names ? 'place' : 'budget'), ...show };
    else if (a.as === 'list') l = { as: 'list', of, order: a.order ?? 'latest', ...(a.top && { top: a.top }) };
    else if (a.as === 'months' || a.as === 'forecast') l = { as: a.as, of };
    else l = { as: 'total', of, ...show };
    const drawn = drawnFor(l, ctx);
    return drawn ? lookCard(l, drawn, ctx, notes) : failed('That stretch has no month before it to stand beside. Give than_period.');
  },
};
