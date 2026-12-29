import assert from 'node:assert/strict';
import { test } from 'node:test';
import { mergeSpends, type Payment } from '../money.ts';
import { examples } from './examples.ts';
import { readStatement } from './read.ts';
import { preview, restore, statementPdf } from './share.ts';

test('the running balance proves every debit, deposit and self transfer in four layouts, to the paisa', () => {
  const expected = [
    ['HDFC', 3, ['Swiggy']], ['ICICI', 1, ['Blinkit']], ['SBI', 2, ['Swiggy', 'Uber']], ['Axis', 2, ['BigBasket', 'Amazon']],
  ] as const;
  for (const [bank, n, names] of expected) {
    const s = readStatement(examples[bank]);
    assert.deepEqual([s.checked, s.unchecked, s.partial], [n, [], false], bank);
    const safe = preview(examples[bank], examples[bank].map(() => [640, 240]))!;
    assert.equal(safe.sheets.length, examples[bank].length);
    assert.doesNotMatch(statementPdf(safe.file), /@|Fatima|Demowala|Orchard|Lane|asha|okbank|DEMO0123456|123456789012|4111111111111111|9876543210|634712|Rainfield|634789012/i);
    assert.deepEqual(s.proved.map((r) => r.merchant), names);
    assert.ok(s.proved.every((r) => r.account === bank));
    assert.doesNotMatch(JSON.stringify(s), /@|4111111111111111|okbank|DEMO0123456/);
  }
  assert.equal(readStatement(examples.SBI).proved[0].ref, '634712340179');
  const changed = examples.HDFC[0].map((w) => w.text === '420.25' ? { ...w, text: '420.26' } : w);
  const result = readStatement([changed]);
  assert.deepEqual([result.proved, result.unchecked, result.pending.length], [[], ['2026-12-01'], 1]);
});

test('no text, headings or usable debits means no upload', () => {
  for (const pages of [[[]], [[{ text: 'Unknown', x: 10, y: 20, w: 32 }]]]) {
    const result = readStatement(pages);
    assert.equal(result.picture, !pages[0].length);
    assert.equal(preview(pages, [[640, 240]]), undefined);
  }
});

test('redraw all pages with just bars in private fields, and the same positions in the preview and PDF', () => {
  const page = preview(examples.IDFC, [[640, 240]])!;
  const body = statementPdf(page.file);
  assert.throws(() => statementPdf({ ...page.file }));
  const printed = page.sheets.flatMap((s) => s.marks.flatMap((m) => m.text ?? []));
  assert.deepEqual([...body.matchAll(/\((.*)\) Tj/g)].map((m) => m[1]), printed);
  assert.match(body, /MediaBox \[0 0 640 240\]/);
  assert.match(body, /20 208 24 6 re f/);
  assert.match(body, /530 150 Td \(9,840.25\) Tj/);
  for (const text of [printed.join(' '), Buffer.from(body).toString('latin1')]) {
    assert.doesNotMatch(text, /@|Fatima|Demowala|Orchard|Lane|asha|okbank|DEMO0123456|123456789012|4111111111111111|9876543210|634712|Rainfield|IDFC|SALARY/i);
    assert.match(text, /Swiggy/);
    assert.equal(text.match(/person_1/g)?.length, 2);
  }
});

test('Extract supplies direction on a layout with a single amount column. The phone proves paise, restores names and rejects inventions', () => {
  const local = readStatement(examples.IDFC);
  assert.deepEqual([local.proved.length, local.pending.length], [0, 3]);
  const page = preview(examples.IDFC, [[640, 240]])!;
  const answer = [
    { at: '2026-12-06', merchant: 'person_1', amount: 160, check: { debit: 16000, balance: 984025, dated: true } },
    { at: '2026-12-07', merchant: 'Swiggy', amount: 420, check: { debit: 42000, balance: 942025, dated: true } },
    { at: '2026-12-08', merchant: 'person_1', amount: 85, check: { debit: 8500, balance: 933525, dated: true } },
  ];
  const result = restore(page, [...answer, ...answer]);
  assert.equal(result.proved.length, 3);
  assert.deepEqual([result.checked, result.unchecked], [4, []]);
  assert.deepEqual([result.proved[0].merchant, result.proved[0].ref], ['Fatima Demowala', '634712340182']);
  // A page that begins in the middle of a payment can bring two names into one row. The numbers still say which it is.
  assert.equal(restore(page, [{ ...answer[1], merchant: 'person_1 Swiggy' }]).proved[0].merchant, 'Swiggy');
  const first = answer[0];
  for (const changed of [{ amount: 70 }, { at: '2026-12-08' }, { check: { ...first.check, debit: 16001 } },
    { check: { ...first.check, balance: 984026 } }, { check: { ...first.check, dated: false } }]) {
    const bad = restore(page, [{ ...first, ...changed }]);
    assert.equal(bad.proved.length, 0);
    assert.ok(bad.partial);
  }
});

