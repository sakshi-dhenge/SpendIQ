import { accountsNow, remember } from '../src/core/accounts.ts';
import type { Message } from '../src/core/bankMessages.ts';
import { bankMail } from '../src/core/mail.ts';
import { importMail, importMessages, READER, type MessageLedger } from '../src/core/messageImport.ts';
import { dayKey, mergeSpends, type Payment } from '../src/core/money.ts';
import { paidOf } from '../src/core/share.ts';
import type { Spend, Told } from '../src/core/types.ts';
import { FIRST, type Person } from './life.ts';
import { mailbox, shopLetters, type Purchase } from './mailbox.ts';
import { END, type Broken } from './months.ts';
import type { Part } from './score.ts';

export const mailTitle = { found: 'Found', twice: 'Twice', joined: 'Wrong joins', refunds: 'Refunds', orders: 'Orders', balances: 'Balances', dues: 'Card dues' };
export type MailScores = Record<keyof typeof mailTitle, Part>;
const ways = ['texts first', 'email first', 'as delivered', 'handfuls', 'email twice', 'day 60'] as const;

/** The same two writes as the store. Keep the clock and all the reads separate for every run. */
async function read(way: typeof ways[number], texts: Message[], letters: Message[], statement: Spend[]) {
  let rows: Payment[] = [], facts: Told[] = [];
  const ledger: MessageLedger = {
    ready: true, demo: false, readMessages: true, messagesReadAt: 0, readBy: READER,
    tell: (told) => { facts = remember(facts, told); },
    importSpends(incoming, readAt, settle = (list) => list) {
      const merged = mergeSpends(rows, incoming);
      rows = settle(merged.ledger);
      if (readAt !== undefined) ledger.messagesReadAt = readAt;
      return { added: merged.added.length, duplicates: merged.duplicates.length };
    },
  };
  const sms = (messages: Message[]) => importMessages(() => ledger, async () => messages, messages.at(-1)?.at ?? END);
  const mail = (messages: Message[]) => importMail(ledger, messages);
  if (way === 'texts first') { await sms(texts); mail(letters); }
  if (way === 'email first') { mail(letters); await sms(texts); }
  if (way === 'email twice') { mail(letters); ledger.importSpends(statement); await sms(texts); mail(letters); }
  if (way === 'handfuls') {
    ledger.importSpends(statement);
    for (let i = 0; i < Math.max(texts.length, letters.length); i += 7) {
      if (i < texts.length) await sms(texts.slice(i, i + 7));
      if (i < letters.length) mail(letters.slice(i, i + 7));
    }
  }
  if (way === 'day 60' || way === 'as delivered') {
    const connected = way === 'day 60' ? +new Date(FIRST + 'T00:00:00') + 59 * 86_400_000 : 0;
    const arrives = (m: Message) => m.from.startsWith('mail:') ? Math.max(m.at, connected) : m.at;
    for (const m of [...texts, ...letters].sort((a, b) => arrives(a) - arrives(b))) {
      if (m.from.startsWith('mail:')) mail([m]); else await sms([m]);
    }
  }
  ledger.importSpends(statement);
  return { rows, accounts: accountsNow(facts, rows, new Date(END)) };
}

