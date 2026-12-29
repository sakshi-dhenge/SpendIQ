import { cardNamed } from './cardNames.ts';
import { accountIn, bankFrom, bankOf, byMail, isCard } from './banks.ts';
import { arrivalFromMessage, clean, foreignPurchase, MONEY, paidAt, printedTime, paymentFromMessage, refIn, type Message } from './bankMessages.ts';
import { dayKey } from './money.ts';
import { paidOf } from './share.ts';
import type { Spend, Told } from './types.ts';

/**
 * What is in the bank and what is on the card. Banks say it at the end of their messages, so it costs the person nothing.
 * A balance is only true for the moment it was told. Every payment after it is taken off here, and the screen says so.
 */

const N = String.raw`(-?\d[\d,]*(?:\.\d{1,2})?)(?![\dx*,])`;
const RS = String.raw`(?:(?:rs|inr|₹)\s*[.:]?\s*)`;
const LIMIT = new RegExp(String.raw`\b(?:avl|avbl|avail(?:able)?)\.?\s*(?:credit\s*)?(?:limit|lmt)\b\*?\s*(?:on your card\s*)?(?:is\b|of\b)?\s*(?:[:=]|-(?!\d))?\s*${RS}?${N}`);
const AS_ON = /\b(?:avl|avbl|avail(?:able)?)\.? bal(?:ance)?(?: in [^;]{1,40}?)? as on (?:yesterday:\s*)?(\d{1,2}[-/](?:[a-z]{3}|\d{1,2})[-/](?:\d{4}|\d{2})) is\s*/;
const BALANCE = /\b(?:(dr|cr|od)\.?\s+)?(?:avl|aval|avbl|avlbl|avail(?:able)?)?\.?\s*bal(?:ance)?\b\.?\s*(?:is\b|of\b)?\s*[:=]?\s*/;
// Punjab National Bank leaves out "balance". A bank can also state the overdraft directly.
const IMPLIED = /\bavl\s+(?=(?:rs|inr|₹))|\b(?=overdrawn by\b)/;

/** Only markers next to this balance count. A debit elsewhere in the SMS says nothing about its sign. */
function bankBalance(line: string, account: string, at: string, dated: RegExpExecArray | null): Told | undefined {
  const label = dated ?? BALANCE.exec(line) ?? IMPLIED.exec(line);
  if (!label) return undefined;
  const after = line.slice(label.index + label[0].length).trimStart()
    .replace(/[−–]/g, '-').replace(/([dc])\.r\b/g, '$1r').replace(/\((dr|cr|od)\)/g, '$1');
  const number = /^([^0-9]{0,35})((?:\d+,)*\d+(?:\.\d{1,2})?)(?![\dx*]|[.,]\d)/.exec(after.slice(0, 80));
  const unknown: Told = { kind: 'unreadable', account, at, amount: 0 };
  if (!number) return /^(?:rs|inr|₹|[0-9+-])/.test(after) ? unknown : undefined;
  const [, before, raw] = number;
  const prefix = before.replace(/(?:rs|inr|₹)\s*[.:]?/g, '').replace(/\s/g, '');
  const rest = after.slice(number[0].length).replace(/^\s*\/-/, '');
  const suffix = /^(?:\s*(?:\)|(?:dr|cr|od)\b\.?|overdrawn\b|[+-](?=\s|$)))*/.exec(rest)![0];
  const marks = (dated ? '' : label[1] ?? '') + prefix + suffix.replace(/\s/g, '');
  const directions = marks.replace(/\./g, '').replace(/overdrawn(?:by)?|dr|od/g, '-').replace(/cr/g, '+');
  if (/[^()+-]/.test(directions)) {
    // A sentence about a balance isn't a balance report.
    return /[a-z]/.test(prefix.replace(/overdrawnby|dr|cr|od/g, '')) ? undefined : unknown;
  }
  const bracketed = prefix.includes('(');
  if (bracketed !== suffix.includes(')') || /\(.*\(|\)/.test(prefix) || /\).*\)/.test(suffix)) return unknown;
  if (/[+-].*[+-]/.test(before + suffix) || /^\s*(?:[/±+?]|-\d)/.test(rest.slice(suffix.length))) return unknown;
  const negative = bracketed || directions.includes('-');
  if (negative && directions.includes('+')) return unknown;
  const amount = whole(negative ? '-' + raw : raw);
  return Number.isSafeInteger(amount) ? { kind: 'balance', account, at, amount } : unknown;
}
/** Money that isn't theirs to spend from the bank, and numbers that aren't money. */
const NOT_BALANCE = /\bwallet\b|\bfastag\b|\bloan\b|\b(?:fixed|recurring|term) deposit|\b(?:fd|rd)\b|\breward|\bpoints\b|\bfolio\b|\bupi lite\b|\bmin(?:imum)?\.? (?:avg |average )?bal|\bmaintain\b|\botp\b|\bpre-?approved\b|\bapply\b/;