test('a reply that disagrees with the page or its running balance is held for review, even on an otherwise readable table', () => {
  const answer = { at: '2026-12-01', merchant: 'Swiggy', amount: 420, check: { debit: 42025, balance: 958000, dated: true } };
  const page = preview(examples.HDFC, [[640, 240]])!;
  assert.equal(restore(page, [answer]).proved.length, 1);
  const missed = restore(page, [{ ...answer, amount: 99 }]);
  assert.deepEqual([missed.proved.length, missed.pending.length], [0, 1]);
  const changed = examples.HDFC[0].map((w) => w.text === '420.25' ? { ...w, text: '420.26' } : w);
  const bad = restore(preview([changed], [[640, 240]])!, [{ ...answer, check: { ...answer.check, debit: 42026 } }]);
  assert.deepEqual([bad.proved.length, bad.pending.length, bad.unchecked], [0, 1, ['2026-12-01']]);
});

const tea = (id: string, at: string, source: Payment['source'] = 'sms'): Payment =>
  ({ id, source, at: '2026-12-' + at, amount: 20, merchant: 'Tea stall', account: 'Axis', categoryId: 'food' });

test('three teas at the same shop, two already known, then the same statement and a partial overlap', () => {
  const messages = [tea('a', '01T09:00:00'), tea('b', '01T16:30:00')];
  const lines = ['one', 'two', 'three'].map((id) => tea(id, '01', 'statement'));
  for (const [first, second] of [[messages, lines], [lines, messages]]) {
    const r = mergeSpends(first, second);
    assert.equal(r.ledger.length, 3);
    assert.equal(r.duplicates.length, 2);
    assert.equal(mergeSpends(r.ledger, lines).ledger, r.ledger);
    assert.equal(mergeSpends(r.ledger, lines.slice(1)).ledger, r.ledger);
  }
  const other = mergeSpends(messages, [{ ...lines[0], merchant: 'Bookshop' }]);
  assert.equal(other.added.length, 1);
  assert.ok(other.added[0].possibleDuplicateOf);
});

test('a new opening balance on a shorter statement still identifies the no-reference card purchase', () => {
  const all = readStatement(examples.Axis).proved;
  const overlap = examples.Axis[0].filter((w) => w.y !== 90)
    .map((w) => w.text === '10,000.25' ? { ...w, text: '9,400.25' } : w);
  const part = readStatement([overlap]).proved;
  assert.equal(part.length, 1);
  assert.equal(part[0].ref, undefined);
  assert.equal(mergeSpends(all, part).ledger, all);
  assert.equal(mergeSpends(all, readStatement(examples.Axis).proved).ledger, all);
});

test('a repeated account number in the reference column cannot collapse two independent payments', () => {
  const page = examples.HDFC[0].filter((w) => w.y <= 90);
  const next = page.filter((w) => w.y === 90).map((w) => ({ ...w, y: 110, text: w.text === '9,580.00' ? '9,159.75' : w.text }));
  const payments = readStatement([[...page, ...next]]).proved;
  assert.deepEqual(payments.map((s) => s.ref), [undefined, undefined]);
  assert.equal(mergeSpends([], payments).ledger.length, 2);
  assert.equal(mergeSpends(payments, payments).ledger, payments);
});

test('a later exact reference has priority over an earlier identical amount', () => {
  const row = tea('a', '01T09:00:00');
  const ref = '634712340177';
  const result = mergeSpends([{ ...row, ref }], [tea('one', '01', 'statement'), { ...tea('two', '01', 'statement'), ref }]);
  assert.equal(result.ledger.length, 2);
  assert.deepEqual(result.ledger[0].matchedIds, ['statement:two']);
});

test('card posting uses calendar days and the same account, in either order', () => {
  const message = { ...tea('tx', '01T23:35:00'), card: true as const };
  const posted = tea('posted', '03', 'statement');
  for (const pair of [[message, posted], [posted, message]]) {
    const result = mergeSpends([], pair);
    assert.equal(result.ledger.length, 1);
    assert.equal(result.ledger[0].at, message.at);
  }
  for (const bad of [tea('late', '05', 'statement'), { ...posted, account: 'SBI' }]) {
    assert.equal(mergeSpends([message], [bad]).ledger.length, 2);
  }
});

test('the statement supplies the bank name and reference, the SMS the time, the email the item', () => {
  const sms = tea('sms-1-row-x', '01T18:30:00');
  const email = { ...tea('mail-a', '01T18:29:00'), item: 'Masala chai' };
  const line = { ...tea('statement', '01', 'statement'), written: 'Demo Cafe Ltd', ref: '634712340177' };
  for (const order of [[sms, email, line], [email, sms, line], [line, sms, email], [line, email, sms], [sms, line, email], [email, line, sms]]) {
    const { ledger } = mergeSpends([], order);
    assert.equal(ledger.length, 1);
    assert.deepEqual([ledger[0].at, ledger[0].item, ledger[0].written, ledger[0].ref], [sms.at, email.item, line.written, line.ref]);
  }
});