/** Follow each source row back to the event that generated it. A duplicate and a lost payment cannot cancel out. */
export async function checkMail(person: Person, broken: Broken[]) {
  const { texts, letters, purchases, bank, due, deadline, owed } = mailbox(person);
  for (const m of shopLetters(END)) if (bankMail(m)) broken.push({ who: person.who, rule: 'once', day: 'any', what: `an email from a shop was read: ${m.payload.headers![0].value}` });
  const byTime = (a: Message, b: Message) => a.at - b.at;
  const messages = letters.map((m) => bankMail(m)!).sort(byTime);
  texts.sort(byTime);
  const notes = new Set<string>();
  const ids = new Map<string, Purchase>();
  for (const p of purchases) {
    if (p.text) ids.set('text:' + p.text.rowId, p);
    if (p.mail) ids.set('sms:mail-' + p.mail.id, p);
    if (p.statement) ids.set('statement:' + p.statement.id, p);
  }
  const source = (id: string) => ids.get(id.replace(/^sms:sms-\d+-\d+-row-([^-]+).*$/, 'text:$1'));
  const scores = Object.fromEntries(Object.keys(mailTitle).map((k) => [k, [0, 0]])) as MailScores;
  let first: string[] | undefined;
  for (const way of ways) {
    const { rows, accounts } = await read(way, texts, messages, purchases.flatMap((p) => p.statement ?? []));
    const fail = (rule: Broken['rule'], what: string) => broken.push({ who: person.who, rule, day: way, what });
    const score = (k: keyof MailScores, ok: boolean) => { scores[k][0] += Number(ok); scores[k][1]++; };
    const seen = new Map<Purchase, Payment[]>();
    const snapshot = rows.map((row) => {
      const keys = [row.source + ':' + row.id, ...row.matchedIds ?? []].sort();
      const owners = new Set(keys.map(source).filter((x) => x !== undefined));
      const linked = [...owners].reduce((n, p) => n + Number(!!p.text) + Number(!!p.mail) + Number(!!p.statement), 0);
      if (keys.length !== linked || keys.some((k) => !source(k))) fail('once', `${row.merchant} ₹${paidOf(row)} has ${keys.length} of ${linked} sources`);
      score('joined', owners.size > 1);
      if (owners.size !== 1) fail('separate', `${row.merchant} ₹${paidOf(row)} belongs to ${owners.size} payments`);
      for (const owner of owners) seen.set(owner, [...seen.get(owner) ?? [], row]);
      return JSON.stringify([keys, row.at, row.ref, row.account, row.merchant, row.categoryId, row.card, row.purpose, row.repeats, row.needsReview, row.item, row.amount, row.refunded]);
    }).sort();
    for (const p of purchases) {
      const { paid } = p;
      const matches = seen.get(p) ?? [];
      const row = matches[0];
      const found = !!row && paidOf(row) === Math.round(paid.paid);
      score('found', found);
      score('twice', matches.length > 1);
      if (!found || row.amount !== Math.round(paid.paid) - Math.round(paid.refunded ?? 0) || row.item !== paid.order?.item || (paid.ref && p.text && row.ref !== paid.ref)) {
        fail('detail', `${paid.place} ₹${paid.paid} on ${dayKey(new Date(paid.at))}, got ${row?.merchant} ₹${row?.amount}, ${row?.item ?? 'no item'}`);
      }
      if (p.text && p.mail && matches.length > 1) fail('once', `${paid.place} ₹${paid.paid} on ${dayKey(new Date(paid.at))} has ${matches.length} rows`);
      if (paid.refunded) score('refunds', matches.length === 1 && row.refunded?.amount === Math.round(paid.refunded) && row.amount === Math.round(paid.paid) - Math.round(paid.refunded));
      if (paid.order) score('orders', row?.item === paid.order.item);
    }
    score('balances', accounts.inBank === bank);
    if (accounts.inBank !== bank) {
      // Both alerts can arrive after the balance even though the debit was already included.
      const at = Date.parse(accounts.banks[0]?.at);
      const late = purchases.filter((p) => p.paid.from === person.main && p.paid.at < at &&
        (!p.text || p.text.at > at) && (!p.mail || Number(p.mail.internalDate) > at) &&
        Date.parse(seen.get(p)?.[0]?.at ?? '') > at);
      const gap = bank - (accounts.inBank ?? 0);
      if (!late.length || gap !== late.reduce((n, p) => n + Math.round(p.paid.paid), 0)) fail('detail', `Expected ₹${bank} in the bank, got ₹${accounts.inBank}`);
      else notes.add(`${person.who} on ${dayKey(new Date(at))} is ₹${gap} low. The balance already included a debit whose alerts came later without a payment time.`);
    }
    if (person.credit) {
      const right = accounts.onCards === owed && accounts.next?.left === due && accounts.next.due === dayKey(new Date(deadline));
      score('dues', right);
      if (!right) notes.add(`${person.who} owes ₹${owed}, ₹${due} of it by ${dayKey(new Date(deadline))}. The app says ₹${accounts.onCards}, and ₹${accounts.next?.left} by ${accounts.next?.due}.`);
    }
    snapshot.push(JSON.stringify([accounts.banks, accounts.cards.map((c) => [c.account, c.owed, c.since, c.bill, c.limit])]));
    if (first) {
      const diff = snapshot.findIndex((s, i) => s !== first![i]);
      if (diff >= 0 || snapshot.length !== first.length) fail('mailOrder', `${first[diff]} vs ${snapshot[diff]}`);
    } else first = snapshot;
  }
  const both = purchases.filter((p) => p.mail && p.text).length;
  return { scores, notes: [...notes], letters: letters.length, both, only: purchases.filter((p) => !p.text).length, payments: purchases.length, ways: ways.length };
}