const TOTAL = [
  new RegExp(String.raw`\btotal of ${RS}${N} or min(?:imum)? of (?=${RS}\d)`),
  new RegExp(String.raw`\b(?:total\s*(?:amt|amount)?\s*due|total\s+payment(?:\s+of)?|pay\s+total)\s*(?:is\b|of\b)?\s*[:-]?\s*${RS}${N}`),
  new RegExp(String.raw`\bpayment\s+of\s+${RS}${N}.{0,80}?\bis\s+due\b`),
];
const LEAST = new RegExp(String.raw`\bmin(?:imum)?\.?\s*(?:amt|amount|payment)?\s*(?:due)?\s*(?:payment)?\s*(?:of|is)?\s*[:-]?\s*${RS}${N}`);
const DUE = /(?:payable\s+by|to\s+be\s+paid\s+by|pay\s+by|due\s+(?:by|on)|due\s+date\s*(?:is\b|:)?|(?<=\d)\s+by)\s*(\d{1,2})[-/ ]?(\d{1,2}|[a-z]{3})[a-z]*[-/ ]?(\d{4}|\d{2})\b/;
const CARD_PAID = /\b(?:payment|amount) (?:of |for )?.{0,60}\b(?:received|credited)\b|\breceived (?:(?:a |your )?payment\b|credits? of\b)|\bthank you for (?:(?:making )?a|your) payment\b/;
const CAME_IN = new RegExp(String.raw`(?:${MONEY}[^;\n]{0,40}?\b(?:credited|deposited|received)\b|\b(?:credited|deposited|received)\b[\s:-]*(?:with |for |by |of )?${MONEY})`);
const NOT_IN = /\bdebited\b|\bspent\b|\bsent\b|\b(?:will|shall|to) be credited\b|\bfailed\b|\brequest/;
const MONTHS = ['jan', 'feb', 'mar', 'apr', 'may', 'jun', 'jul', 'aug', 'sep', 'oct', 'nov', 'dec'];

const whole = (n: string) => Math.round(Number(n.replace(/,/g, ''))) + 0;
const two = (n: number) => String(n).padStart(2, '0');

const validDay = (day: string) => /^\d{4}-\d{2}-\d{2}$/.test(day) && dayKey(new Date(day + 'T00:00:00')) === day;

function dueIn(line: string): string | undefined {
  const p = line.match(DUE);
  if (!p) return undefined;
  const month = Number(p[2]) || MONTHS.indexOf(p[2]) + 1;
  const [day, year] = [Number(p[1]), Number(p[3]) + (p[3].length === 2 ? 2000 : 0)];
  return month >= 1 && month <= 12 && day >= 1 && day <= 31 ? `${year}-${two(month)}-${two(day)}` : undefined;
}

/** The numbers one message tells about an account or a card. The message itself is never kept. */
export function toldBy(message: Message, parsed?: ReturnType<typeof paymentFromMessage> | null): Fact[] {
  const facts = numbersIn(message, parsed).map((t): Fact => {
    const ref = movement(t) && refIn(message.text);
    return { ...t, ...(ref && { ref }), ...(byMail(message.from) && { via: 'mail' as const }) };
  });
  // Only a message about their own card says which one it is. An advert or a code to type names cards too.
  const account = facts.length || parsed?.spend.account ? accountIn(message.from, message.text) : undefined;
  const card = account && / \d\d$/.test(account) ? cardNamed(account, message.text) : undefined;
  return card ? [...facts, { kind: 'name', account: account!, at: paidAt('', message.at), amount: 0, card }] : facts;
}

