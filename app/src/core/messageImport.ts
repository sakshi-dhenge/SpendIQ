import { toldBy } from './accounts.ts';
import { arrivalFromMessage, orderFromMessage, refundFromMessage, paymentFromMessage, spendFromMessage, type Message, type Order, type Refund } from './bankMessages.ts';
import { NOBODY, payeeKey, sortedAgain } from './learned.ts';
import { knownPayee } from './merchants.ts';
import { mergeSpends, type Payment } from './money.ts';
import { noticeMoney, type MoneyNoticed } from './moneyIn.ts';
import { monthlyLoans } from './repeats.ts';
import { paidOf } from './share.ts';
import type { Spend, Told } from './types.ts';

const DAY = 86_400_000;
export const FIRST_READ_DAYS = 90;
/** Raise this when the rules for reading or sorting get better. Payments already read are then put right once. */
export const READER = 5;
/** Read a little of the last visit again, because a message can reach the inbox after the one behind it. */
const OVERLAP = 10 * 60_000;

export type MessageLedger = {
  ready: boolean;
  demo: boolean;
  /** The person's switch. */
  readMessages: boolean;
  /** When messages were last read, in epoch milliseconds. 0 means never. */
  messagesReadAt: number;
  /** The `READER` that read them. */
  readBy?: number;
  importSpends(s: Spend[], readAt?: number, settle?: (rows: Spend[]) => Spend[]): { added: number; duplicates: number };
  /** Saves new payments, bank facts and read timestamp in one store update when the store supports it. */
  importBatch?(s: Spend[], told: Told[], readAt?: number, settle?: (rows: Spend[]) => Spend[]): { added: number; duplicates: number };
  /** Keeps what the banks said about balances, limits and card bills. */
  tell(told: Told[]): void;
};

const time = (s: Spend) => Date.parse(s.at);
const newest = (rows: Spend[]) => rows.reduce<Spend | undefined>((a, b) => (a && time(a) >= time(b) ? a : b), undefined);
const sameShop = (a: string, b: string) => {
  const [x, y] = [a, b].map((m) => payeeKey(knownPayee(m)?.name ?? m));
  return x !== '' && x !== NOBODY && x === y;
};

/** Whether the person changed anything about a payment, or gave its receipt. Then it stays, whatever the message says. */
export const touched = (s: Payment) => s.needsReview === false || s.place?.by === 'you' || !!s.shared || !!s.planned || !!s.matchedIds?.some((id) => !id.startsWith('sms:'));

const REFUND_DAYS = 60;
/** Ends the id of a refund an email told of. */
const MAILED = '-mail';
/** The shop and the bank can both tell of one refund, some days apart. */
const TOLD_TWICE_DAYS = 10;

function withRefunds(s: Spend, ids: string[]): Spend {
  const amount = ids.reduce((n, id) => n + Number(id.split('-')[1]), 0);
  return { ...s, amount: Math.round((paidOf(s) - amount) / (s.shared?.people ?? 1)), refunded: amount ? { amount, ids } : undefined };
}

/** Takes a refund off the payment it was for. A bank can give the purchase date after a less precise alert. */
function giveBack(rows: Spend[], r: Refund): Spend[] {
  const from = rows.filter((s) => s.source !== 'plan' && time(s) <= r.at + DAY && time(s) >= r.at - REFUND_DAYS * DAY && ((!!r.ref && s.ref === r.ref) || sameShop(s.merchant, r.merchant)));
  const told = (id: string) => {
    const [at, amount, ref] = id.replace(/-mail$/, '').split('-');
    return Number(amount) === r.amount && (ref && r.ref ? ref === r.ref : Math.abs(Number(at) - r.at) <= TOLD_TWICE_DAYS * DAY);
  };
  const prior = from.find((s) => s.refunded?.ids.some(told));
  const previous = prior?.refunded?.ids.find(told);
  const left = (s: Spend) => paidOf(s) - (s.refunded?.amount ?? 0);
  const dated = r.original && from.filter((s) => s.at.slice(0, 10) === r.original);
  const exact = from.find((s) => r.ref && s.ref === r.ref) ?? (dated && dated.length === 1 ? dated[0] : undefined);
  const paid = exact ?? prior ?? newest(from.filter((s) => left(s) === r.amount)) ?? newest(from.filter((s) => left(s) > r.amount));
  if (!paid || (paid !== prior && left(paid) < r.amount)) return rows;
  // Disconnecting mail must not undo a refund that a text confirmed too.
  const id = previous && (!previous.endsWith(MAILED) || r.mail) ? previous : `${r.at}-${r.amount}${r.ref ? '-' + r.ref : ''}${r.mail ? MAILED : ''}`;
  if (paid === prior && id === previous) return rows;
  return rows.map((s) => {
    if (s !== paid && s !== prior) return s;
    const ids = (s.refunded?.ids ?? []).filter((x) => x !== previous);
    return withRefunds(s, s === paid ? [...ids, id] : ids);
  });
}

