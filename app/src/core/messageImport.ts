import { toldBy, type Fact } from './accounts.ts';
import { accountIn, byMail, isCard } from './banks.ts';
import { arrivalFromMessage, MONEY, orderFromMessage, paidAt, refundFromMessage, paymentFromMessage, type Message, type Order, type Refund } from './bankMessages.ts';
import { NOBODY, payeeKey, sortedAgain } from './learned.ts';
import { knownPayee } from './merchants.ts';
import { mergeSpends, type Payment } from './money.ts';
import { creditFromMessage, noticeMoney, type MoneyNoticed } from './moneyIn.ts';
import { monthlyLoans } from './repeats.ts';
import { paidOf } from './share.ts';
import type { Spend, Told } from './types.ts';

const DAY = 86_400_000;
/** Six months, for the texts and the emails alike, so an earlier month has both. */
export const FIRST_READ_DAYS = 183;
/** Raise this when the rules for reading or sorting get better. Payments already read are then put right once. */
export const READER = 8;
/** Read a little of the last visit again, because a message can reach the inbox after the one behind it. */
const OVERLAP = 10 * 60_000;

export type MessageLedger = {
  ready: boolean;
  demo: boolean;
  /** The person's switch. */
  readMessages: boolean;
  /** When messages were last read, in epoch milliseconds. 0 means never. */
  messagesReadAt: number;
  spends?: Spend[];
  told?: Told[];
  /** The `READER` that read them. */
  readBy?: number;
  importSpends(s: Spend[], readAt?: number, settle?: (rows: Spend[]) => Spend[]): { added: number; duplicates: number };
  /** Saves new payments, bank facts and read timestamp in one store update when the store supports it. */
  importBatch?(s: Spend[], told: Told[], readAt?: number, settle?: (rows: Spend[]) => Spend[]): { added: number; duplicates: number };
  /** Keeps what the banks said about balances, limits and card bills. */
  tell(told: Told[]): void;
};