function numbersIn(message: Message, parsed?: ReturnType<typeof paymentFromMessage> | null): Told[] {
  const { from, text, at } = message;
  if (!bankFrom(from)) return [];
  const account = accountIn(from, text)!;
  const line = clean(text).replace(/\s+/g, ' ').toLowerCase();
  if (/\botp\b|one[- ]?time pass|\bverification code\b/.test(line)) return [];
  const time = paidAt(text, at);
  const total = TOTAL.map((p) => p.exec(line)).find(Boolean);
  const due = dueIn(line);
  if (total && due && !/\bemi\b|\bloan\b/.test(line)) {
    const least = LEAST.exec(line);
    const card = isCard(account) ? account : `${account} card`;
    return [{ kind: 'bill', account: card, at: paidAt('', at), amount: whole(total[1]), due, ...(least && { least: whole(least[1]) }) }];
  }
  const found: Fact[] = [];
  const limit = LIMIT.exec(line);
  if (limit && isCard(account)) found.push({ kind: 'limit', account, at: time, amount: whole(limit[1]) });
  if (isCard(account)) {
    const foreign = foreignPurchase(line);
    if (foreign) found.push({ kind: 'foreign', account, at: time, ...foreign });
    const paid = CARD_PAID.test(line) && !/\bspent\b|\bfailed\b|\bis due\b|\bnot (?:been )?received\b|\breminder\b/.test(line) ? line.match(new RegExp(MONEY)) : null;
    if (paid) found.push({ kind: 'paid', account, at: time, amount: whole(paid[1]) });
    return found;
  }
  if (!NOT_BALANCE.test(line)) {
    const rest = limit ? line.replace(limit[0], ' ') : line;
    const dated = AS_ON.exec(rest);
    if (dated) {
      const date = printedTime(dated[1], at)?.slice(0, 10);
      if (!date) return [];
      // A previous day's closing balance includes the whole day. Today's can't include a later purchase.
      const asOf = date === dayKey(new Date(at)) ? paidAt('', at) : date + 'T23:59:59.999';
      const balance = bankBalance(rest, account, asOf, dated);
      return balance ? [balance] : [];
    }
    const balance = bankBalance(rest, account, time, null);
    if (balance) return [balance];
  }
  // Without a balance, what moved still changes the last one told. A payment is already in the ledger.
  const out = parsed !== undefined ? (parsed ?? undefined) : paymentFromMessage(message);
  if (out) return out.moved ? [{ kind: out.moved === 'card bill' ? 'bill paid' : 'out', account, at: time, amount: out.spend.amount }] : [];
  if (/\b(?:reversed|reversal)\b/.test(line) && refIn(line)) {
    const reversed = arrivalFromMessage(message);
    return reversed ? [{ kind: 'in', account, at: paidAt('', at), amount: reversed.amount }] : [];
  }
  const came = NOT_IN.test(line) ? null : CAME_IN.exec(line);
  return came ? [{ kind: 'in', account, at: time, amount: whole(came[1] ?? came[2]) }] : [];
}

export type Fact = Told & { ref?: string; arrival?: true; currency?: string };

/** Comparisons that need a complete rupee total must skip months with unpriced card purchases. */
export const hasForeignSpend = (told: Told[], month: Date) => {
  const prefix = dayKey(month).slice(0, 7);
  return told.some((r) => r.kind === 'foreign' && r.at.startsWith(prefix));
};
const movement = (r: Told) => r.kind === 'paid' || r.kind === 'bill paid' || r.kind === 'in' || r.kind === 'out';
const sameFact = (a: Fact) => [a.kind, a.account, a.ref ?? a.at, a.amount, a.due, a.via].join('|');
const latest = (rows: Told[], kind: Told['kind']) => rows.filter((r) => r.kind === kind).reduce<Told | undefined>((a, b) => (a && a.at >= b.at ? a : b), undefined);

