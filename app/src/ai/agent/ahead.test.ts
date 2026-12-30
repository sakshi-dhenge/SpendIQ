import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { daysAhead, type Suppose, type Then } from '../../core/ahead.ts';
import { rupees } from '../../core/format.ts';
import { categoryState, dayKey } from '../../core/money.ts';
import { moneyNow } from '../../core/moneyNow.ts';
import { DEMO_NOW, seedCategories, seedGoal, seedProfile, seedSkips, seedSpends, seedTold } from '../../core/seed.ts';
import { earlierSpends } from '../../core/seedEarlier.ts';
import type { ToolCtx } from './context.ts';
import './pretend.ts';
import type { AheadArgs } from './tools/ahead.ts';

const { newTalk } = await import('./run.ts');
const { standing } = await import('./meaning.ts');
const { aheadText, monthText } = await import('./tools/ahead.ts');
const { read: read_ } = await import('./tools/read.ts');

const read = (path: string) => JSON.parse(readFileSync(new URL(path, import.meta.url), 'utf8'));
type L = ToolCtx['l'];
const people: [string, L, Date][] = [
  ['sample', { categories: seedCategories, spends: [...earlierSpends, ...seedSpends], skips: seedSkips, wishes: [], goal: seedGoal, profile: seedProfile, told: seedTold } as unknown as L, new Date(DEMO_NOW)],
  ...['student', 'emis', 'family'].map((id) => [id, JSON.parse(read(`../../../public/people/${id}.json`).spendiq).state] as const).map(([id, l]): [string, L, Date] => [id, l, new Date(l.demoClock)]),
  ...(read('../../../sim/samples.json') as { who: string; saved: { spendiq: string } }[]).map((p) => [p.who, JSON.parse(p.saved.spendiq).state] as const).map(([who, l]): [string, L, Date] => [who, l, new Date(l.demoClock)]),
];
const [, sample, NOW] = people[0];
const ctxOf = (l: L, now: Date, heard = '') => ({ l, now, lang: 'en-IN', heard, talk: newTalk(), id: 'c1' }) as unknown as ToolCtx;
const say = (a: AheadArgs, l = sample, now = NOW, heard = '') => aheadText(a, ctxOf(l, now, heard)).text;
const plus = (now: Date, days: number) => new Date(now.getFullYear(), now.getMonth(), now.getDate() + days);
const amounts = (text: string) => [...text.matchAll(/₹([\d,]+)/g)].map((m) => Number(m[1].replace(/,/g, '')));
/** All that nothing has to be paid from: what is free, and what they keep for goals and for themselves. */
const own = (x?: Then) => x && x.free.free + x.free.goal + x.free.cushion;
const eachOne = (check: (l: L, now: Date, who: string) => void) => { for (const [who, l, now] of people) check(l, now, who); };

test('with nothing supposed, what is free is the figure on Home, for everyone', () => eachOne((l, now, who) => {
  assert.deepEqual(daysAhead(l, now).on(now)?.free, moneyNow({ ...l, told: l.told ?? [] }, now, l.choices).free, who);
}));

test('what is paid now is still paid after the pay, and only what its budget doesn’t hold is new', () => eachOne((l, now, who) => {
  for (const c of [undefined, ...l.categories]) for (const amount of [300, 3000, 20_000]) {
    const d = daysAhead(l, now, { buys: { amount, on: now, budget: c?.id } });
    if (!d.on(now)) continue;
    assert.equal(d.covered + d.fresh, amount, who);
    if (c) assert.ok(d.covered <= Math.max(0, Math.round(categoryState(c, l.spends, now).left)), who);
    for (const day of [now, ...d.pays.slice(0, 1)]) assert.ok(Math.abs(own(d.on(day))! - own(d.on(day, true))! - d.fresh) <= 1, `${who}, ${c?.id}, ${amount}`);
  }
}));

test('whenever the pay comes, a card bill and each regular payment stand once on their day', () => eachOne((l, now, who) => {
  for (const pay of [undefined, plus(now, 3), plus(now, 20), 'never'] as Suppose['pay'][]) {
    const { outs, due, ends } = daysAhead(l, now, { pay });
    const keys = outs.map((x) => `${x.is}:${x.account ?? x.u?.key ?? x.undated}:${dayKey(x.on)}`);
    assert.equal(new Set(keys).size, keys.length, who);
    assert.ok(due(ends[0]).every((x) => x.on < ends[0]), who);
  }
}));

test('money that comes counts from its day on and not before', () => eachOne((l, now, who) => {
  const [without, d] = [daysAhead(l, now), daysAhead(l, now, { gets: { amount: 5000, on: plus(now, 2) } })];
  if (!d.on(now)) return;
  assert.equal(own(d.on(plus(now, 1))), own(without.on(plus(now, 1))), who);
  assert.equal(own(d.on(plus(now, 2)))! - own(without.on(plus(now, 2)))!, 5000, who);
}));

