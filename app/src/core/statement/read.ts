import { refIn } from '../bankMessages.ts';
import { accountIn, isCard } from '../banks.ts';
import { detailsIn } from '../details.ts';
import { isFinance, NO_BUDGET, placeOf } from '../merchants.ts';
import type { Spend } from '../types.ts';

/** Coordinates in PDF points from the top left. Nothing from a page is persisted. */
export type Word = { text: string; x: number; y: number; w: number };
type Column = 'serial' | 'date' | 'note' | 'ref' | 'value' | 'out' | 'in' | 'balance' | 'amount';
type Layout = Partial<Record<Column, number>>;
type Entry = {
  day: string; note: string; words: Word[]; ref?: string; out?: number; in?: number; unsigned?: number; balance?: number;
};
type Candidate = { spend: Spend; paise: number };
export type Check = { debit: number; balance: number; dated: boolean };
export type Extracted = { at: string; merchant: string; amount: number; check?: Check };
export type Statement = {
  proved: Spend[]; pending: Candidate[]; unchecked: string[]; checked: number; partial: boolean; picture: boolean;
};

const labels: [Column, RegExp][] = [
  ['serial', /^(?:s|sr|sno|serial)$/], ['date', /^(?:txn|tran|transaction|trn)?date$/], ['note', /^(?:narration|description|particulars|remarks|details|transactionremarks|transactiondetails)$/],
  ['ref', /^(?:chq|cheque|ref|reference|refno|chqno|chqrefno|instrument)$/], ['value', /^(?:value|valuedt|valuedate)$/],
  ['out', /^(?:withdrawals?|debits?|dr)(?:amt|amount|inr)?$/], ['in', /^(?:deposits?|credits?|cr)(?:amt|amount|inr)?$/],
  ['balance', /^(?:closing|running|available)?bal(?:ance)?(?:inr)?$/], ['amount', /^(?:amount|amt)(?:inr)?$/],
];

function heading(words: Word[]): Layout | undefined {
  const columns: Layout = {};
  const keys = words.map((word) => word.text.toLowerCase().replace(/[^a-z]/g, ''));
  for (let i = 0; i < words.length; i++) {
    const pair = keys[i] + keys[i + 1];
    const joined = keys[i] && keys[i + 1] && labels.find(([, re]) => re.test(pair))?.[0];
    const col = joined || labels.find(([, re]) => re.test(keys[i]))?.[0];
    if (col) columns[col] ??= words[i].x;
    if (joined) i++;
  }
  if (columns.date === undefined || columns.note === undefined) return;
  if (columns.out !== undefined && columns.in !== undefined) delete columns.amount;
  else if (columns.amount === undefined) return;
  return columns;
}

function linesOf(page: Word[]) {
  const lines: Word[][] = [];
  for (const w of [...page].sort((a, b) => a.y - b.y)) {
    const line = lines.at(-1);
    if (!line || w.y - line[0].y > 3) lines.push([w]);
    else line.push(w);
  }
  return lines.map((line) => line.sort((a, b) => a.x - b.x));
}

const months = 'jan feb mar apr may jun jul aug sep oct nov dec'.split(' ');
function date(text: string) {
  const m = /^(\d{1,2})[-/. ](\d{1,2}|[a-z]{3,9})[-/. ,]+(\d{4}|\d{2})$/i.exec(text.trim());
  if (!m) return;
  if (!/^(?:\d{1,2}|jan(?:uary)?|feb(?:ruary)?|mar(?:ch)?|apr(?:il)?|may|jun(?:e)?|jul(?:y)?|aug(?:ust)?|sep(?:tember)?|oct(?:ober)?|nov(?:ember)?|dec(?:ember)?)$/i.test(m[2])) return;
  const month = Number(m[2]) || months.indexOf(m[2].slice(0, 3).toLowerCase()) + 1;
  const year = Number(m[3]) + (m[3].length === 2 ? 2000 : 0);
  const d = new Date(Date.UTC(year, month - 1, Number(m[1])));
  if (year >= 2000 && month && d.getUTCMonth() === month - 1 && d.getUTCDate() === Number(m[1])) return d.toISOString().slice(0, 10);
}

/** Exact paise. A reference, phone number or other long run of digits cannot be an amount. */
function money(text: string) {
  const m = /^(?:₹|rs\.?|inr)?\s*(-?)(\d{1,8}|\d{1,3}(?:,\d{2,3})*,\d{3})(?:\.(\d{1,2}))?\s*(dr|cr)?\.?$/i.exec(text.trim());
  if (!m) return;
  const n = Number(m[2].replaceAll(',', '')) * 100 + Number((m[3] ?? '').padEnd(2, '0'));
  if (n <= 9_999_999_999) return m[1] || m[4]?.toLowerCase() === 'dr' ? -n : n;
}