// Pair a text with at most one email. Two transfers with different references remain two.
function once(every: Fact[]) {
  const texts = every.filter((r) => !r.via);
  const used = new Set<Fact>();
  return every.filter((m) => {
    if (!m.via) return true;
    const gap = (r: Fact) => Math.abs(Date.parse(r.at) - Date.parse(m.at));
    const candidates = texts.filter((r) => !used.has(r) && r.kind === m.kind && r.account === m.account && r.amount === m.amount && r.due === m.due);
    const twin = candidates.find((r) => m.ref && m.ref === r.ref) ?? candidates
      .filter((r) => !(r.ref && m.ref) && gap(r) <= (movement(m) || m.kind === 'came' || m.kind === 'own' ? 180 : 10) * 60_000)
      .sort((a, b) => gap(a) - gap(b))[0];
    if (!twin) return true;
    used.add(twin);
    return false;
  });
}
/** The newest bill, from the first time it was told. A reminder of it must not hide what was paid since. */
function newestBill(rows: Told[]) {
  const last = latest(rows, 'bill');
  return last && rows.filter((r) => r.kind === 'bill' && r.amount === last.amount && r.due === last.due).reduce((a, b) => (b.at < a.at ? b : a));
}

function previousBalance(rows: Told[], last: Told) {
  const at = Date.parse(last.at);
  const near = rows.filter((r) => r !== last && r.kind === 'balance' && r.account === last.account && Math.abs(at - Date.parse(r.at)) <= 10 * 60_000);
  // One identical echo must not hide a conflicting report at the same instant.
  return near.find((r) => Date.parse(r.at) === at && r.amount !== last.amount) ?? latest(near, 'balance');
}

/** Adds what new messages told, and lets go of what a newer one replaced. Reading a message twice changes nothing. */
export function remember(old: Told[], told: Told[]): Told[] {
  const every = [...new Map([...old, ...told].map((r) => [sameFact(r), r])).values()];
  const all = once(every).sort((a, b) => a.at.localeCompare(b.at) || a.account.localeCompare(b.account));
  const accounts = [...new Set(all.map((r) => r.account))];
  const kept = accounts.flatMap((account) => {
    const rows = all.filter((r) => r.account === account);
    const [balance, bill, limit, name] = [latest(rows, 'balance'), newestBill(rows), latest(rows, 'limit'), latest(rows, 'name')];
    // Keep the preceding snapshot and intervening movements until a close pair can be checked against the ledger.
    const prior = balance && previousBalance(rows, balance);
    const since = isCard(account) ? bill?.at : prior?.at ?? balance?.at;
    // A balance or bill may still be in a later batch of older mail.
    const recent = Date.parse(rows.at(-1)!.at) - 90 * DAY;
    const cutoff = since ? Date.parse(since) : recent;
    // The other bank's debit can arrive after this credit, even after a fresh balance.
    const moves = rows.filter((r) => movement(r) && Date.parse(r.at) > (r.arrival || r.kind === 'paid' ? Math.min(recent, cutoff) : cutoff));
    // The bank's side of paying a card belongs to a bill, which can be older than the balance.
    const paidBills = isCard(account) ? [] : rows.filter((r) => r.kind === 'bill paid' && !moves.includes(r)).slice(-6);
    const foreign = rows.filter((r) => r.kind === 'foreign' && Date.parse(r.at) > recent);
    // Pay and what went to an account of their own are only remembered, long enough to know the next payday and the usual sum.
    const larger = rows.filter((r) => (r.kind === 'came' || r.kind === 'own') && Date.parse(r.at) > Date.parse(all.at(-1)!.at) - 130 * DAY);
    const unclear = latest(rows, 'unreadable');
    return [prior, balance, unclear && (!balance || unclear.at >= balance.at) ? unclear : undefined, bill, limit, name, ...paidBills, ...moves, ...foreign, ...larger].filter((r) => r !== undefined);
  });
  // What the person typed stands in for a bank that hadn't said anything yet.
  const spoke = kept.some((r) => r.account !== '' && r.kind === 'balance' && !r.early);
  return spoke ? kept.filter((r) => r.account !== '') : kept;
}

