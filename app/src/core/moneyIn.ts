import type { BillKind, Noticed, Tell } from './about.ts';
import { MONEY, moneyText, paidAt, paymentFromMessage, type Message } from './bankMessages.ts';
import { knownPayee, placeFor } from './merchants.ts';
import { dayKey } from './money.ts';
import { mustPay, upcoming } from './repeats.ts';
import { plain } from './subscriptions.ts';
import type { Spend } from './types.ts';

/** Money that came in and could be pay. It is never a Spend. `sender` is empty when the bank names no company. */
export type Credit = { at: string; amount: number; sender: string; salary: boolean };

type Bill = Extract<Tell, { key: 'bill' }>;
/** `events` is how many messages agree with the value, and `dates` are their days, oldest first. */
export type FromMessages = Noticed & { dates: string[] };
/**
 * A fixed sum to the same payee every month. We don't know what it is for, so this is not a `Noticed` and `notice()`
 * won't take it. Ask "₹12,000 to Ramesh every month. Is this rent?" and store `ifYes` with `tell()` only after a yes.
 */
export type RentQuestion = { payee: string; ifYes: Bill; events: number; dates: string[] };
export type MoneyNoticed = { noticed: FromMessages[]; isThisRent: RentQuestion[] };

const DAY = 86_400_000;
const IN = '(?:credited|deposited|received)';
const CREDITS = [
  new RegExp(`${MONEY}(?:(?!rs[.\\s\\d]|inr|₹)[^;\\n]){0,40}?\\b${IN}\\b`),
  new RegExp(`\\b(?:${IN}|credit of|sal(?:ary)?[ -]?cr(?:edit)?)\\b[\\s:-]*(?:with |for |by |of )?${MONEY}`),
];
const NOT_PAY = [
  /\bdebited\b|\bdeducted\b|\bwithdrawn\b|\b(?:will|shall|to|yet to) be (?:credited|deposited)/,
  // Friends pay back by UPI.
  /\bupi\b|\bvpa\b|\S@\S/,
  /\bcredit card\b|\bcash ?back\b|\brewards?\b|\binterest\b|\bint\.? ?(?:pd|paid|cr)\b|\brevers|\bfd\b|\brd\b|\b(?:fixed|recurring|term) deposit|\bmatur|\bredemption|\bredeem|\bdividend/,
  /\bloan\b|\badvance\b|\bdisburs|\bbonus\b|\breimburs|\barrears?\b|\bclaim\b|\bgratuity\b|\bmutual fund|\bsecurities\b|\bbroking\b|\bclearing corp|\binsurance\b|\btax\b/,
];
/** "Your Salary Account is credited" names the account, not the money. */
const SALARY_ACCOUNT = /\bsalary (?:savings? )?(?:a\/?c|acct|account|customer)\b/g;
const SALARY = /\bsalary\b|\bsal\b|\bpayroll\b|\bwages\b|\bstipend\b/;
const TRANSFER_IN = /\b(?:neft|imps|rtgs|n?ach)\b/;
const COMPANY = /\b(?:pvt|private|ltd|limited|llp|inc|corp|corporation|technolog\w*|tech|infotech|software|solutions?|services|systems|consult\w*|labs|enterprises|industries|hospital|university|foundation)\b/;