/** Puts back the refunds only an email told of. */
export const withoutMailRefunds = (rows: Spend[]) => rows.map((s) =>
  s.refunded?.ids.some((id) => id.endsWith(MAILED)) ? withRefunds(s, s.refunded.ids.filter((id) => !id.endsWith(MAILED))) : s);

const ORDER_DAYS = 10;
// The shop can be first in a separate batch. Keep only unmatched item details for the current ledger session.
const waiting = new WeakMap<MessageLedger['importSpends'], Order[]>();

/** Puts the thing bought on its payment. Two payments that could be the one leave both without it. */
function nameThing(rows: Spend[], o: Order, later: Order[]): Spend[] {
  const near = rows.filter((s) => s.source !== 'plan' && time(s) <= o.at + DAY && time(s) >= o.at - ORDER_DAYS * DAY && sameShop(s.merchant, o.shop));
  if (near.some((s) => (o.amount === undefined || paidOf(s) === o.amount) && s.item && (s.item.startsWith(o.item) || o.item.startsWith(s.item)))) return rows;
  const fits = o.amount === undefined ? near : near.filter((s) => paidOf(s) === o.amount && !s.item);
  if (!fits.length && o.amount && !near.some((s) => paidOf(s) === o.amount)) later.push(o);
  return fits.length === 1 && !fits[0].item ? rows.map((s) => (s === fits[0] ? { ...s, item: o.item } : s)) : rows;
}

/** What the rest of the messages say about payments, old and new. Each is safe to apply twice. */
function settling(messages: Message[], write?: MessageLedger['importSpends']) {
  const arrived = new Map(messages.flatMap((m) => { const a = arrivalFromMessage(m); return a ? [[a.ref, a.amount] as const] : []; }));
  const refunds = messages.flatMap((m) => refundFromMessage(m) ?? []);
  const orders = messages.flatMap((m) => orderFromMessage(m) ?? []);
  // The whole sum arrived under the same reference: it failed, or went to another account of theirs.
  const wentNowhere = (s: Spend) => s.source === 'sms' && !touched(s) && !!s.ref && arrived.get(s.ref) === paidOf(s);
  const payments = (rows: Spend[]) => rows.some(wentNowhere) ? rows.filter((s) => !wentNowhere(s)) : rows;
  const settle = (rows: Spend[]) => {
    const later: Order[] = [];
    const pending = write && waiting.get(write);
    const items = pending ? [...pending, ...orders] : orders;
    const paid = refunds.reduce(giveBack, payments(rows));
    const result = monthlyLoans(items.reduce((all, o) => nameThing(all, o, later), paid));
    if (write && items.length) waiting.set(write, later.slice(-50));
    return result;
  };
  return { payments, settle };
}