export type BankNow = { account: string; amount: number; /** When the bank last said a number. */ at: string; /** Payments since then are taken off, so it is worked out and not told. */ worked: boolean };
export type CardNow = { account: string; /** All that is owed: the bill and what was bought after it. Without a bill, what was bought this month. */ owed: number; bill?: { left: number; due: string; /** The least the bank takes, while nothing is paid. */ least?: number }; /** Its bill was read, paid or not. Until then only this month's purchases are known. */ billed: boolean; /** Bought after the bill, or this month without one. Newest first. */ bought: Spend[]; since: number; limit?: number };
export type AccountsNow = { banks: BankNow[]; /** Banks they pay from whose balance isn't known: it was never said, or counting on from it can't be right. */ quiet: string[]; stale?: string; /** What is known while the whole isn't, to be shown under its own bank's name. `at` is there when it is an old balance as it was told, and `more` when all that is missing is a bank that never sends one, so there can only be more. */ known?: { amount: number; banks: number; account: string; at?: string; more?: true }; uncertainCard?: true; /** Their emails are still being read from the beginning, so banks and bills aren't known yet. */ reading?: true; cards: CardNow[]; settled?: CardNow[]; inBank?: number; onCards: number; next?: { left: number; due: string } };

const sum = (rows: { amount: number }[]) => rows.reduce((n, r) => n + r.amount, 0);
const DAY = 86_400_000;
/** What a payment took and kept, for everyone it was for. */
export const keptOf = (s: Spend) => paidOf(s) - (s.refunded?.amount ?? 0);
/** Without a newer statement we cannot tell what is owed this long past the due date. */
const FORGET_BILL = 10;
/** An account that hasn't paid for anything in this long isn't asked about. */
const QUIET_DAYS = 45;

/** A message without the card's digits is about the only card of that bank. With two of them it could be either, so it is left. */
function withDigits(told: Told[], spends: Spend[]): [Told[], Spend[]] {
  const all = new Set<string>();
  for (const r of told) if (r.account) all.add(r.account);
  for (const s of spends) if (s.account) all.add(s.account);
  const known = new Map<string, string>();
  for (const a of all) {
    if (!a.endsWith(' card')) continue;
    const bank = bankOf(a);
    let match: string | undefined;
    let count = 0;
    for (const x of all) {
      if (/ \d\d$/.test(x) && bankOf(x) === bank) {
        match = x;
        if (++count > 1) break;
      }
    }
    if (count === 1 && match) known.set(a, match);
  }
  if (!known.size) return [told, spends];
  const named = <R extends { account?: string }>(r: R): R => (r.account && known.has(r.account) ? { ...r, account: known.get(r.account)! } : r);
  return [remember([], told.map(named)), spends.map(named)];
}

// Cash has already left the bank. Spend it in time order, never against a later withdrawal.
function paidInCash(spends: Spend[]) {
  const cash = new Set<Spend>();
  if (!spends.some((s) => s.source === 'voice' && !s.account)) return cash;
  const events = spends.filter((s) => (s.source === 'voice' && !s.account && !s.card && !s.ref) ||
    (s.source !== 'plan' && s.merchant === 'ATM cash'));
  let left = 0;
  for (const s of events.sort((a, b) => Date.parse(a.at) - Date.parse(b.at))) {
    if (s.merchant === 'ATM cash') left += keptOf(s);
    else if (left >= paidOf(s)) {
      left -= paidOf(s);
      cash.add(s);
    }
  }
  return cash;
}

type ParsedSpend = { s: Spend; ts: number; ym: string; paid: number; kept: number; card: boolean };
type PreparedAccounts = { told: Told[]; rows: ParsedSpend[]; results: Map<number, AccountsNow> };
const accountsCache = new WeakMap<Spend[], { allTold: Told[]; prep: PreparedAccounts }>();

function prepareAccounts(allTold: Told[], allSpends: Spend[]): PreparedAccounts {
  const cached = accountsCache.get(allSpends);
  if (cached && cached.allTold === allTold) return cached.prep;
  const [told, spends] = withDigits(allTold, allSpends);
  const rows: ParsedSpend[] = [];
  const cash = paidInCash(spends);
  for (const s of spends) {
    if (s.source === 'plan' || s.source === 'upi_lite' || cash.has(s)) continue;
    const d = new Date(s.at);
    const ym = `${d.getFullYear()}-${two(d.getMonth() + 1)}`;
    rows.push({ s, ts: d.getTime(), ym, paid: paidOf(s), kept: keptOf(s), card: !!s.account && isCard(s.account) });
  }
  const prep: PreparedAccounts = { told, rows, results: new Map() };
  accountsCache.set(allSpends, { allTold, prep });
  return prep;
}

