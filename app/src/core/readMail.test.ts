import assert from 'node:assert/strict';
import { test } from 'node:test';
import { voiceOut } from '../ai/outbound.ts';
import { accountsNow, remember } from './accounts.ts';
import { spendFromMessage, type Message } from './bankMessages.ts';
import { sampleBox } from './mailSample.ts';
import { FIRST_READ_DAYS, importMail, withoutMailRefunds } from './messageImport.ts';
import { fromMail, mergeSpends, onlyMail } from './money.ts';
import { MailError, mailSince, readMail, troubleOf, type Mailbox, type Opened } from './readMail.ts';
import { DEMO_NOW, seedSpends, seedTold } from './seed.ts';
import { paidOf } from './share.ts';
import type { Spend, Told } from './types.ts';

// Invented payments, in the banks' wording.
const at = (time: string) => new Date(`2026-12-28T${time}`).getTime();
const text = (time: string, amount: number, shop: string, ref?: string, rowId = time): Spend =>
  spendFromMessage({ rowId, from: 'VM-HDFCBK-S', at: at(time), text: ref ? `Sent Rs.${amount}.00\nFrom HDFC Bank A/C *1234\nTo ${shop}\nOn 28/12/26\nRef ${ref}` : `Spent Rs.${amount} On HDFC Bank Card 1234 At ${shop} On 2026-12-28:${time}` })!;
const email = (id: string, time: string, amount: number, shop: string, ref?: string): Spend =>
  spendFromMessage({ rowId: id, from: 'mail:HDFC', at: at(time), text: ref ? `Rs.${amount}.00 has been debited from account 1234 to VPA shop@ybl ${shop} on 28-12-26.\nYour UPI transaction reference number is ${ref}.` : `Rs.${amount}.00 is debited from your HDFC Bank Credit Card ending 1234 towards ${shop} on 28 Dec, 2026 at ${time}.` })!;
const merged = (...groups: Spend[][]) => groups.reduce<Spend[]>((rows, g) => mergeSpends(rows, g).ledger, []);

test('a payment told by a text and an email is one, whichever comes first', () => {
  for (const [a, b] of [[text('10:00:00', 240, 'SWIGGY', '634512345678'), email('m1', '10:00:09', 240, 'SWIGGY', '634512345678')], [text('10:00:00', 422, 'SWIGGY'), email('m2', '10:00:09', 422, 'SWIGGY LIMITED')]]) {
    for (const rows of [merged([a], [b]), merged([b], [a])]) {
      assert.equal(rows.length, 1);
      assert.equal(onlyMail(rows[0]), false);
      // Reading either of them again changes nothing.
      assert.equal(merged(rows, [a], [b]).length, 1);
    }
  }
});

test('two equal payments stay two, and one only an email told stays its own', () => {
  const texts = [text('10:00:00', 50, 'RAVI TEA'), text('10:04:00', 50, 'RAVI TEA', undefined, 'b')];
  const mails = [email('m1', '10:00:08', 50, 'RAVI TEA'), email('m2', '10:04:07', 50, 'RAVI TEA')];
  assert.equal(merged(texts, mails).length, 2);
  assert.equal(merged(mails, texts).length, 2);
  const small = email('m3', '12:00:00', 20, 'SHARMA TEA STALL', '634512345699');
  const rows = merged(texts, mails, [small]);
  assert.deepEqual(rows.filter(onlyMail).map((s) => s.id), ['mail-m3']);
  // A known reference with another amount is not that payment.
  assert.equal(merged([text('10:00:00', 240, 'SWIGGY', '634512345678')], [email('m4', '10:00:09', 999, 'SWIGGY', '634512345678')]).length, 2);
});

test('money that came in, a balance and a bill told twice are counted once', () => {
  const told = (kind: Told['kind'], time: string, amount: number, more: Partial<Told> = {}): Told => ({ kind, account: 'HDFC', at: `2026-12-28T${time}`, amount, ...more });
  const now = new Date('2026-12-28T20:00:00');
  const base = [told('balance', '09:00:00', 1000), told('in', '10:00:00', 500), told('in', '10:00:12', 500, { via: 'mail' })];
  assert.equal(accountsNow(remember([], base), [], now).inBank, 1500);
  assert.equal(accountsNow(remember(remember([], [base[0], base[2]]), [base[1]]), [], now).inBank, 1500);
  // The bill is texted, paid in part, and then emailed again as a reminder.
  const bill = { account: 'HDFC 34', due: '2027-01-05' };
  const all = remember([], [told('bill', '08:00:00', 6000, bill), told('paid', '11:00:00', 4000, { account: 'HDFC 34' }), told('bill', '15:00:00', 6000, { ...bill, via: 'mail' })]);
  assert.equal(accountsNow(all, [], now).onCards, 2000);
});

