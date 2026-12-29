import { cardNamed } from './cardNames.ts';
import { accountIn, bankFrom, byMail, isCard } from './banks.ts';
import { arrivalFromMessage, clean, foreignPurchase, MONEY, paidAt, printedTime, paymentFromMessage, refIn, type Message } from './bankMessages.ts';
import { dayKey } from './money.ts';
import type { Told } from './types.ts';
import { movement, type Fact } from './accountsMath.ts';
export * from './accountsMath.ts';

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

