import assert from 'node:assert/strict';
import { test } from 'node:test';
import { line } from './examples.ts';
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
