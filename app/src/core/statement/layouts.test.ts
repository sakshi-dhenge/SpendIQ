import assert from 'node:assert/strict';
import { test } from 'node:test';
import { examples, line } from './examples.ts';
import { locate, readStatement } from './read.ts';
import { preview, statementPdf } from './share.ts';

const heading = line(50, [20, 'Post Date'], [130, 'Description of Transaction'], [360, 'Paid Out'], [440, 'Paid In'], [530, 'Balance (INR)']);
const row = (y: number, date: string, balance: string) => line(y, ...(date ? [[20, date] as [number, string]] : []),
  [130, 'UPI/DR/BLINKIT'], [360, 'Rs. 20.25'], [440, '0.00'], [530, balance]);
const opening = line(35, [20, 'Balance B/F'], [530, '100.50 Cr']);

test('dates use the period across New Year, or the latest past occurrence, and a split date stays with its row', () => {
  const period = line(15, [20, 'Statement period 15-Dec-2024 to 14-Jan-2025']);
  const page = [...period, ...opening, ...heading, ...row(80, '31 Dec', '80.25'), ...row(100, '1 Jan', '60.00')];
  assert.deepEqual(readStatement([page]).proved.map(s => s.at), ['2024-12-31', '2025-01-01']);
  assert.equal(locate([[...heading, ...row(80, '31 Dec', '80.25')]], '2026-01-02').entries[0].day, '2025-12-31');
  for (const day of ['2026-12-01', '01-Dec-26', 'Dec 01, 2026', '01Dec2026', '01/12/26 12:02:36 PM', '01.12.2026']) {
    const rows = readStatement([[...opening, ...heading, ...row(80, day, '80.25 Cr'), ...row(100, '', '60.00')]]);
    assert.deepEqual(rows.proved.map(s => s.at), ['2026-12-01', '2026-12-01'], day);
  }
  for (const [a, b] of [['2026-', '12-01'], ['01-12-', '2026'], ['1 Dec', '2026']]) {
    assert.equal(readStatement([[...opening, ...heading, ...row(80, a, '80.25'), ...line(90, [20, b])]]).proved[0]?.at, '2026-12-01');
  }
});

test('only a valid day over 12 in the date column establishes month first, and only on that page', () => {
  const first = [...opening, ...heading, ...row(80, '12/01/2026', '80.25'), ...row(100, '12/22/2026', '60.00')];
  assert.deepEqual(locate([first, [...heading, ...row(80, '12/01/2027', '39.75')]]).entries.map(e => e.day),
    ['2026-12-01', '2026-12-22', '2027-01-12']);
  const bad = readStatement([[...opening, ...heading, ...row(80, '31-Feb-26', '80.25')]]);
  assert.ok(bad.partial);
  assert.equal(bad.proved.length, 0);
});

test('three heading lines, a branch and a direction column, and negative balances', () => {
  const page = [
    ...line(15, [20, 'Brought Forward'], [530, '10.00']),
    ...line(35, [20, 'Txn'], [110, 'Branch'], [200, 'Transaction'], [365, 'Amount'], [460, 'Dr/Cr'], [530, 'Closing']),
    ...line(45, [20, 'Date'], [110, 'Code'], [200, 'Particulars'], [530, 'Balance']),
    ...line(55, [365, '(INR)'], [530, '(INR)']),
    ...line(75, [20, '1 Dec 2026'], [110, '48295'], [200, 'UPI/Money/Branch/Paid'], [365, '₹20.25'], [460, 'Dr'], [530, '10.25 Dr']),
    ...line(90, [20, '2 Dec 2026'], [200, 'RECEIVED'], [365, 'INR 30.25'], [460, 'Cr'], [530, '20.00 Cr']),
    ...line(110, [200, 'Total'], [365, '50.50'], [530, '20.00']),
  ];
  const r = readStatement([page]);
  assert.deepEqual([r.checked, r.partial, r.proved.length], [2, false, 1]);
  const clean = preview([page], [[640, 240]])!;
  assert.doesNotMatch(statementPdf(clean.file), /48295|Money|Paid/);
  assert.doesNotMatch(clean.sheets[0].marks.filter(m => m.y >= 75).map(m => m.text).join(' '), /Branch/);
});

