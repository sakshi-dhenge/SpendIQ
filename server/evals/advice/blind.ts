/**
 * Two sets of questions written by models that never saw this code (blind/astra and blind/opus): 22 invented people, their payments, and what
 * a right answer has to say, worked out by their own scripts. Here each person becomes what the app would have read from their messages.
 */
import { readdirSync, readFileSync } from 'node:fs';
import type { World } from '../../../app/src/ai/agent/context.ts';
import { seedCategories, seedProfile } from '../../../app/src/core/seed.ts';
import type { Goal, Lang, Spend, Told } from '../../../app/src/core/types.ts';
import type { Case } from './cases.ts';

type Turn = { say: string; must: string; mustNot?: string; why?: string };
type Person = {
  id: string; about: string; now: string; monthlyPay?: number | null;
  pay?: { at: string; amount: number; bank: string }[]; balances?: { bank: string; at: string; amount: number }[];
  bills?: { card: string; told: string; amount: number; due: string; minimum?: number; paidOn?: string | null }[];
  payments: { at: string; to: string; budget: string; amount: number; from: string; card?: boolean }[];
  budgets?: Record<string, number> | null; goal?: { name: string; target: number; by: string; saved: number } | null;
  talks: { id: string; lang: string; turns: Turn[] }[];
};
const SHORT: Record<string, string> = { 'State Bank of India': 'SBI', 'Punjab National Bank': 'PNB', 'Kotak Mahindra Bank': 'Kotak', 'Union Bank of India': 'Union Bank', 'Indian Bank': 'Indian Bank', 'Bank of Baroda': 'Bank of Baroda', 'Bank of Maharashtra': 'Bank of Maharashtra' };
const bank = (name: string) => SHORT[name] ?? name.replace(/ Bank$/, '');
/** Cards as the app keeps them: the bank and two digits. "SBI Card" is that company's own name. */
const card = (name: string) => `${name === 'SBI Card' ? name : name.split(' ')[0]} ${10 + (name.length % 80)}`;
const LANG: Record<string, Lang> = { en: 'en-IN', hinglish: 'en-IN', hi: 'hi-IN', mr: 'mr-IN', ta: 'ta-IN', te: 'te-IN', kn: 'kn-IN', bn: 'bn-IN' } as Record<string, Lang>;
const day = (iso: string) => iso.slice(0, 10);

function worldOf(p: Person): World {
  // The bank's message about paying a card's bill is no payment to a shop, and the app keeps it apart.
  const repaid = (x: Person['payments'][number]) => /\b(?:bill payment|card (?:bill|payment|repayment|settlement)|bill paid)\b/i.test(x.to) && (p.bills ?? []).some((b) => b.amount === x.amount);
  const spends: Spend[] = p.payments.filter((x) => x.amount > 0 && !repaid(x)).map((x, i) => ({
    id: `${p.id}-${i}`, at: x.at, merchant: /^atm\b/i.test(x.to) ? 'ATM cash' : x.to, categoryId: x.budget, amount: x.amount, source: 'sms' as const, account: x.card ? card(x.from) : bank(x.from), ...(x.card && { card: true as const }),
  }));
  for (const back of p.payments.filter((x) => x.amount < 0)) {
    const shop = back.to.replace(/ refund$/i, '');
    const s = spends.filter((x) => x.merchant === shop && x.at <= back.at && x.amount >= -back.amount).at(-1);
    if (s) { s.amount += back.amount; s.refunded = { amount: -back.amount, ids: [`${s.id}-back`] }; }
  }
  const told: Told[] = [
    ...(p.pay ?? []).map((x): Told => ({ kind: 'came', account: bank(x.bank), at: x.at, amount: x.amount, pay: 'said' })),
    ...(p.balances ?? []).map((x): Told => ({ kind: 'balance', account: bank(x.bank), at: x.at, amount: x.amount })),
    ...p.payments.filter(repaid).map((x): Told => ({ kind: 'bill paid', account: bank(x.from), at: x.at, amount: x.amount })),
    ...(p.bills ?? []).flatMap((x): Told[] => [
      { kind: 'bill', account: card(x.card), at: x.told, amount: x.amount, due: x.due, ...(x.minimum && { least: x.minimum }) },
      ...(x.paidOn ? [{ kind: 'paid', account: card(x.card), at: x.paidOn.length > 10 ? x.paidOn : `${x.paidOn}T12:00:00`, amount: x.amount } as Told] : []),
    ]),
  ].sort((a, b) => a.at.localeCompare(b.at));
  const from = '2026-11-01';
  const g = p.goal;
  const goal = (g ? { id: `goal-${p.id}`, name: g.name, target: g.target, startedOn: from, planDays: Math.round((Date.parse(day(g.by)) - Date.parse(from)) / 86_400_000), wallet: g.saved ? [{ id: 'had', at: `${from}T10:00:00`, amount: g.saved, by: 'had' }] : [] } : { name: '', target: 0, startedOn: from, planDays: 0 }) as unknown as Goal;
  const categories = seedCategories.filter((c) => p.budgets?.[c.id]).map((c) => ({ ...c, limit: p.budgets![c.id], goal: { kind: 'limit' as const } }));
  return { categories, spends: spends.sort((a, b) => a.at.localeCompare(b.at)), skips: [], wishes: [], goal, otherGoals: [], profile: { ...seedProfile, monthlyPay: p.monthlyPay ?? 0, rent: undefined }, told, watches: [] } as unknown as World;
}