test('without a pay nothing waits for one, and no step takes more than the bank has', () => eachOne((l, now, who) => {
  for (const amount of [900, 5000]) {
    const poor = { ...l, told: [...(l.told ?? []).filter((t) => t.kind !== 'balance'), { kind: 'balance' as const, account: 'HDFC', at: now.toISOString(), amount }] } as L;
    const text = say({ pay_on: 'never' }, poor, now, 'what should I do');
    assert.doesNotMatch(text, /before the pay on|when the pay comes|until the pay on/, who);
    const way = text.split('\n').find((x) => x.includes('what can be done'));
    if (!way?.includes('1. ')) continue;
    const steps = way.split(/; (?=\d+\. )/).filter((x) => !/doesn't fit|has no money|nothing that can't wait|put aside first/.test(x)).map((x) => x.replace(/^.*?\d+\. /, '').split('. After')[0]);
    assert.ok(steps.reduce((n, x) => n + (amounts(x)[0] ?? 0), 0) <= amount, `${who}: ${way}`);
  }
}));

test('the payments that are listed add up to the total said', () => eachOne((l, now, who) => {
  for (const days of [2, 5, 9]) {
    const m = /has to be paid \((.+?)\)\. The bank/.exec(say({ on: dayKey(plus(now, days)) }, l, now));
    if (!m) continue;
    const line = say({ on: dayKey(plus(now, days)) }, l, now).split('\n')[0];
    assert.equal(amounts(m[1]).reduce((a, b) => a + b, 0), amounts(line)[0], who);
  }
}));

test('every amount that is told is one the answer may use', () => eachOne((l, now, who) => {
  const his = standing(l, now).facts.map((f) => f.amount);
  const at = (days: number) => dayKey(plus(now, days));
  const asked: AheadArgs[] = [{}, { spend: 3000 }, { spend: 3000, what: 'phone' }, { spend: 90_000, on: at(33) }, { spend: 700, what: 'dinner', on: at(75) }, { on: at(5) }, { on: at(100) }, { pay_on: 'never' }, { pay_on: at(20), spend: 2000 }, { get: 5000, get_on: at(2), on: at(1) }, { get: 5000, get_on: at(2), spend: 4000 }, { skip: ['SIP', 'food', 'subscriptions'] }];
  for (const heard of ['', 'what should I do']) for (const a of asked) {
    const { text, facts } = aheadText(a, ctxOf(l, now, heard));
    const known = new Set([...his, ...facts!.map((f) => f.amount), a.get, a.spend]);
    assert.deepEqual(amounts(text).filter((n) => !known.has(n)), [], `${who} ${JSON.stringify(a)} ${heard}\n${text}`);
  }
  for (const a of [{}, { save: 5000, months: 3 }, { pay: 30_000, extra: 2000, months: 4 }]) {
    const { text, facts } = monthText(a, ctxOf(l, now));
    const known = new Set([...his, ...facts!.map((f) => f.amount), a.save, a.pay, a.extra]);
    assert.deepEqual(amounts(text).filter((n) => !known.has(n)), [], `${who} ${JSON.stringify(a)}\n${text}`);
  }
}));

test('a yes that rests on a pay whose day or amount moves says so in the same sentence', () => {
  const paid = sample.told!.find((t) => t.kind === 'came')!;
  const moving = { ...sample, told: [...sample.told!.filter((t) => t.kind !== 'came'), ...[['2026-10-02', 24_000], ['2026-11-12', 42_000], ['2026-12-05', 31_000]].map(([day, amount]) => ({ ...paid, at: `${day}T09:00:00`, amount }))] } as L;
  const first = say({ spend: 5000, on: '2027-01-12' }, moving).split('\n')[0];
  assert.match(first, /^VERDICT: yes, if a pay of about ₹31,000 comes by 5 Jan: ₹5,000 fits/);
  assert.doesNotMatch(say({ spend: 5000, on: '2027-01-12' }).split('\n')[0], / if /);
});

