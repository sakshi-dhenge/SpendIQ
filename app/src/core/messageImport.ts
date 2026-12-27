import { gap, MINUTE, sameMessage, spendFromMessage, type Message } from './bankMessages.ts';
import { mergeSpends } from './money.ts';
import { noticeMoney, type MoneyNoticed } from './moneyIn.ts';
import { asPaid } from './share.ts';
import type { Spend } from './types.ts';

const DAY = 86_400_000;
export const FIRST_READ_DAYS = 90;
/** Read a little of the last visit again, because a message can reach the inbox after the one behind it. */
const OVERLAP = 10 * MINUTE;

export type MessageLedger = {
  ready: boolean;
  demo: boolean;
  spends: Spend[];
  /** The person's switch. */
  readMessages: boolean;
  /** When messages were last read, in epoch milliseconds. 0 means never. */
  messagesReadAt: number;
  importSpends(s: Spend[]): { added: number; duplicates: number };
  /** Gives a payment the person told us about the reference their bank sent for it. */
  setRef(id: string, ref: string): void;
  setMessagesReadAt(at: number): void;
};

/** They said "biryani, 500" in the app, chose Buy and paid. The bank then names the shop, so only the amount and time can match. */
const toldUs = (told: Spend, paid: Spend) =>
  (told.source === 'moment' || told.source === 'voice' || told.source === 'manual') &&
  !told.ref && told.amount === paid.amount && gap(paid, told) >= -10 * MINUTE && gap(paid, told) <= 120 * MINUTE;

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

  const { importSpends, setRef, setMessagesReadAt } = ledger();
  const spends = ledger().spends.map(asPaid);
  const fresh: Spend[] = [];
  const matched = new Set<string>();
  /** A payment already here. Its message must not be taken for another purchase of the same amount. */
  const refs = new Set(spends.flatMap((s) => s.ref ?? []));
  for (const paid of messages.map(spendFromMessage)) {
    if (!paid || (paid.ref && refs.has(paid.ref)) || [...spends, ...fresh].some((s) => sameMessage(s, paid))) continue;
    if (paid.ref) refs.add(paid.ref);
    const told = spends.find((s) => !matched.has(s.id) && toldUs(s, paid));
    if (!told) {
      fresh.push(paid);
      continue;
    }
    matched.add(told.id);
    if (paid.ref) setRef(told.id, paid.ref);
  }
  const added = fresh.length ? importSpends(fresh).added : 0;
  setMessagesReadAt(now);
  return added;
}

export type FirstLook = MoneyNoticed & { spends: Spend[] };

/**
 * What onboarding asks "is this right?" about, and the payments it draws its first true thing from. It only looks: it
 * stores nothing and doesn't count as a read, so it works before setup is finished and the normal import still starts
 * from 90 days back. Call it only once the person has said yes.
 */
export async function firstLook(read: (since: number) => Promise<Message[]>, now = Date.now()): Promise<FirstLook> {
  const messages = await read(now - FIRST_READ_DAYS * DAY);
  const spends: Spend[] = [];
  for (const paid of messages.map(spendFromMessage)) if (paid && !spends.some((s) => sameMessage(s, paid))) spends.push(paid);
  return { ...noticeMoney(messages, new Date(now)), spends: mergeSpends([], spends).ledger };
}