export function accountsNow(allTold: Told[], allSpends: Spend[], now: Date): AccountsNow {
  const prep = prepareAccounts(allTold, allSpends);
  const nowMs = now.getTime();
  const hit = prep.results.get(nowMs);
  if (hit) return hit;

  // Halfway through a first reading, the newest balance can be months old and every payment since would come off it.
  if (allTold.some((r) => r.early)) return { reading: true, banks: [], quiet: [], cards: [], onCards: 0 };
  const told = prep.told.filter((r) => Date.parse(r.at) <= nowMs);
  const { rows } = prep;
  const today = dayKey(now);
  const thisYm = today.slice(0, 7);
  const left = rows.filter((r) => r.ts <= nowMs);
  const snapshots = told.filter((r) => r.kind === 'balance');
  const balances = [...new Set(snapshots.map((r) => r.account))].map((account) => latest(snapshots.filter((r) => r.account === account), 'balance')!);
  // Something bought with no account named, such as by voice, comes out of the one that spoke last.
  const main = latest(balances, 'balance')?.account;
  function movementSince(b: Told, until: number) {
    const start = Date.parse(b.at);
    let moved = 0;
    for (const r of told) {
      if (r.account !== b.account || Date.parse(r.at) <= start || Date.parse(r.at) > until) continue;
      if (r.kind === 'in') moved += r.amount;
      else if (r.kind === 'out' || r.kind === 'bill paid') moved -= r.amount;
    }
    // A refund comes back as its own credit.
    for (const r of left) if (r.ts > start && r.ts <= until && (r.s.account ?? main) === b.account) moved -= r.paid;
    return moved;
  }
  const lost = new Set(told.filter((r) => r.kind === 'unreadable' && !balances.some((b) => b.account === r.account && b.at > r.at)).map((r) => r.account));
  let stale: string | undefined;
  const banks = balances.flatMap((b): BankNow[] => {
    const at = Date.parse(b.at);
    const prior = previousBalance(snapshots, b);
    const moved = movementSince(b, nowMs);
    const amount = b.amount + moved;
    const older = nowMs - at > FRESH_BALANCE;
    const conflict = prior && prior.amount !== b.amount && prior.amount + movementSince(prior, at) !== b.amount;
    // A bank may report an overdraft. Inferring one from incomplete movements is unsafe.
    if (lost.has(b.account) || older || conflict || !Number.isFinite(amount) || (amount < 0 && b.amount >= 0)) {
      if (older) stale = b.at;
      lost.add(b.account);
      return [];
    }
    return [{ account: b.account, amount: amount || 0, at: b.at, worked: moved !== 0 }];
  }).sort((a, b) => b.at.localeCompare(a.at));
  const cardSet = new Set<string>();
  for (const r of told) if (isCard(r.account)) cardSet.add(r.account);
  for (const r of left) if (r.card && r.ym === thisYm) cardSet.add(r.s.account!);
  const cardNames = [...cardSet];
  /** One payment from the bank settles one bill, even when two cards ask for the same sum. */
  const used = new Set<Told>();
  // The card that acknowledged a payment gets it first. An equally sized bill on another card stays due.
  for (const paid of told) {
    if (paid.kind !== 'paid') continue;
    const twin = told.find((r) => r.kind === 'bill paid' && !used.has(r) && r.amount === paid.amount && Math.abs(Date.parse(r.at) - Date.parse(paid.at)) <= 3 * DAY);
    if (twin) used.add(twin);
  }
  let uncertainCard = false;
  const settled: CardNow[] = [];
  const cards = cardNames.map((account): CardNow => {
    const acctRows = told.filter((r) => r.account === account);
    const bill = newestBill(acctRows);
    if (bill && (!bill.due || !validDay(bill.due) || !(bill.amount >= 0) || !Number.isFinite(bill.amount) ||
      (bill.least !== undefined && !(bill.least >= 0 && bill.least <= bill.amount)))) uncertainCard = true;
    // Without a bill to start from, what was bought this month is all we can stand behind.
    const start = bill?.at ?? `${thisYm}-01T00:00:00`;
    const startTs = Date.parse(start);
    const boughtRows = left.filter((r) => r.s.account === account && (bill ? r.ts > startTs : r.ts >= startTs)).sort((x, y) => y.ts - x.ts);
    const bought = boughtRows.map((r) => r.s);
    const since = boughtRows.reduce((n, r) => n + r.kept, 0);
    const payments = acctRows.filter((r) => r.kind === 'paid' && r.at > start);
    if (payments.some((r) => !Number.isFinite(r.amount) || r.amount < 0) || !Number.isFinite(since) || since < 0) uncertainCard = true;
    const byCard = sum(payments);
    // The card can stay silent when a bill is paid. The bank then says it for exactly that sum.
    const from = bill && told.find((r) => r.kind === 'bill paid' && !used.has(r) && r.at > bill.at && Math.abs(r.amount - bill.amount) <= 1);
    if (from) used.add(from);
    const byBank = from ? bill.amount : 0;
    const paid = Math.max(byCard, byBank);
    const old = !!bill?.due && Date.parse(today) - Date.parse(bill.due) > FORGET_BILL * DAY;
    if (bill && old && paid < bill.amount) uncertainCard = true;
    const billLeft = bill && !old ? Math.max(0, bill.amount - paid) : 0;
    // Without a bill, what was paid this month was for an earlier one, so it takes nothing off what was bought since.
    const extra = bill ? Math.max(0, paid - bill.amount) : 0;
    const limit = latest(acctRows, 'limit');
    const card: CardNow = { account, owed: billLeft + Math.max(0, since - extra), since, bought, billed: !!bill, ...(billLeft && bill?.due && { bill: { left: billLeft, due: bill.due, ...(bill.least && !paid && bill.least < billLeft && { least: bill.least }) } }), ...(limit && Number.isFinite(limit.amount) && limit.amount >= 0 && nowMs - Date.parse(limit.at) <= FRESH_BALANCE && { limit: limit.amount }) };
    // A recently settled bill is still answerable after the card leaves Home.
    if (bill && !old && !card.owed && card.limit === undefined) settled.push(card);
    return card;
  }).filter((k) => k.owed > 0 || k.limit !== undefined);
  const recent = nowMs - QUIET_DAYS * DAY;
  const bankNames = new Set(banks.map((b) => b.account));
  const quietSet = new Set<string>();
  for (const r of left) {
    if (r.s.account && !r.card && r.ts >= recent && !bankNames.has(r.s.account)) quietSet.add(r.s.account);
  }
  for (const r of told) {
    if (movement(r) && r.account && !isCard(r.account) && Date.parse(r.at) >= recent && !bankNames.has(r.account)) quietSet.add(r.account);
  }
  for (const account of lost) if (account) quietSet.add(account);
  const quiet = [...quietSet];
  const next = cards.flatMap((k) => k.bill ?? []).sort((a, b) => a.due.localeCompare(b.due))[0];
  const onCards = cards.reduce((n, k) => n + k.owed, 0);
  const inBank = sum(banks);
  const whole = banks.length && !quiet.length && !lost.size && Number.isFinite(inBank);
  const old = latest(balances.filter((b) => b.account && Number.isFinite(b.amount) && nowMs - Date.parse(b.at) > FRESH_BALANCE), 'balance');
  const known = whole ? undefined
    : banks.length && Number.isFinite(inBank) ? { amount: inBank, banks: banks.length, account: banks[0].account, ...(!lost.size && { more: true as const }) }
      : old && { amount: old.amount, banks: 1, account: old.account, at: old.at };
  const result: AccountsNow = {
    banks, quiet, ...(stale && { stale }),
    ...(whole ? { inBank } : known && { known }),
    ...(uncertainCard || !Number.isFinite(onCards) ? { uncertainCard: true, cards: [], onCards: 0 } : { cards, onCards, ...(settled.length && { settled }), ...(next && { next }) }),
  };
  if (prep.results.size >= 16) prep.results.clear();
  prep.results.set(nowMs, result);
  return result;
}