test('what nobody told stays unknown', () => {
  const silent = { ...sample, told: [] } as L;
  assert.match(say({ spend: 3000 }, silent), /^VERDICT: it can't be told, neither yes nor no/);
  const fresh = { ...sample, spends: [] } as L;
  assert.match(say({ spend: 3000, on: '2027-01-12' }, fresh), /^VERDICT: it can't be told for 12 Jan, neither yes nor no, because what a month takes isn't known/);
  assert.match(monthText({ pay: 30_000 }, ctxOf(fresh, NOW)).text, /What everyday spending takes isn't known/);
});

test('a late pay leaves the same bank for longer, and the sample stays as Home shows it', () => {
  assert.match(say({}), /₹13,731 is free to spend before the pay on 1 Jan.*\n.*₹32,730 in the bank.*₹8,460 owed on cards.*₹4,190 the budgets still need and ₹6,050 in the goal wallets/);
  assert.match(say({ spend: 800, budget: 'food' }), /₹800 fits now\. It comes out of what Food has left, so nothing is new\. ₹13,731 is still free/);
  assert.match(say({ spend: 3000, budget: 'food' }), /₹840 of it is what Food has left anyway and only ₹2,160 is new\. ₹11,571 is still free/);
  const late = daysAhead(sample, NOW, { pay: new Date(2027, 0, 6) });
  assert.equal(rupees(late.on(NOW)!.free.free), '₹7,908');
});

const SUBS = /[Ss]ubscriptions?,? (?:₹)?([\d,]+)(?! sub)/;
const readText = async (topic: string, l: L, now: Date) => (await read_.run({ topic } as never, ctxOf(l, now))).text;
const first = (text: string, find: RegExp) => { const m = find.exec(text); return m ? Number(m[1].replace(/,/g, '')) : 0; };

test('subscriptions are the same payments in all three tools, and nothing unidentified is stopped with them', async () => {
  for (const [who, l, now] of people) {
    const [all, month, stopped] = [await readText('regular', l, now), monthText({}, ctxOf(l, now)).text, say({ skip: ['subscriptions'] }, l, now)];
    const n = first(all, /RESULT: \d+ subscriptions?, ₹([\d,]+)/);
    assert.equal(first(month, SUBS), n, who);
    assert.equal(first(stopped, /leaves ₹([\d,]+) a month more/), n, who);
    for (const name of (/Not counted as subscriptions: (.+?)\. What/.exec(stopped)?.[1] ?? '').split(/, | and /).filter(Boolean)) assert.ok(!(/Supposed: .*/.exec(stopped)?.[0] ?? '').includes(name), `${who}: ${name}`);
  }
});

test('a payment is stopped by its own name, and a word that two of them have stops neither', () => {
  assert.match(say({ skip: ['HDFC Life'] }), /Supposed: HDFC Life ₹850 is stopped/);
  assert.match(say({ skip: ['my HDFC Mutual Fund SIP'] }), /Supposed: HDFC Mutual Fund ₹3,000 is stopped/);
  assert.match(say({ skip: ['hdfc insurance'] }), /Supposed: HDFC Life ₹850 is stopped/);
  const both = say({ skip: ['HDFC'] });
  assert.doesNotMatch(both, /stopped\./);
  assert.match(both, /Nothing was taken off for HDFC, because it can be HDFC Mutual Fund or HDFC Life/);
});

test('a pay late in the month is counted for one month only, and both cases are said when nobody can tell', () => {
  const came = sample.told!.find((t) => t.kind === 'came')!;
  const early = { ...sample, told: [...sample.told!, { ...came, at: '2026-12-26T08:00:00' }, { ...sample.told!.find((t) => t.kind === 'balance')!, at: '2026-12-26T08:01:00', amount: 72_730 }] } as L;
  const now = new Date('2026-12-26T09:10:00');
  assert.match(say({ spend: 50_000, on: '2027-01-03' }, early, now), /^VERDICT: it depends on the ₹40,000 that came on 26 Dec\. If that was the pay for 1 Jan already, ₹50,000 doesn't fit on 3 Jan: ₹28,233 is free, so ₹21,767 is missing\. If a pay of ₹40,000 comes on 1 Jan too, it fits, and ₹18,233 is still free/);
  assert.match(say({ spend: 5000, on: '2027-01-03' }, early, now), /^VERDICT: yes, ₹5,000 fits on 3 Jan\. ₹23,233 is still free/);
});

test('no yes before the days until the money comes are covered', () => {
  const far = say({ pay_on: 'never', get: 75_000, get_on: '2027-02-01', spend: 5000, on: '2027-02-02' });
  assert.match(far, /^VERDICT: not before a gap is covered: the bank runs out on 22 Jan, and ₹5,717 is missing until the ₹75,000 comes on 1 Feb\. With that covered, yes, ₹5,000 fits on 2 Feb/);
  assert.match(say({ pay_on: 'never', get: 75_000, get_on: '2027-02-01' }), /^RESULT: the bank runs out on 22 Jan, and ₹5,717 is missing until/);
  assert.match(far, /nothing coming in, the bank reaches until about 21 Jan/);
  assert.match(say({ pay_on: 'never', get: 5000, get_on: '2026-12-28' }), /only the ₹5,000 of 28 Dec coming in, the bank reaches until about 29 Jan/);
  eachOne((l, now, who) => {
    for (const get of [2000, 90_000]) {
      const on = plus(now, 40), d = daysAhead(l, now, { day: on, pay: 'never', gets: { amount: get, on }, buys: { amount: 100, on } });
      const gap = d.dry(on, true);
      if (!gap) continue;
      assert.ok(gap.short > 0 && gap.from < gap.until && +gap.until <= +on, who);
      // With just that much more in the bank there is none.
      const more = { ...l, told: l.told!.map((t) => (t.kind === 'balance' ? { ...t, amount: t.amount + gap.short + 1 } : t)) } as L;
      if (d.accounts.banks.length === 1) assert.equal(daysAhead(more, now, { day: on, pay: 'never', gets: { amount: get, on }, buys: { amount: 100, on } }).dry(on, true), undefined, who);
    }
  });
});

test('the amount named for a bank nobody knows is just what makes it fit, with every promise kept', () => {
  const other = { ...sample.spends.find((s) => s.source === 'sms' && s.account)!, id: 'other-bank', account: 'Canara', amount: 10, at: '2026-12-20T10:00:00' };
  const goal = { ...sample.goal, wallet: [{ id: 'w1', at: '2026-12-02T10:00:00', amount: 30_000, by: 'you' }] };
  const l = { ...sample, goal, spends: [...sample.spends, other] } as unknown as L;
  const text = say({ spend: 3000 }, l);
  assert.match(text, /^VERDICT: not for sure\. By what is known/);
  const needed = first(text, /with ₹([\d,]+) there it works/);
  const told = (amount: number) => ({ ...l, told: [...l.told!, { kind: 'balance', account: 'Canara', at: '2026-12-26T08:00:00', amount }] }) as L;
  assert.match(say({ spend: 3000 }, told(needed)), /^VERDICT: yes, .*₹0 is still free/);
  assert.match(say({ spend: 3000 }, told(needed - 1)), /^VERDICT: no/);
});

test('what they buy is one of the payments in the way through', () => {
  const poor = { ...sample, told: sample.told!.map((t) => (t.kind === 'balance' ? { ...t, amount: 1200 } : t.kind === 'bill' ? { ...t, due: '2026-12-28' } : t)) } as L;
  const [without, bought] = [say({ get: 50_000, get_on: '2026-12-30' }, poor), say({ get: 50_000, get_on: '2026-12-30', on: '2026-12-30', spend: 5000 }, poor)];
  const left = /After the payments that fit, ₹([\d,]+) is left/;
  assert.match(bought, /what they buy, ₹5,000, on 30 Dec/);
  assert.equal(first(without, left) - first(bought, left), 5000);
});

test('a budget left alone gives only its room, and nothing of it is kept for the month after', () => eachOne((l, now, who) => {
  for (const c of l.categories) {
    const [all, d] = [daysAhead(l, now), daysAhead(l, now, { skip: [c.id] })];
    if (!all.on(now) || !d.on(now)) continue;
    const { left } = categoryState(c, l.spends, now);
    const prepaid = +all.ends[0] > +new Date(now.getFullYear(), now.getMonth() + 1, 7);
    const gives = all.on(now)!.free.budgets - d.on(now)!.free.budgets;
    assert.ok(gives >= 0 && gives <= Math.max(0, left) + (prepaid ? c.limit : 0) + 1, `${who}, ${c.id}: ${gives}`);
    if (prepaid) assert.ok(gives >= c.limit - 1, `${who}, ${c.id}: ${gives}`);
  }
}));

test('an extra is monthly by its own words only', () => {
  const over = (what: string, heard: string, save?: number) => monthText({ months: 3, extra: 2500, what, ...(save && { save }) }, ctxOf(sample, NOW, heard)).text;
  for (const text of [over('moving fee', 'If I save 5000 every month and pay a moving fee of 2500, what stays over three months?', 5000), over('one-time fee', 'I save 5000 monthly, a one-time fee of 2,500 comes on top', 5000), over('fee', 'what stays every month if I pay 2500 once?')]) assert.match(text, /with the ₹2,500 paid once/);
  for (const text of [over('gym', 'I save 5000 and pay 2500 every month for a gym', 5000), over('bike EMI', 'can I take it for 2500', 5000), over('club', 'a club that costs 2,500 a month')]) assert.match(text, /with the ₹2,500 paid in each/);
});

test('the bank view says the same doubt beside what is free as ahead does', async () => {
  const lic = (at: string): L['spends'][number] => ({ id: at, at, merchant: 'LIC', amount: 2100, categoryId: 'other', source: 'sms', account: 'HDFC' });
  const l = { ...sample, spends: [...sample.spends, lic('2026-10-29T10:00:00'), lic('2026-11-29T10:00:00')] } as L;
  const doubt = /Not certain: ₹2,100 went to LIC .*? is (?:free|missing)\./;
  assert.ok(doubt.exec(say({}, l))?.[0]);
  assert.equal(doubt.exec(await readText('bank', l, NOW))?.[0], doubt.exec(say({}, l))?.[0]);
});