/** A credit that could be a salary: the bank says so, or a company sent it by bank transfer. */
export function creditFromMessage(message: Message): Credit | undefined {
  const text = moneyText(message);
  const line = text?.replace(/\s+/g, ' ').toLowerCase().replace(SALARY_ACCOUNT, 'account');
  if (!text || !line || NOT_PAY.some((p) => p.test(line))) return undefined;
  const found = CREDITS.map((p) => p.exec(line)).find(Boolean);
  const amount = found ? Math.round(Number(found[1].replace(/,/g, ''))) : 0;
  if (!amount) return undefined;
  const parts = line.split(/[-/*:;,.()]|\b(?:from|by|for|through|via|on|with|in|to)\b/);
  const sender = TRANSFER_IN.test(line) ? plain(parts.find((p) => COMPANY.test(p) && !/\d/.test(p)) ?? '') : '';
  const salary = SALARY.test(line);
  return salary || sender ? { at: paidAt(text, message.at), amount, sender, salary } : undefined;
}

const dayOf = (at: string) => new Date(`${at.slice(0, 10)}T00:00:00`);
const daysApart = (a: string, b: string) => Math.round((dayOf(b).getTime() - dayOf(a).getTime()) / DAY);
const isWeekend = (d: Date) => d.getDay() === 0 || d.getDay() === 6;
/** The nearest working day in one direction, which is `d` itself on a working day. */
function working(d: Date, way: 1 | -1): Date {
  const day = new Date(d);
  while (isWeekend(day)) day.setDate(day.getDate() + way);
  return day;
}

type Payday = number | 'last';
/** 3 when the money came exactly on that payday, 0 when it doesn't fit. A weekend moves pay earlier (2) more often than later (1). */
function fit(at: string, payday: Payday): number {
  const paid = dayOf(at);
  const is = (d: Date) => d.getTime() === paid.getTime();
  const end = new Date(paid.getFullYear(), paid.getMonth() + 1, 0);
  if (payday === 'last') return is(end) || is(working(end, -1)) ? 3 : 0;
  if (paid.getDate() === payday) return 3;
  // Pay for the 1st can come on the last Friday of the month before.
  const moved = [0, 1].map((m) => new Date(paid.getFullYear(), paid.getMonth() + m, payday)).filter((due) => due.getDate() === payday && isWeekend(due));
  return moved.some((due) => is(working(due, -1))) ? 2 : moved.some((due) => is(working(due, 1))) ? 1 : 0;
}

/** The payday most credits agree with. "Last working day" wins a tie, because the 30th doesn't exist in February. */
function paydayFrom(credits: Credit[]): { payday: Payday; agree: Credit[] } {
  const days: Payday[] = ['last', ...Array.from({ length: 31 }, (_, i) => i + 1)];
  return days
    .map((payday) => {
      const agree = credits.filter((c) => fit(c.at, payday));
      return { payday, agree, score: agree.length * 100 + agree.reduce((n, c) => n + fit(c.at, payday), 0) };
    })
    .reduce((a, b) => (b.score > a.score ? b : a));
}

function groupBy<T>(xs: T[], key: (x: T) => string): [string, T[]][] {
  const out = new Map<string, T[]>();
  for (const x of xs) out.set(key(x), [...(out.get(key(x)) ?? []), x]);
  return [...out];
}

const near = (a: number, b: number, share: number) => Math.abs(a - b) <= Math.max(a, b) * share;
/** Grows with each message that agrees and stays below 1, which is kept for what the person says. */
const sureFrom = (agree: number, all: number) => (agree + 1) / (all + 2);
const evidence = (days: string[]) => ({ events: days.length, dates: days.map((d) => d.slice(0, 10)).sort() });

/** One credit a month. A second one close by is the same pay announced twice, or an extra, so the larger stays. */
function monthly(credits: Credit[]): Credit[] {
  const out: Credit[] = [];
  for (const c of [...credits].sort((a, b) => a.at.localeCompare(b.at))) {
    const last = out.at(-1);
    if (!last || daysApart(last.at, c.at) > 10) out.push(c);
    else if (c.amount > last.amount) out[out.length - 1] = c;
  }
  return out;
}
const gaps = (cs: Credit[]) => cs.slice(1).map((c, i) => daysApart(cs[i].at, c.at));

/** Without the word salary: the same company, near the same day, a similar sum, in at least two months running. */
function regular(credits: Credit[]): Credit[] | undefined {
  // Banks cut long names at different lengths.
  const bySender = groupBy(credits.filter((c) => c.sender), (c) => c.sender.replace(/ /g, '').slice(0, 10));
  return bySender.map(([, cs]) => monthly(cs))
    .filter((cs) => cs.length >= 2 && gaps(cs).every((g) => g <= 40) && cs.every((c) => near(c.amount, cs[0].amount, 0.2)) && paydayFrom(cs).agree.length === cs.length)
    .sort((a, b) => b.at(-1)!.amount - a.at(-1)!.amount)[0];
}

/** Pay that stopped more than this many days ago is an old job. */
const STILL_PAID_DAYS = 45;

function payIn(credits: Credit[], now: Date): FromMessages[] {
  const named = monthly(credits.filter((c) => c.salary));
  const pays = named.length ? named : regular(credits) ?? [];
  // Two pays within a month mean two jobs or fortnightly pay, and we can't tell which one to plan by.
  if (!pays.length || gaps(pays).some((g) => g < 20) || daysApart(pays.at(-1)!.at, dayKey(now)) > STILL_PAID_DAYS) return [];
  const out: FromMessages[] = [];
  const { payday, agree } = paydayFrom(pays);
  if (agree.length * 2 > pays.length) out.push({ key: 'payday', value: payday, outOf: pays.length, sure: sureFrom(agree.length, pays.length), ...evidence(agree.map((c) => c.at)) });
  // The usual sum, and the newest one when no two agree, since that may be a raise.
  const alike = [...pays].reverse().map((p) => ({ p, like: pays.filter((c) => near(c.amount, p.amount, 0.05)) })).reduce((a, b) => (b.like.length > a.like.length ? b : a));
  out.push({ key: 'pay', value: alike.p.amount, outOf: pays.length, sure: sureFrom(alike.like.length, pays.length), ...evidence(alike.like.map((c) => c.at)) });
  return out;
}

/** The bank's own word for the payment, which is enough by itself. */
const SAID: [BillKind, RegExp][] = [
  ['rent', /\brent\b(?! a\b)/],
  ['emi', /\bemi\b/],
  ['sip', /\bsip\b/],
];
/** Kinds of payee that also take one-off or yearly payments, so they need to repeat every month. */
const PAYEE: [BillKind, RegExp][] = [
  ['emi', /\bloans?\b|\bfinance\b|\bfinserv\b|\bfincorp\b/],
  ['insurance', /\binsurance\b|\bassurance\b|\blic\b/],
  ['sip', /\bmutual funds?\b|\bclearing corp/],
  ['family', /^(?:mom|mummy|mother|maa|amma|aai|dad|daddy|papa|baba|appa|father|parents|family)$/],
];
const VEHICLE_RENT = /\b(?:car|bike|cab|scooter|vehicle) (?:on )?rent\b/;
const kindBy = (list: [BillKind, RegExp][], text: string) => (VEHICLE_RENT.test(text) ? undefined : list.find(([, p]) => p.test(text))?.[0]);

type Paid = { spend: Spend; said?: BillKind; byCard: boolean };
type Found = { kind: BillKind; amount: number; day: number; paid: Paid[] };
/** Smaller monthly sums are milk, newspapers and classes. Being above it is never the reason we ask. */
const RENT_ASK_FROM = 2000;
const latest = (paid: Paid[]) => paid.reduce((a, b) => (b.spend.at > a.spend.at ? b : a)).spend.at;

function billsIn(paid: Paid[], now: Date): MoneyNoticed {
  const found: Found[] = [];
  const isThisRent: RentQuestion[] = [];
  const used = new Set<Paid>();
  for (const u of upcoming(paid.map((p) => p.spend), now)) {
    if (u.every !== 'month') continue;
    const mine = paid.filter((p) => plain(p.spend.merchant) === plain(u.merchant) && near(p.spend.amount, u.amount, 0.03));
    const said = mine.find((p) => p.said)?.said;
    const purpose = mine[0] && placeFor(mine[0].spend)?.kind;
    const kind = said ?? (purpose === 'loan' ? 'emi' : purpose === 'insurance' ? 'insurance' : kindBy(PAYEE, plain(u.merchant)));
    // One mandate charge may be a yearly premium.
    if (!said && mine.length < 2) continue;
    if (kind) {
      mine.forEach((p) => used.add(p));
      found.push({ kind, amount: u.amount, day: u.on.getDate(), paid: mine });
    } else if (!u.service && !mustPay(u) && !knownPayee(u.merchant) && u.amount >= RENT_ASK_FROM && !mine.some((p) => p.byCard || p.spend.repeats)) {
      isThisRent.push({ payee: u.merchant, ifYes: { key: 'bill', subject: 'rent', value: { amount: u.amount, day: u.on.getDate() } }, ...evidence(mine.map((p) => p.spend.at)) });
    }
  }
  // Named by the bank, but seen too few times to be a plan yet. An older sum to the same payee was replaced by the newer one.
  const rest = paid.filter((p) => p.said && !used.has(p));
  for (const [, mine] of groupBy(rest, (p) => `${p.said}:${plain(p.spend.merchant)}`)) {
    const last = latest(mine);
    if (daysApart(last, dayKey(now)) > 40) continue;
    for (const p of mine.filter((x) => daysApart(x.spend.at, last) < 20)) {
      if (found.some((f) => f.kind === p.said && f.paid.some((x) => x.spend.merchant === p.spend.merchant) && latest(f.paid) > p.spend.at)) continue;
      const same = mine.filter((x) => near(x.spend.amount, p.spend.amount, 0.03) && (x === p || daysApart(x.spend.at, last) >= 20));
      found.push({ kind: p.said!, amount: p.spend.amount, day: dayOf(p.spend.at).getDate(), paid: same });
    }
  }

  const noticed = groupBy(found, (f) => f.kind).map(([kind, all]): FromMessages => {
    // Two loans are both owed. Two rents mean they moved, so the newer one counts.
    const fs = kind === 'rent' ? [all.reduce((a, b) => (latest(b.paid) > latest(a.paid) ? b : a))] : all;
    const days = fs.flatMap((f) => f.paid.map((p) => p.spend.at));
    const amount = fs.reduce((n, f) => n + f.amount, 0);
    return { key: 'bill', subject: kind, value: { amount, ...(fs.length === 1 && { day: fs[0].day }) }, sure: sureFrom(days.length, days.length), ...evidence(days) };
  });
  const hasRent = found.some((f) => f.kind === 'rent');
  return { noticed, isThisRent: hasRent ? [] : isThisRent.sort((a, b) => b.ifYes.value.amount - a.ifYes.value.amount) };
}

/**
 * Payday, pay and monthly bills that the messages of the first read point to. Every one is for asking "is this right?",
 * and none is stored here. No message text is in the result.
 */
export function noticeMoney(messages: Message[], now: Date): MoneyNoticed {
  const past = messages.filter((m) => m.at <= now.getTime());
  const credits = past.flatMap((m) => creditFromMessage(m) ?? []);
  const paid: Paid[] = [];
  const seen = new Set<string>();
  for (const m of past) {
    const { spend, moved } = paymentFromMessage(m) ?? {};
    // An investment is a monthly bill to plan for. Money moved in any other way isn't.
    if (!spend || moved || seen.has(spend.ref ?? spend.id)) continue;
    seen.add(spend.ref ?? spend.id);
    const text = plain(moneyText(m) ?? '');
    const byCard = /\bcard\b/.test(text);
    const word = kindBy(SAID, text);
    const kind = placeFor(spend)?.kind;
    const said = word === 'sip' && kind !== 'invest' || word === 'emi' && kind !== 'loan' ? undefined : word;
    // On a card purchase "EMI" is an offer to split it.
    paid.push({ spend, said: byCard && said === 'emi' ? undefined : said, byCard });
  }
  const bills = billsIn(paid, now);
  return { ...bills, noticed: [...payIn(credits, now), ...bills.noticed] };
}