function cells(line: Word[], layout: Layout) {
  const columns = (Object.entries(layout) as [Column, number][]).sort((a, b) => a[1] - b[1]);
  const result: Partial<Record<Column, Word[]>> = {};
  for (const word of line) {
    // A label can be centred over a wider amount. Leave room on its left, but keep long descriptions in their column.
    const [col] = columns.findLast(([, x], i) => word.x >= x - (i ? Math.min(18, (x - columns[i - 1][1]) / 3) : 0)) ?? columns[0];
    (result[col] ??= []).push(word);
  }
  return result;
}

const joined = (words: Word[] = []) => words.map((w) => w.text).join(' ');

/** Locate fields on the page. A recognised column alone never makes its contents safe to publish. */
export function locate(pages: Word[][]) {
  const visible = new Map<Word, string>();
  let layout: Layout | undefined;
  let opening: number | undefined;
  const entries: Entry[] = [];
  const missed = new Set<string>();
  let partial = false;
  let account: string | undefined;
  for (const page of pages) {
    const lines = linesOf(page);
    if (!lines.length) partial = true;
    if (!account && !entries.length) {
      const title = lines.slice(0, 20).map((l) => l.map((w) => w.text).join(' ')).join('\n').split(/\b(?:narration|particulars|remarks|description)\b/i)[0];
      const bank = title.match(/\b(HDFC|ICICI|SBI|State Bank of India|Axis|IDFC FIRST)\b/i)?.[1].toUpperCase();
      const sender = bank === 'HDFC' ? 'HDFCBK' : bank === 'STATE BANK OF INDIA' ? 'SBI' : bank;
      if (sender) account = accountIn(sender, title);
    }
    for (let i = 0; i < lines.length; i++) {
      const line = lines[i];
      const full = line.map((w) => w.text).join(' ');
      if (/^(?:opening balance|balance b\/?f|brought forward|balance as (?:on|of))\b/i.test(full)) {
        const printed = line.at(-1)!.text;
        if (!entries.length && !date(printed) && money(printed) !== undefined && /[.,]/.test(printed)) {
          opening = money(printed);
          visible.set(line.at(-1)!, printed);
          for (const word of line) if (/^(?:opening|balance|brought|forward)$/i.test(word.text)) visible.set(word, word.text);
        }
        continue;
      }
      let title = line;
      let head = heading(title);
      if (!head && /\b(?:date|narration|particulars|description|remarks)\b/i.test(full) && lines[i + 1] && !/\d/.test(full)) {
        title = [...line, ...lines[i + 1]];
        head = heading(title);
        if (head) i++;
      }
      if (head) {
        layout = head;
        for (const w of title) {
          if (/^(?:date|txn|transaction|tran|trn|narration|description|particulars|details|remarks|no|ref|cheque|chq|value|dt|withdrawals?|deposits?|debits?|credits?|dr|cr|closing|running|balance|bal|amount|amt|inr|ref\s?no|chq\.\/ref\.no|ref no\.\/cheque)\.?$/i.test(w.text))
            visible.set(w, w.text);
          if (/^\(INR\)$/i.test(w.text)) visible.set(w, 'INR');
        }
        continue;
      }
      if (!layout) continue;
      if (/^(?:statement summary|transaction total|closing balance|page \d|end of statement)/i.test(full)) continue;
      const cols = cells(line, layout);
      const day = date(joined(cols.date));
      const balance = money(joined(cols.balance));
      let out = money(joined(cols.out)), incoming = money(joined(cols.in)), unsigned: number | undefined;
      if (cols.amount) {
        const printed = joined(cols.amount);
        const n = money(printed);
        if (n !== undefined && n < 0) out = -n;
        else if (/cr\.?$/i.test(printed)) incoming = n;
        else unsigned = n;
      }
      const note = joined(cols.note);
      if (!day) {
        const last = entries.at(-1);
        if (!cols.date && note && !cols.out && !cols.in && !cols.balance && !cols.amount && last && last.note.length < 512) {
          last.note += (/[/-]$/.test(last.note) ? '' : ' ') + note;
          last.words.push(...cols.note!);
        } else if ((out || incoming || unsigned) && balance !== undefined) {
          partial = true;
          if (last) last.balance = undefined;
        }
        continue;
      }
      for (const k of ['date', 'value'] as const) {
        if (date(joined(cols[k]))) for (const w of cols[k]!) visible.set(w, w.text);
      }
      for (const k of ['balance', 'out', 'in', 'amount'] as const) {
        if (money(joined(cols[k])) !== undefined) for (const w of cols[k]!) visible.set(w, w.text);
      }
      if ((!out && !incoming && !unsigned) || (out && incoming) || (out ?? 0) < 0 || (incoming ?? 0) < 0) {
        missed.add(day);
        entries.push({ day, balance, note: '', words: [] });
        continue;
      }
      entries.push({ day, note, words: cols.note ?? [], ref: joined(cols.ref), out, in: incoming, unsigned, balance });
    }
  }
  if (entries.length > 1 && entries[0].day > entries.at(-1)!.day) entries.reverse();
  return { entries, opening, account, missed, partial, visible };
}