const time = (s: Spend) => Date.parse(s.at);
/** Money that came is remembered from this much, so that pay and what comes every month from home can be told. */
const LARGER = 2000;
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
function giveBack(rows: Payment[], r: Refund): Payment[] {
  const from = rows.filter((s) => {
    if (s.source === 'plan' || time(s) < r.at - REFUND_DAYS * DAY) return false;
    if (r.ref && s.ref === r.ref) return time(s) <= r.at + DAY;
    return time(s) <= r.at && sameShop(s.merchant, r.merchant);
  });
  // Two equal refunds can arrive days apart. Pair each with the closest confirmation, never a different reference.
  const echoes = from.flatMap((s) => (s.refunded?.ids ?? []).flatMap((id) => {
    const [at, amount, ref] = id.replace(/-(?:mail|shop)$/, '').split('-');
    const gap = Math.abs(Number(at) - r.at);
    const late = r.shop || id.endsWith('-shop') ? TOLD_TWICE_DAYS * DAY : DAY;
    if (Number(amount) !== r.amount || (ref && r.ref ? ref !== r.ref : gap > late)) return [];
    if (r.mail && id.endsWith(MAILED) && r.original && s.at.slice(0, 10) !== r.original) return [];
    return [{ s, id, gap: ref && ref === r.ref ? -1 : gap }];
  })).sort((a, b) => a.gap - b.gap);
  const prior = echoes[0]?.s;
  const previous = echoes[0]?.id;
  const left = (s: Spend) => paidOf(s) - (s.refunded?.amount ?? 0);
  const ref = r.ref && from.find((s) => s.ref === r.ref);
  const fits = from.filter((s) => (!r.orderId || s.orderId === r.orderId) &&
    (!r.item || (s.item && payeeKey(s.item) === payeeKey(r.item))) &&
    (!r.original || s.at.slice(0, 10) === r.original) && (s === prior || left(s) >= r.amount));
  const candidates = fits.filter((s) => left(s) === r.amount);
  const pool = candidates.length ? candidates : fits;
  // A recent order the shop actually described is stronger evidence for a return than an unnamed swipe.
  const ordered = pool.filter((s) => (s.orderId || s.item) && time(s) >= r.at - 14 * DAY);
  // For an anonymous partial credit, allow time for the shop and bank to process it.
  const settled = pool.filter((s) => !s.refunded && time(s) <= r.at - 2 * DAY && time(s) >= r.at - 14 * DAY);
  const paid = ref || (prior && fits.includes(prior) ? prior : newest(ordered) ?? newest(settled) ?? newest(pool));
  if (!paid || (paid !== prior && left(paid) < r.amount)) return rows;
  // Disconnecting mail must not undo a refund that a text confirmed too.
  const id = previous && (!previous.endsWith(MAILED) || r.mail) ? previous : `${r.at}-${r.amount}${r.ref ? '-' + r.ref : ''}${r.mail ? MAILED : r.shop ? '-shop' : ''}`;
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
function nameThing(rows: Payment[], o: Order, later: Order[]): Payment[] {
  const near = rows.filter((s) => s.source !== 'plan' && time(s) <= o.at + DAY && time(s) >= o.at - ORDER_DAYS * DAY &&
    (o.amount === undefined || paidOf(s) === o.amount) && sameShop(s.merchant, o.shop));
  if (near.some((s) => (o.orderId && s.orderId === o.orderId && (!o.item || s.item)) ||
    (!o.orderId && o.item && s.item && (s.item.startsWith(o.item) || o.item.startsWith(s.item))))) return rows;
  const fits = near.filter((s) => (!s.orderId || !o.orderId || s.orderId === o.orderId) && (!s.item || s.item === o.item));
  if (!near.length && o.amount) later.push(o);
  if (fits.length !== 1 || (!o.amount && near.length !== 1)) return rows;
  return rows.map((s) => s === fits[0] ? { ...s, ...(o.item && { item: o.item }), ...(o.orderId && { orderId: o.orderId }) } : s);
}

type Ledger = Pick<MessageLedger, 'tell' | 'importSpends' | 'importBatch' | 'spends' | 'told'>;

/** A debit removed from spending still left its bank, even if it came straight back. */
function movements(facts: Fact[], old: Fact[], spends: Spend[], previous: Spend[]) {
  const moved = new Set<string>();
  if (!spends.length && !facts.some((t) => t.arrival || t.kind === 'paid')) return moved;
  const arrivals = new Map<string, number>();
  const cards = new Set<string>();
  const key = (s: { at: string; amount: number }) => s.at.slice(0, 10) + ':' + s.amount;
  for (const t of [...old, ...facts]) {
    if (t.kind === 'in' && t.arrival && t.ref) arrivals.set(t.ref, t.amount);
    if (t.kind === 'paid') cards.add(key(t));
  }
  if (!cards.size && !arrivals.size) return moved;
  const possible = new Map<string, Spend | null>();
  const move = (s: Spend, kind: 'bill paid' | 'out') => {
    if (moved.has(s.id)) return;
    moved.add(s.id);
    facts.push({ kind, account: s.account!, at: s.at, amount: paidOf(s), ref: s.ref });
  };
  const pending = new Map(spends.map((s) => [s.id, s]));
  const check = (s: Spend) => {
    if (s.source !== 'sms' || !s.ref || !s.account || isCard(s.account) || touched(s)) return;
    if (arrivals.get(s.ref) === paidOf(s)) move(s, 'out');
    else if (s.merchant === 'Unknown payee' && cards.has(key(s))) {
      const prior = possible.get(key(s));
      possible.set(key(s), prior === undefined || prior?.ref === s.ref ? s : null);
    }
  };
  for (const s of previous) {
    pending.delete(s.id);
    check(s);
  }
  for (const s of pending.values()) check(s);
  for (const s of possible.values()) if (s) move(s, 'bill paid');
  return moved;
}

/** What the rest of the messages say about payments, old and new. Each is safe to apply twice. */
function settling(messages: Message[], ledger?: Ledger) {
  const write = ledger?.importSpends;
  const facts: Fact[] = [];
  const spends: Payment[] = [];
  const refunds: Refund[] = [];
  const orders: Order[] = [];
  for (const m of messages) {
    const parsed = paymentFromMessage(m) ?? null;
    const numbers = toldBy(m, parsed);
    facts.push(...numbers);
    if (parsed && !parsed.moved) {
      const limit = numbers.find((f) => f.kind === 'limit');
      spends.push(limit && !limit.via ? { ...parsed.spend, limitAfter: limit.amount } : parsed.spend);
    }
    const arrived = !parsed && arrivalFromMessage(m);
    if (arrived) {
      const credit = numbers.find((f) => f.kind === 'in');
      if (credit) credit.arrival = true;
      else {
        const balance = numbers.find((f) => f.kind === 'balance');
        if (balance) facts.push({ ...balance, ...arrived, kind: 'in', arrival: true });
      }
    }
    const pay = parsed ? undefined : creditFromMessage(m);
    const came = pay?.amount ?? numbers.find((f) => f.kind === 'in')?.amount ?? (arrived ? arrived.amount : 0);
    const account = accountIn(m.from, m.text);
    if (account && !isCard(account) && (came >= LARGER || parsed?.moved === 'own account')) {
      facts.push(came >= LARGER ? { kind: 'came', account, at: paidAt(m.text, m.at), amount: came, ...(pay && { pay: pay.salary ? 'said' as const : 'company' as const }), ...(byMail(m.from) && { via: 'mail' as const }) } : { kind: 'own', account, at: parsed!.spend.at, amount: parsed!.spend.amount, ...(byMail(m.from) && { via: 'mail' as const }) });
    }
    const refund = refundFromMessage(m);
    // A referenced bank reversal is already a matched movement, not another order's refund.
    if (refund && !(arrived && /\brevers(?:al|ed)\b/i.test(m.text))) refunds.push(refund);
    const order = orderFromMessage(m);
    if (order) orders.push(order);
  }
  const moved = movements(facts, ledger?.told ?? [], spends, ledger?.spends ?? []);
  const payments = (rows: Payment[], ids = moved) => ids.size ? rows.filter((s) => !ids.has(s.id)) : rows;
  const settle = (rows: Spend[]) => {
    const later: Order[] = [];
    const pending = write && waiting.get(write);
    const items = pending ? [...pending, ...orders] : orders;
    // A ledger without a snapshot first exposes earlier payments here.
    const remove = ledger && !ledger.spends ? movements(facts, [], [], rows) : moved;
    const named = items.reduce((all, o) => nameThing(all, o, later), payments(rows, remove));
    const result = monthlyLoans(refunds.reduce(giveBack, named));
    if (write && items.length) waiting.set(write, later.slice(-50));
    return result;
  };
  return { incoming: payments(spends), facts, settle };
}

/** Puts right what an older reader made of these messages: names it misread, and payments that weren't spending. */
function readBetter(messages: Message[], incoming: Payment[]) {
  const now = new Map(incoming.map((s) => [s.id, s]));
  const receipts = new Set<string>();
  const gone = new Set<string>();
  for (const m of messages) {
    if (/\b(?:recharge successful|payment .{1,40}received for)\b/i.test(m.text) && !refundFromMessage(m)) {
      const amount = m.text.match(new RegExp(MONEY, 'i'))?.[1];
      if (amount) receipts.add(`${m.at}-${Math.round(Number(amount.replace(/,/g, '')))}`);
    }
    const paid = paymentFromMessage(m);
    // An unreadable message, or a different SMS in the same millisecond, cannot erase a payment.
    if (!paid) continue;
    if (paid.moved) gone.add(paid.spend.id);
  }
  return (rows: Payment[]) => {
    const revised: Payment[] = rows
      .filter((s) => s.source !== 'sms' || touched(s) || now.has(s.id) || !gone.has(s.id))
      .map((s) => {
        if (s.refunded) {
          const ids = s.refunded.ids.filter((id) => !receipts.has(id));
          if (ids.length !== s.refunded.ids.length) s = withRefunds(s, ids);
        }
        const better = s.source === 'sms' ? now.get(s.id) ?? s.matchedIds?.filter((id) => id.startsWith('sms:')).map((id) => now.get(id.slice(4))).find(Boolean) : undefined;
        if (!better || s.place?.by === 'you') return better?.account ? { ...s, account: better.account } : s;
        // Keep the name behind a repeat decision or receipt. New evidence still applies to that row.
        const merchant = s.repeats || s.matchedIds?.length ? s.merchant : better.merchant;
        if (s.needsReview === false || s.planned || s.shared) return { ...s, ...(payeeKey(s.merchant) === NOBODY && { merchant }), ...(better.account && { account: better.account }) };
        return { ...s, merchant, limitAfter: better.limitAfter, purpose: better.purpose, repeats: better.repeats, card: better.card, account: better.account,
          ...(better.purpose && { categoryId: better.categoryId, needsReview: undefined, place: undefined }) };
      });
    // The normal import recognises both old inbox IDs, so replay just the untouched card alerts against one another.
    const cards = revised.filter((s) => s.source === 'sms' && s.limitAfter !== undefined && !touched(s));
    const merged = mergeSpends([], cards).ledger;
    if (merged.length === cards.length) return revised;
    const before = new Set(cards);
    const after = new Map(merged.map((s) => [s.id, s]));
    return revised.flatMap((s) => before.has(s) ? after.get(s.id) ?? [] : s);
  };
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
  const batch = settling(messages, current);
  const better = again ? readBetter(messages, batch.incoming) : undefined;
  return keep(current, { ...batch, settle: (rows) => batch.settle(better ? sortedAgain(better(rows)) : rows) }, now);
}

function keep(ledger: Ledger, { incoming, facts, settle }: ReturnType<typeof settling>, readAt?: number): number {
  if (ledger.importBatch) return ledger.importBatch(incoming, facts, readAt, settle).added;
  const result = ledger.importSpends(incoming, readAt, settle);
  ledger.tell(facts);
  return result.added;
}

/** Adds what emails from banks say. They come a handful at a time, and each is safe to add twice. */
export const importMail = (ledger: Ledger, messages: Message[]) => keep(ledger, settling(messages, ledger));

export type FirstLook = MoneyNoticed & { spends: Spend[] };

/**
 * What onboarding asks "is this right?" about, and the payments it draws its first true thing from. It only looks: it
 * stores nothing and doesn't count as a read, so it works before setup is finished and the normal import still starts
 * from `FIRST_READ_DAYS` back. Call it only once the person has said yes.
 */
export async function firstLook(read: (since: number) => Promise<Message[]>, now = Date.now()): Promise<FirstLook> {
  const messages = await read(now - FIRST_READ_DAYS * DAY);
  const { incoming, settle } = settling(messages);
  return { ...noticeMoney(messages, new Date(now)), spends: settle(mergeSpends([], incoming).ledger) };
}