/** Puts right what an older reader made of these messages: names it misread, and payments that weren't spending. */
function readBetter(messages: Message[]) {
  const now = new Map<string, Spend>();
  const gone = new Set<string>();
  for (const m of messages) {
    const paid = paymentFromMessage(m);
    // An unreadable message, or a different SMS in the same millisecond, cannot erase a payment.
    if (!paid) continue;
    if (paid.moved) gone.add(paid.spend.id);
    else now.set(paid.spend.id, paid.spend);
  }
  return (rows: Payment[]) => rows
    .filter((s) => s.source !== 'sms' || touched(s) || now.has(s.id) || !gone.has(s.id))
    .map((s) => {
      const better = s.source === 'sms' ? now.get(s.id) ?? s.matchedIds?.filter((id) => id.startsWith('sms:')).map((id) => now.get(id.slice(4))).find(Boolean) : undefined;
      if (!better || s.place?.by === 'you') return better?.account ? { ...s, account: better.account } : s;
      // Keep the name behind a repeat decision or receipt. New evidence still applies to that row.
      const merchant = s.repeats || s.matchedIds?.length ? s.merchant : better.merchant;
      if (s.needsReview === false || s.planned || s.shared) return { ...s, ...(payeeKey(s.merchant) === NOBODY && { merchant }), ...(better.account && { account: better.account }) };
      return { ...s, merchant, purpose: better.purpose, repeats: better.repeats, card: better.card, account: better.account,
        ...(better.purpose && { categoryId: better.categoryId, needsReview: undefined, place: undefined }) };
    });
}

/**
 * Reads what is new, and adds the payments in it. Returns how many were added, or nothing when it wasn't allowed to read.
 * `ledger` is asked again after reading, since the person may have turned this off or bought something meanwhile.
 */
export async function importMessages(ledger: () => MessageLedger, read: (since: number) => Promise<Message[]>, now = Date.now()): Promise<number | undefined> {
  const allowed = () => { const l = ledger(); return l.ready && !l.demo && l.readMessages; };
  if (!allowed()) return undefined;
  const last = Math.min(ledger().messagesReadAt, now);
  const again = last > 0 && ledger().readBy !== READER;
  const messages = await read(Math.max(Math.min(last - OVERLAP, again ? 0 : now), now - FIRST_READ_DAYS * DAY));
  if (!allowed()) return undefined;

  // A transient empty inbox must not consume the one chance to repair the previous reader's rows.
  if (again && !messages.length) return 0;
  const current = ledger();
  if (!last) waiting.delete(current.importSpends);
  const { payments, settle } = settling(messages, current.importSpends);
  const better = again ? readBetter(messages) : undefined;
  return keep(current, messages, { payments, settle: (rows) => settle(better ? sortedAgain(better(rows)) : rows) }, now);
}

function keep(ledger: Pick<MessageLedger, 'tell' | 'importSpends' | 'importBatch'>, messages: Message[], { payments, settle }: ReturnType<typeof settling>, readAt?: number): number {
  const facts: Told[] = [];
  const spends: Spend[] = [];
  for (const m of messages) {
    // Parse each message once and share the result between `toldBy` and spending extraction.
    const parsed = paymentFromMessage(m) ?? null;
    for (const f of toldBy(m, parsed)) facts.push(f);
    if (parsed && !parsed.moved) spends.push(parsed.spend);
  }
  // Filter reversals before counting additions. Attach orders and refunds only to the complete ledger.
  const incoming = payments(spends);
  if (ledger.importBatch) return ledger.importBatch(incoming, facts, readAt, settle).added;
  ledger.tell(facts);
  return ledger.importSpends(incoming, readAt, settle).added;
}

/** Adds what emails from banks say. They come a handful at a time, and each is safe to add twice. */
export const importMail = (ledger: Pick<MessageLedger, 'tell' | 'importSpends' | 'importBatch'>, messages: Message[]) => keep(ledger, messages, settling(messages, ledger.importSpends));

export type FirstLook = MoneyNoticed & { spends: Spend[] };

/**
 * What onboarding asks "is this right?" about, and the payments it draws its first true thing from. It only looks: it
 * stores nothing and doesn't count as a read, so it works before setup is finished and the normal import still starts
 * from 90 days back. Call it only once the person has said yes.
 */
export async function firstLook(read: (since: number) => Promise<Message[]>, now = Date.now()): Promise<FirstLook> {
  const messages = await read(now - FIRST_READ_DAYS * DAY);
  const spends = messages.flatMap((m) => spendFromMessage(m) ?? []);
  return { ...noticeMoney(messages, new Date(now)), spends: settling(messages).settle(mergeSpends([], spends).ledger) };
}
