import assert from 'node:assert/strict';
import { test } from 'node:test';
import { deflateSync } from 'node:zlib';
import { checkDocument } from '../src/pdf.ts';
import { cleanMerchant, cleanRef, indiaDay, readDay, readTime, rowsFromExtract, wholeRupees } from '../src/documents.ts';

const TODAY = '2026-12-26';
const NOW = new Date('2026-12-26T12:00:00Z');

test('printed dates become ISO days, day first, and doubtful ones say so', () => {
  const cases: [string, string | undefined, boolean][] = [
    ['03 Oct 2026', '2026-10-03', true], ['3-Dec-26', '2026-12-03', true], ['Dec 3, 2026', '2026-12-03', true], ['1st December 2026', '2026-12-01', true],
    ['03/10/2026', '2026-10-03', true], ['03.10.26', '2026-10-03', true], ['2026-10-03', '2026-10-03', true], ['24 Dec 2026, 08:52 PM', '2026-12-24', true],
    ['12/25/2026', '2026-12-25', false], ['24 Dec', '2026-12-24', false], ['24 Dec, 08:52 PM', '2026-12-24', false], ['28 Dec', '2025-12-28', false],
    ['Today, 9:41 AM', TODAY, false], ['Yesterday', '2026-12-25', false], ['30 Dec 2026', '2026-12-30', false],
    ['31 Feb 2026', undefined, false], ['', undefined, false], ['Order 88', undefined, false],
  ];
  for (const [printed, day, certain] of cases) assert.deepEqual(readDay(printed, TODAY), day && { day, certain }, printed);
  assert.equal(indiaDay(new Date('2026-12-25T19:00:00Z')), TODAY);
});

test('times and amounts', () => {
  assert.deepEqual(['08:52 PM', '12:05 am', '19:42', '7.05 p.m.', '99:10', ''].map(readTime), ['20:52:00', '00:05:00', '19:42:00', '19:05:00', undefined, undefined]);
  assert.deepEqual([499.5, '₹1,00,000.00', 'Rs. 250', -5, null, true, 'abc', Infinity, ''].map(wholeRupees), [500, 100000, 250, 0, 0, 0, 0, 0, 0]);
});

test('merchant names lose phone, account and card numbers', () => {
  const cases: [string, string][] = [
    ['ZOMATO LTD', 'ZOMATO LTD'], ['7-Eleven', '7-Eleven'], ['श्री साई किराणा', 'श्री साई किराणा'], ['Maxx Fitness', 'Maxx Fitness'],
    ['Rahul 9876543210@ybl', 'Rahul'], ['Acct XX1234 Rahul', 'Acct Rahul'], ['CARD 4111 1111 1111 1111 AMAZON', 'CARD AMAZON'],
    ['UPI/635402917730/SWIGGY', 'UPI SWIGGY'], ['swiggy@icici', 'swiggy'], ['Swiggy swiggy.rzp@icici', 'Swiggy'], ['50100012345678', ''],
  ];
  for (const [raw, clean] of cases) assert.equal(cleanMerchant(raw), clean, raw);
});

test('only real payment references are kept', () => {
  assert.equal(cleanRef('6354 0291 7730'), '635402917730');
  assert.equal(cleanRef('HDFCN52026120312'), 'HDFCN52026120312');
  for (const bad of ['50100012345678', '4111111111111111', 'XXXX1234', '9876543210', 'ORDER-1', 12]) assert.equal(cleanRef(bad), undefined);
});

test('statement rows we can’t fully trust are kept for review, and shared references are dropped', () => {
  const rows = rowsFromExtract('statement', {
    rows: [
      { date: '10/12/2026', payee: 'Zepto', debit: 100, reference: '501000123456' },
      { date: null, payee: 'Blinkit', debit: 200, reference: '501000123456' },
      { date: '11/12/2026', payee: 'UPI Lite top-up', debit: 500 },
      { date: '11/12/2026', payee: null, debit: 60 },
      { date: '11/12/2026', payee: 'Refund', debit: 0, credit: 90 },
      'junk',
    ],
  }, {}, NOW);
  assert.deepEqual(rows.map((r) => [r.at, r.merchant, r.amount, r.ref, r.review]), [
    ['2026-12-10', 'Zepto', 100, undefined, false],
    ['2026-12-10', 'Blinkit', 200, undefined, true],
    ['2026-12-11', 'UPI Lite top-up', 500, undefined, true],
    ['2026-12-11', 'Unknown payee', 60, undefined, true],
  ]);
});

