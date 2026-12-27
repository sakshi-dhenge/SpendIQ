import { arrivalFromMessage, orderFromMessage, refundFromMessage, spendFromMessage, type Message, type Order, type Refund } from './bankMessages.ts';
import { knownPayee } from './merchants.ts';
import { mergeSpends } from './money.ts';
import { noticeMoney, type MoneyNoticed } from './moneyIn.ts';
import { paidOf } from './share.ts';
import { plain } from './subscriptions.ts';
import type { Spend } from './types.ts';

const DAY = 86_400_000;
export const FIRST_READ_DAYS = 90;
/** Read a little of the last visit again, because a message can reach the inbox after the one behind it. */
const OVERLAP = 10 * 60_000;

export type MessageLedger = {
  ready: boolean;
  demo: boolean;
  /** The person's switch. */
  readMessages: boolean;
  /** When messages were last read, in epoch milliseconds. 0 means never. */
  messagesReadAt: number;
  importSpends(s: Spend[], readAt?: number, settle?: (rows: Spend[]) => Spend[]): { added: number; duplicates: number };
};

const time = (s: Spend) => Date.parse(s.at);
const newest = (rows: Spend[]) => rows.reduce<Spend | undefined>((a, b) => (a && time(a) >= time(b) ? a : b), undefined);
const sameShop = (a: string, b: string) => {
  const [x, y] = [a, b].map((m) => plain(knownPayee(m)?.name ?? m));
  return x !== '' && x !== 'unknown payee' && x === y;
};

const REFUND_DAYS = 60;
/** The shop and the bank can both tell of one refund, some days apart. */
const TOLD_TWICE_DAYS = 10;

/** Takes a refund off the payment it was for, so the money is back in the budget it left. */
function giveBack(rows: Spend[], r: Refund): Spend[] {
  const from = rows.filter((s) => s.source !== 'plan' && time(s) <= r.at + DAY && time(s) >= r.at - REFUND_DAYS * DAY && ((!!r.ref && s.ref === r.ref) || sameShop(s.merchant, r.merchant)));
  const told = (id: string) => { const [at, amount] = id.split('-').map(Number); return amount === r.amount && Math.abs(at - r.at) <= TOLD_TWICE_DAYS * DAY; };
  if (from.some((s) => s.refunded?.ids.some(told))) return rows;
  const left = (s: Spend) => paidOf(s) - (s.refunded?.amount ?? 0);
  const paid = newest(from.filter((s) => r.ref && s.ref === r.ref)) ?? newest(from.filter((s) => left(s) === r.amount)) ?? newest(from.filter((s) => left(s) > r.amount));
  if (!paid || left(paid) < r.amount) return rows;
  const refunded = { amount: (paid.refunded?.amount ?? 0) + r.amount, ids: [...(paid.refunded?.ids ?? []), `${r.at}-${r.amount}`] };
  const amount = Math.round((paidOf(paid) - refunded.amount) / (paid.shared?.people ?? 1));
  return rows.map((s) => (s === paid ? { ...s, amount, refunded } : s));
}

const ORDER_DAYS = 10;

/** Puts the thing bought on its payment. Two payments that could be the one leave both without it. */
function nameThing(rows: Spend[], o: Order): Spend[] {
  const near = rows.filter((s) => s.source !== 'plan' && time(s) <= o.at + DAY && time(s) >= o.at - ORDER_DAYS * DAY && sameShop(s.merchant, o.shop));
  if (near.some((s) => s.item && (s.item.startsWith(o.item) || o.item.startsWith(s.item)))) return rows;
  const fits = o.amount === undefined ? near : near.filter((s) => paidOf(s) === o.amount && !s.item);
  return fits.length === 1 && !fits[0].item ? rows.map((s) => (s === fits[0] ? { ...s, item: o.item } : s)) : rows;
}

/** What the rest of the messages say about payments, old and new. Each is safe to apply twice. */
function settling(messages: Message[]) {
  const arrived = new Map(messages.flatMap((m) => { const a = arrivalFromMessage(m); return a ? [[a.ref, a.amount] as const] : []; }));
  const refunds = messages.flatMap((m) => refundFromMessage(m) ?? []);
  const orders = messages.flatMap((m) => orderFromMessage(m) ?? []);
  // The whole sum arrived under the same reference: it failed, or went to another account of theirs.
  const wentNowhere = (s: Spend) => s.source === 'sms' && !!s.ref && arrived.get(s.ref) === paidOf(s);
  return (rows: Spend[]) => orders.reduce(nameThing, refunds.reduce(giveBack, rows.some(wentNowhere) ? rows.filter((s) => !wentNowhere(s)) : rows));
}

/**
 * Reads what is new, and adds the payments in it. Returns how many were added, or nothing when it wasn't allowed to read.
 * `ledger` is asked again after reading, since the person may have turned this off or bought something meanwhile.
 */
export async function importMessages(ledger: () => MessageLedger, read: (since: number) => Promise<Message[]>, now = Date.now()): Promise<number | undefined> {
  const allowed = () => { const l = ledger(); return l.ready && !l.demo && l.readMessages; };
  if (!allowed()) return undefined;
  const last = Math.min(ledger().messagesReadAt, now);
  const messages = await read(Math.max(last - OVERLAP, now - FIRST_READ_DAYS * DAY));
  if (!allowed()) return undefined;

  const settle = settling(messages);
  // Settled before too, so money that went nowhere isn't reported as added.
  return ledger().importSpends(settle(messages.flatMap((m) => spendFromMessage(m) ?? [])), now, settle).added;
}

export type FirstLook = MoneyNoticed & { spends: Spend[] };

/**
 * What onboarding asks "is this right?" about, and the payments it draws its first true thing from. It only looks: it
 * stores nothing and doesn't count as a read, so it works before setup is finished and the normal import still starts
 * from 90 days back. Call it only once the person has said yes.
 */
export async function firstLook(read: (since: number) => Promise<Message[]>, now = Date.now()): Promise<FirstLook> {
  const messages = await read(now - FIRST_READ_DAYS * DAY);
  const spends = messages.flatMap((m) => spendFromMessage(m) ?? []);
  return { ...noticeMoney(messages, new Date(now)), spends: settling(messages)(mergeSpends([], spends).ledger) };
}