test('the same rules locate and reconcile different banks, including one outside the directory', () => {
  const expected = [
    ['Kotak', 'Kotak', 'Swiggy', 2], ['PNB', 'PNB', 'Blinkit'], ['Baroda', 'Bank of Baroda', 'Swiggy'],
    ['Canara', 'Canara', 'BigBasket'], ['Union', 'Union Bank', 'Amazon'], ['IndusInd', 'IndusInd', 'Swiggy,Uber', 2],
    ['Yes', 'Yes Bank', 'Blinkit'], ['Federal', 'Federal', 'Swiggy'], ['AU', 'AU', 'Uber'], ['Cooperative', undefined, 'Amazon'],
  ] as const;
  for (const [name, account, shops, checked = 1] of expected) {
    const r = readStatement(examples[name]);
    assert.deepEqual([r.checked, r.partial, r.unchecked, r.proved.map(s => s.merchant).join(',')], [checked, false, [], shops], name);
    assert.ok(r.proved.every(s => s.account === account), name);
  }
});

test('every invented PDF replaces private fields in both the drawn copy and the displayed text', () => {
  for (const [name, pages] of Object.entries(examples)) {
    const copy = preview(pages, pages.map(() => [640, 320]));
    assert.ok(copy, name);
    const body = Buffer.from(statementPdf(copy.file)).toString('latin1');
    const printed = copy.sheets.flatMap(s => s.marks.flatMap(m => m.text ?? []));
    assert.deepEqual([...body.matchAll(/\((.*)\) Tj/g)].map(m => m[1]), printed);
    // The fixed-width offsets in the PDF cross-reference table are structural, outside the page streams.
    for (const text of [printed.join(' '), body.split('\nxref\n')[0]]) {
      assert.doesNotMatch(text, /@|Fatima|Demowala|Orchard|Lane|asha|okbank|DEMO0|Rainfield|Folio|Customer|IFSC|\d{6}/i, name);
    }
  }
});

test('repeated headings and a footer do not break a payment across pages', () => {
  const first = [...heading, ...line(85, [20, '01-Dec-26'], [130, 'UPI/DR/634712340183/']), ...line(130, [20, 'Page 1 of 2'])];
  const second = [...heading, ...line(70, [130, 'Swiggy'], [360, '20.25'], [530, '80.25']),
    ...row(90, '02-Dec-26', '60.00'), ...line(120, [20, 'Opening Balance'], [530, '100.50'])];
  const result = readStatement([first, second]);
  assert.deepEqual([result.checked, result.unchecked, result.proved.map(s => s.merchant)], [2, [], ['Swiggy', 'Blinkit']]);
  assert.equal(result.proved[0].ref, '634712340183');
});

test('a debit without a provable direction or with conflicting columns is offered for review', () => {
  const unknown = examples.IDFC[0].filter(w => w.y !== 50 && w.y <= 90);
  const both = [...opening, ...heading, ...row(80, '01-Dec-26', '80.25').map(w => w.text === '0.00' ? { ...w, text: '1.00' } : w)];
  for (const page of [unknown, both]) {
    const r = readStatement([page]);
    assert.equal(r.pending.length, 1);
    assert.deepEqual(r.proved, []);
    assert.equal(r.unchecked.length, 1);
  }
});

test('a narration made of heading words on a new page is still covered', () => {
  const page1 = [...opening, ...heading, ...row(80, '01-Dec-26', '80.25')];
  const page2 = [...heading, ...line(80, [215, 'Branch Code']), ...row(95, '02-Dec-26', '60.00')];
  const p = preview([page1, page2], [[640, 240], [640, 240]])!;
  assert.equal(p.sheets[1].marks.filter(m => m.y === 80 && m.text).length, 0);
  assert.equal(readStatement([page1, page2]).checked, 2);
});

test('a dated opening balance and a short month in the period still prove a debit', () => {
  const page = [...line(20, [20, 'Statement period December 2024']), ...heading,
    ...line(70, [20, '01-Dec-24'], [130, 'Opening Balance'], [530, '100.50']), ...row(85, '2 Dec', '80.25')];
  const result = readStatement([page]);
  assert.deepEqual([result.unchecked, result.proved.map(s => s.at)], [[], ['2024-12-02']]);
});

test('a year inferred for a short day uses the whole date cell in the preview', () => {
  const page = [...line(20, [20, 'Statement period Dec 2024']), ...opening, ...heading, ...row(80, '1 Dec', '80.25')];
  const marks = preview([page], [[640, 240]])!.sheets[0].marks.filter(m => m.y === 80 && m.x < 130);
  assert.deepEqual(marks.map(m => [m.text, m.w]), [['2024-12-01', 19]]);
});

test('newest first within a single printed day needs an exact reverse balance chain', () => {
  const rows = readStatement([[...opening, ...heading, ...row(80, '01-Dec-26', '60.00'), ...row(95, '', '80.25')]]);
  assert.deepEqual([rows.checked, rows.proved.length, rows.unchecked], [2, 2, []]);
});