const box = (count: number, fail?: (id: string, tries: number) => number | undefined): Mailbox & { asked: string[] } => {
  const asked: string[] = [];
  const all = Array.from({ length: count }, (_, i) => `e${i}`);
  return {
    asked,
    list: async (_q, page) => { const from = Number(page ?? 0); return { ids: all.slice(from, from + 100), ...(from + 100 < count && { next: String(from + 100) }) }; },
    get: async (id) => { asked.push(id); const status = fail?.(id, asked.filter((x) => x === id).length); if (status) throw new MailError(status); return { id, internalDate: '0', payload: {} }; },
  };
};
const none = async () => {};

test('new emails are opened once, a handful at a time, and nothing is lost when Gmail says to slow down', async () => {
  const b = box(130, (id, tries) => (id === 'e40' && tries < 3 ? 429 : undefined));
  const got: Opened[] = [];
  assert.equal(await readMail(b, 0, new Set(['e0', 'e1']), (o) => got.push(o), () => true, none), true);
  const ids = got.flatMap((o) => o.ids);
  assert.equal(ids.length, 128);
  assert.equal(new Set(ids).size, 128);
  assert.ok(got.length > 5);
  await assert.rejects(readMail(box(5, () => 401), 0, new Set(), () => assert.fail('nothing was read'), () => true, none), (e: MailError) => e.status === 401);
});

test('it stops at once when told to', async () => {
  let handfuls = 0;
  assert.equal(await readMail(box(60), 0, new Set(), () => { handfuls++; }, () => handfuls < 2, none), false);
  assert.equal(handfuls, 2);
});

test('the first read goes back a month, and later ones a little behind the last', () => {
  const now = at('12:00:00');
  assert.equal(mailSince(0, now), now - FIRST_READ_DAYS * 86_400_000);
  assert.equal(mailSince(now - 3_600_000, now), now - 3_600_000 - 2 * 86_400_000);
});

test('the sample inbox adds the three small payments, counts nothing twice and refuses the fake', async () => {
  let spends: Spend[] = seedSpends;
  let told = seedTold;
  let forged = 0;
  const messages: Message[] = [];
  const ledger = {
    tell: (t: Told[]) => { told = remember(told, t); },
    importSpends: (s: Spend[], _at?: number, settle: (r: Spend[]) => Spend[] = (r) => r) => { const r = mergeSpends(spends, s); spends = settle(r.ledger); return { added: r.added.length, duplicates: r.duplicates.length }; },
  };
  const now = new Date(DEMO_NOW);
  const before = accountsNow(told, spends, now);
  await readMail(sampleBox('asha@example.com', now, 0), mailSince(0, now.getTime()), new Set(), (o) => { messages.push(...o.messages); forged += o.forged; importMail(ledger, o.messages); }, () => true);
  assert.deepEqual([messages.length, forged], [9, 1]);
  assert.deepEqual(spends.filter(fromMail).map((s) => [s.merchant, paidOf(s)]).sort(), [['Fresh Juice Corner', 35], ['Rapido', 45], ['Sharma Tea Stall', 20]]);
  assert.equal(spends.length, seedSpends.length + 3);
  const after = accountsNow(told, spends, now);
  assert.deepEqual([after.inBank, after.onCards, after.next], [before.inBank, before.onCards, before.next]);
});

test('whatever Google answers, there is a reason to show', () => {
  const said = (code: string) => troubleOf(Object.assign(new Error('Google could not open Gmail'), { code }));
  assert.deepEqual([said('MAIL_10'), said('MAIL_8_28444'), said('MAIL_16_28433')].map((x) => [x.why, x.code]), [['setup', '10'], ['setup', '8 28444'], ['closed', '16 28433']]);
  assert.deepEqual([said('MAIL_7'), troubleOf(new MailError(403)), troubleOf(new TypeError('Network request failed'))].map((x) => [x.why, x.code]), [['other', '7'], ['other', '403'], ['other', '']]);
});