test('failed UPI Lite payments are not spends, and a receipt is one spend', () => {
  const lite = rowsFromExtract('upi_lite', { rows: [
    { date: '24 Dec 2026', time: '5:15 PM', payee: 'Chai Point', debit: 40, status: 'Success' },
    { date: '24 Dec 2026', payee: 'Chai Point', debit: 40, status: 'Failed' },
  ] }, {}, NOW);
  assert.deepEqual(lite.map((r) => r.at), ['2026-12-24T17:15:00']);

  const receipt = { payee: 'Smart Bazaar', date: 'smudged', debit: '684.00', items: 'rice, dal' };
  const [row] = rowsFromExtract('receipt', receipt, { date: { confidence: 0.9, normalized_value: '2026-12-25' }, debit: { confidence: 0.95 } }, NOW);
  assert.deepEqual([row.at, row.amount, row.review, row.hint], ['2026-12-25', 684, false, 'Smart Bazaar: rice, dal']);
  assert.deepEqual(rowsFromExtract('receipt', { payee: null, debit: null }, {}, NOW), []);
});

test('PDF page limits include compressed pages alongside ordinary pages, even with an indirect length', async () => {
  const page = '<</Type\t/Page/Parent 1 0 R>>';
  const make = (n: number) => {
    const compressed = deflateSync(page.repeat(n));
    return Buffer.concat([Buffer.from('%PDF-1.7\n' + page + '\n2 0 obj<</Length 3 0 R/Type/ObjStm/Filter/FlateDecode>>stream\n'),
      compressed, Buffer.from('\r\nendstream\nendobj\n3 0 obj\n' + compressed.length + '\nendobj')]);
  };
  assert.equal((await checkDocument(make(14))).pages, 15);
  await assert.rejects(checkDocument(make(15)), { status: 413 });
});

test('PDFs with an unreadable compressed page count are refused even if a plain page is visible', async () => {
  const broken = Buffer.from('%PDF-1.7\n<</Type/Page>>\n2 0 obj<</Type/ObjStm/Filter/FlateDecode>>stream\nbroken\nendstream');
  await assert.rejects(checkDocument(broken), { status: 422 });
});

test('billing uses one page for pictures and ignores the PDF page tree itself', async () => {
  assert.equal((await checkDocument(Uint8Array.of(255, 216, 255))).pages, 1);
  const input = Buffer.from('prefix%PDF-1.7\n<</Type/Pages/Count 1>><</Type% comment\r\n/Page>>');
  assert.equal((await checkDocument(input.subarray(6))).pages, 1);
  await assert.rejects(checkDocument(Buffer.concat([input.subarray(6), Buffer.from('/Encrypt<<>>')])), { status: 422 });
});

test('hex escapes in PDF names cannot hide a page or an encryption entry', async () => {
  const file = Buffer.from('%PDF-1.7\n<</Type/Page>>' + '<</T#79pe/P#61ge>>'.repeat(15));
  await assert.rejects(checkDocument(file), { status: 413 });
  await assert.rejects(checkDocument(Buffer.from('%PDF-1.7\n<</Type/Page>>trailer<</#45ncrypt 3 0 R>>')), { status: 422 });
});

test('a card purchase keeps exact paise and an explicit null balance, never an invented zero', () => {
  const debit = { date: '01-Dec-26', debit: 420.25, balance: null };
  const rows = rowsFromExtract('statement', { rows: [debit, { ...debit, balance: 0 }, { ...debit, credit: 0.25 },
    { ...debit, balance: 'missing' }, { ...debit, date: null }, { ...debit, debit: null, credit: 54 }] }, {}, NOW);
  assert.deepEqual(rows.map(r => r.check), [
    { debit: 42025, balance: null, dated: true }, { debit: 42025, balance: 0, dated: true },
    undefined, undefined, { debit: 42025, balance: null, dated: false },
  ]);
});