const ABOUT: Record<string, string> = { salaried: 'The sample month: paid ₹40,000 on the 1st, one card bill open, a Goa trip to save for', student: 'A student living on what comes from home', emis: 'Paid ₹42,000, with three loans and a card bill larger than what is easy to pay', family: 'A family with rent, school fees to save for and more than one card' };
const folder = new URL('./blind/', import.meta.url);
/** What strangers would type about the four people of the live demo, whose month is the app's own. */
const demo = readdirSync(new URL('demo/', folder)).filter((f) => f.endsWith('.json')).map((f) => ({ by: `demo-${f.split('-')[0]}`, p: JSON.parse(readFileSync(new URL(`demo/${f}`, folder), 'utf8')) as Pick<Person, 'talks'> & { who: Case['who'] } }));
const people = ['astra', 'opus'].flatMap((by) => readdirSync(new URL(`${by}/`, folder)).filter((f) => f.endsWith('.json')).map((f) => ({ by, p: JSON.parse(readFileSync(new URL(`${by}/${f}`, folder), 'utf8')) as Person })));
export const BLIND_PEOPLE: Record<string, World> = Object.fromEntries(people.map(({ by, p }) => [`${by}-${p.id}`, worldOf(p)]));
export const BLIND_AT: Record<string, string> = Object.fromEntries(people.map(({ by, p }) => [`${by}-${p.id}`, p.now]));
/** What a right answer has to say, by the conversation and the turn, and who the person is. For the judge alone. */
export const MUST: Record<string, { about: string; turns: Turn[] }> = Object.fromEntries([...people, ...demo.map(({ by, p }) => ({ by, p: { ...p, about: ABOUT[p.who] ?? p.who } }))].flatMap(({ by, p }) => p.talks.map((t) => [`blind-${by}-${t.id}`, { about: p.about, turns: t.turns }])));
export const BLIND: Case[] = people.flatMap(({ by, p }) => p.talks.map((t): Case => ({ id: `blind-${by}-${t.id}`, who: `${by}-${p.id}`, lang: LANG[t.lang] ?? 'en-IN', turns: t.turns.map((x) => [x.say]), rubric: p.about, blind: true })))
  .concat(demo.flatMap(({ by, p }) => p.talks.map((t): Case => ({ id: `blind-${by}-${t.id}`, who: p.who, lang: LANG[t.lang] ?? 'en-IN', turns: t.turns.map((x) => [x.say]), rubric: ABOUT[p.who] ?? p.who, blind: true }))));