export type Free = {
  bank: number; card: number;
  /** Renewals and bills still to come. */
  coming: number;
  budgets: number;
  /** What of the goal's virtual wallet is really in the bank once the rest is kept. */
  goal: number;
  /** What of their cushion is there. It gives way last. */
  cushion: number;
  /** Below 0 when the month doesn't fit. */
  free: number;
};
/** Money can have come in without a message since a balance older than this. */
export const FRESH_BALANCE = 14 * DAY;
/**
 * Where every rupee of the bank is. What is owed and still needed comes first. Then the cushion stays, the goal's wallet holds what is
 * left up to its promise, and the rest is free. So when money runs short, Free goes first, then the wallet, and the cushion last.
 */
export function freeToSave(bank: number, card: number, coming: number, budgets: number, wallet: number, cushion = 0): Free {
  const rest = bank - card - coming - budgets;
  const kept = Math.min(cushion, Math.max(0, rest));
  const goal = Math.min(wallet, Math.max(0, rest - kept));
  return { bank, card, coming, budgets, goal, cushion: kept, free: rest - kept - goal };
}

/** The account a typed balance belongs to: the one they pay from the most. */
export function usualBank(spends: Spend[]): string {
  const times = new Map<string, number>();
  for (const s of spends) if (s.account && !isCard(s.account)) times.set(s.account, (times.get(s.account) ?? 0) + 1);
  return [...times].sort((a, b) => b[1] - a[1])[0]?.[0] ?? '';
}