export function payment(row: Entry, account?: string): Candidate | undefined {
  const debit = row.out ?? row.unsigned;
  if (!debit || debit < 50) return;
  const note = row.note.trim();
  if (/\b(?:self(?! assessment)|selftransfer|own (?:bank )?(?:acct|account|a\/?c|transfer)|upi[ -]?lite|credit card (?:bill|payment)|cc payment|card autopay|wallet top[ -]?up)\b/i.test(note)) return;
  const method = note.match(/\b(?:UPI|NEFT|IMPS|RTGS|POS|ATM)\b/i)?.[0].toUpperCase() ?? '';
  const ref = refIn('Ref ' + (row.ref ?? '')) ?? refIn(note) ?? note.match(/\bUPI\b.*?[-/](\d{12})(?=$|[-/ ])/i)?.[1];
  const raw = note.replace(/^(?:TO TRANSFER|TRANSFER TO|BY TRANSFER)\s*[-:]?\s*/i, '')
    .replace(/^(?:UPI|NEFT|IMPS|RTGS|POS|VISA|ATM)\b[ /:-]*/i, '')
    .split(/[-/|]/).map((s) => s.replace(/\S*@\S*|\b\w*\d{4,}\w*\b/g, '').trim())
    .find((part) => /\p{L}/u.test(part) && !/^(?:dr|cr|p2[amp]m?|p2p|inb|to|transfer|payment|upi|txn|debit|purchase)$/i.test(part))?.slice(0, 60);
  const place = raw ? placeOf(raw) : undefined;
  const cash = method === 'ATM';
  const card = method === 'POS' || (!!account && isCard(account));
  const merchant = cash ? 'ATM cash' : place && place.sure ? place.name : raw || 'Unknown payee';
  const spend: Spend = {
    id: '', source: 'statement', at: row.day, merchant, amount: Math.round(debit / 100),
    categoryId: place ? place.categoryId : NO_BUDGET, ...(!place || !place.sure ? { needsReview: true } : {}),
    ...(place && isFinance(place.kind) && { purpose: place.kind }),
    ...(ref && { ref }), ...(account && { account }), ...(card && { card: true }),
    ...(raw && place?.sure && raw.toLowerCase() !== merchant.toLowerCase() && /^[a-z .&'-]+$/i.test(raw) && { written: raw }),
    ...detailsIn(note, { merchant, account, raw, card, cash }),
  };
  return { spend, paise: debit };
}

export function readStatement(pages: Word[][]): Statement {
  return checkRows(locate(pages), !pages.some((p) => p.length));
}

export type Fields = ReturnType<typeof locate>;

/** Credit rows are evidence for the next balance, never payments. Each answer must match one printed row, once. */
export function checkRows(fields: Fields, picture: boolean, answer?: Map<Entry, Extracted>): Statement {
  const { entries, opening, account, partial } = fields;
  const missed = new Set(fields.missed);
  const result: Statement = { proved: [], pending: [], unchecked: [], checked: 0, partial: partial || !entries.length, picture };
  const seen = new Map<string, number>();
  // A number repeated across rows can be an account or mandate number, not a unique bank reference.
  const candidates = entries.map((row) => payment(row, account));
  const uses = new Map<string, number>();
  for (const candidate of candidates) {
    const ref = candidate?.spend.ref;
    if (ref) uses.set(ref, (uses.get(ref) ?? 0) + 1);
  }
  let before = opening;
  for (const [i, row] of entries.entries()) {
    const read = answer?.get(row);
    const candidate = candidates[i];
    const incoming = row.unsigned && before !== undefined && before + row.unsigned === row.balance;
    const outgoing = row.unsigned && before !== undefined && before - row.unsigned === row.balance;
    const debit = row.out ?? (read && !incoming ? row.unsigned : undefined);
    const valid = !!incoming || (before !== undefined && row.balance !== undefined && !!(debit || row.in)
      && before - (debit ?? 0) + (row.in ?? 0) === row.balance);
    before = row.balance;
    if (valid) result.checked++;
    else missed.add(row.day);
    if (!candidate || incoming) continue;
    const spend = candidate.spend;
    if (spend.ref && uses.get(spend.ref)! > 1) delete spend.ref;
    // The balance distinguishes equal purchases even when a shorter statement starts mid-day.
    const key = ['bank', account, row.day, candidate.paise, row.balance ?? spend.ref ?? spend.merchant].join('-');
    const n = (seen.get(key) ?? 0) + 1;
    seen.set(key, n);
    spend.id = key + '-' + n;
    if (valid && (!answer || read)) result.proved.push(spend);
    else if (row.out || read || outgoing) {
      if (answer && !read) result.partial = true;
      result.pending.push(candidate);
    }
  }
  result.unchecked = [...missed];
  return result;
}