test('a late email is the same payment, and two shops we know never are', () => {
  assert.equal(merged([text('10:00:00', 422, 'SWIGGY')], [email('m1', '11:40:00', 422, 'SWIGGY LIMITED')]).length, 1);
  assert.equal(merged([text('10:00:00', 422, 'RAVI TEA')], [email('m1', '11:40:00', 422, 'SHARMA STORES')]).length, 2);
  assert.equal(merged([text('10:00:00', 50, 'SWIGGY')], [email('m1', '10:06:00', 50, 'RAPIDO')]).length, 2);
});

test('a bill without the card number is the bill of their only card, and with two cards it stays apart', () => {
  const bill = (account: string, time: string, via?: 'mail'): Told => ({ kind: 'bill', account, at: `2026-12-28T${time}`, amount: 6000, due: '2027-01-05', ...(via && { via }) });
  const now = new Date('2026-12-28T20:00:00');
  assert.equal(accountsNow(remember([], [bill('HDFC 34', '09:00:00'), bill('HDFC card', '11:00:00', 'mail')]), [], now).onCards, 6000);
  const two = accountsNow(remember([], [bill('HDFC 34', '09:00:00'), { ...bill('HDFC 82', '09:00:00'), amount: 100 }, bill('HDFC card', '11:00:00', 'mail')]), [], now);
  assert.deepEqual(two.cards.map((k) => k.account).sort(), ['HDFC 34', 'HDFC 82', 'HDFC card']);
});

test('a refund finds its payment in an older handful, and goes when what email added goes', async () => {
  let spends: Spend[] = [];
  const ledger = {
    tell: () => {},
    importSpends: (s: Spend[], _at?: number, settle: (r: Spend[]) => Spend[] = (r) => r) => { const r = mergeSpends(spends, s); spends = settle(r.ledger); return { added: r.added.length, duplicates: r.duplicates.length }; },
  };
  const words = (id: number) => (id === 0 ? 'A transaction reversal of Rs. 900.00 has been initiated to your HDFC Bank Credit Card ending 1234 From Merchant: MYNTRA'
    : `Rs.${id === 24 ? 900 : 100 + id}.00 is debited from your HDFC Bank Credit Card ending 1234 towards ${id === 24 ? 'MYNTRA' : `SHOP ${id}`} on 27 Dec, 2026 at 10:10:00.`);
  const headers = [{ name: 'Authentication-Results', value: 'mx.google.com; dmarc=pass header.from=hdfcbank.bank.in' }, { name: 'From', value: 'HDFC <alerts@hdfcbank.bank.in>' }];
  const opened: string[] = [];
  const inbox: Mailbox = {
    list: async () => ({ ids: Array.from({ length: 25 }, (_, i) => String(i)) }),
    get: async (id) => { opened.push(id); return { id, internalDate: String(at('12:00:00') - Number(id) * 3_600_000), payload: { mimeType: 'text/plain', headers, body: { data: Buffer.from(words(Number(id))).toString('base64url') } } }; },
  };
  // The text about it came too, so the payment stays when email goes, and only the refund is undone.
  spends = [spendFromMessage({ rowId: 'sms', from: 'VM-HDFCBK-S', at: at('12:00:00') - 24 * 3_600_000, text: 'Spent Rs.900 On HDFC Bank Card 1234 At MYNTRA On 2026-12-27:12:00:00' })!];
  await readMail(inbox, 0, new Set(), (o) => importMail(ledger, o.messages), () => true, none);
  assert.deepEqual([opened[0], opened.at(-1)?.length], ['24', 1]);
  const bought = () => spends.find((s) => s.merchant === 'Myntra')!;
  assert.deepEqual([bought().amount, paidOf(bought())], [0, 900]);
  spends = withoutMailRefunds(spends);
  assert.deepEqual([bought().amount, bought().refunded], [900, undefined]);
});

test('a name only an email told is kept from the voice that is not on the phone', () => {
  const rows = [text('10:00:00', 422, 'SWIGGY'), email('m1', '10:00:09', 700, 'RATNA STORES')];
  assert.equal(voiceOut(`₹700 was your biggest payment, to ${rows[1].merchant}.`, 'en-IN', rows), undefined);
  assert.ok(voiceOut('₹422 went to Swiggy.', 'en-IN', rows));
});
