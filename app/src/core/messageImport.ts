import { spendFromMessage, type Message } from './bankMessages.ts';
import { mergeSpends } from './money.ts';
import { noticeMoney, type MoneyNoticed } from './moneyIn.ts';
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
  importSpends(s: Spend[], readAt?: number): { added: number; duplicates: number };
};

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

  const payments = messages.flatMap((m) => spendFromMessage(m) ?? []);
  return ledger().importSpends(payments, now).added;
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
  return { ...noticeMoney(messages, new Date(now)), spends: mergeSpends([], spends).ledger };
}