export type Leaving = { key: string; /** The payee, or the card whose bill it is. */ name: string; bill?: true; amount: number; on: Date; inDays: number };
const AHEAD_DAYS = 31;
const midnight = (d: Date) => new Date(d.getFullYear(), d.getMonth(), d.getDate());

/** The part still owed on each statement, with the day it is due. */
export function cardBills(a: AccountsNow, now: Date): Leaving[] {
  return a.cards.flatMap((k): Leaving[] => {
    if (!k.bill) return [];
    const on = new Date(`${k.bill.due}T00:00:00`);
    return [{ key: `bill-${k.account}`, name: k.account, bill: true, amount: k.bill.left, on, inDays: Math.round((on.getTime() - midnight(now).getTime()) / DAY) }];
  });
}

/**
 * What will leave this bank account in the next month, soonest first. What renews on a card is left out, because it comes
 * with that card's bill. A bill leaves the bank that paid the last one, and anything we can't place leaves the first bank.
 */
export function leaving(account: string, a: AccountsNow, soon: { key: string; merchant: string; amount: number; on: Date; inDays: number; account?: string }[], told: Told[], now: Date): Leaving[] {
  const main = a.banks[0]?.account;
  const ours = (from?: string) => (from && a.banks.some((b) => b.account === from) ? from : main);
  const payer = ours(latest(told, 'bill paid')?.account);
  const bills = payer === account ? cardBills(a, now) : [];
  const renews = soon.filter((u) => !(u.account && isCard(u.account)) && ours(u.account) === account).map((u): Leaving => ({ key: u.key, name: u.merchant, amount: u.amount, on: u.on, inDays: u.inDays }));
  return [...bills, ...renews].filter((x) => x.inDays <= AHEAD_DAYS).sort((x, y) => x.inDays - y.inDays);
}

/** What was paid from one account, newest first. A payment that names no account left the first bank. */
export function paidFrom(account: string, a: AccountsNow, spends: Spend[], now: Date): Spend[] {
  const cash = paidInCash(spends);
  return spends.filter((s) => !cash.has(s) && s.source !== 'plan' && s.source !== 'upi_lite' && Date.parse(s.at) <= now.getTime() && (s.account ?? a.banks[0]?.account) === account).sort((x, y) => Date.parse(y.at) - Date.parse(x.at));
}

/** Most Indian cards charge about 3.5% a month on what is left unpaid, and 18% tax on that. */
const INTEREST = 0.035 * 1.18;
/** About what paying only the minimum adds by the next bill, in two digits, because the card's own rate can differ. */
export function minimumAdds(bill: { left: number; least?: number }): number | undefined {
  if (!bill.least) return undefined;
  const cost = (bill.left - bill.least) * INTEREST;
  const step = 10 ** Math.max(0, Math.floor(Math.log10(Math.max(1, cost))) - 1);
  return Math.round(cost / step) * step;
}

/** How much of the card's limit is in use, from 0 to 1. The bank tells what is left of it, and not what it was. */
export const limitUsed = (k: { owed: number; limit?: number }) => (k.limit === undefined ? undefined : k.owed / Math.max(1, k.owed + k.limit));
/** Credit bureaus like it to stay under this. */
export const LIMIT_GOOD = 0.3;
