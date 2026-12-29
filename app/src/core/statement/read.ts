import { refIn } from '../bankMessages.ts';
import { isCard, statementBank, statementCard } from '../banks.ts';
import { detailsIn } from '../details.ts';
import { isFinance, NO_BUDGET, placeOf } from '../merchants.ts';
import { pageDates, periodOf } from './dates.ts';
import { cells, heading, joined, linesOf, type Layout } from './table.ts';
import type { Spend } from '../types.ts';

/** Coordinates in PDF points from the top left. Nothing from a page is persisted. */
export type Word = { text: string; x: number; y: number; w: number };
type Entry = {
  day: string; date?: Word[]; card?: boolean; account?: string; uncertain?: boolean; note: string; words: Word[]; ref?: string; out?: number; in?: number; unsigned?: number; balance?: number;
};
type Candidate = { spend: Spend; paise: number };
export type Check = { debit: number; balance: number | null; dated: boolean };
export type Extracted = { at: string; merchant: string; amount: number; check?: Check };
export type Statement = {
  proved: Spend[]; pending: Candidate[]; unchecked: string[]; checked: number; partial: boolean; picture: boolean;
};

function money(text: string) {
  const m = /^(?:₹|rs\.?|inr)?\s*(\()?\s*(-?)(\d{1,8}|\d{1,3}(?:,\d{2,3})*,\d{3})(?:\.(\d{1,2}))?(\))?\s*(?:\(?(dr|cr)\.?\)?)?$/i.exec(text.trim());
  if (!m || !!m[1] !== !!m[5]) return;
  const n = Number(m[3].replaceAll(',', '')) * 100 + Number((m[4] ?? '').padEnd(2, '0'));
  const side = m[6]?.toLowerCase();
  if (n > 9_999_999_999 || (side === 'cr' && (m[1] || m[2]))) return;
  return m[1] || m[2] || side === 'dr' ? -n : n;
}

type Cells = ReturnType<typeof cells> & { card?: boolean; account?: string; section?: number };
const hasAmount = (c: Cells) => c.in || c.out || c.amount || c.balance;

function amounts(cols: Cells) {
  let out = money(joined(cols.out)) || undefined, incoming = money(joined(cols.in)) || undefined;
  let unsigned: number | undefined;
  const printed = joined(cols.amount);
  const side = joined(cols.side);
  const n = money(printed);
  if (n) {
    const dr = n < 0 || /^dr\.?$/i.test(side), cr = /cr\.?\)?$/i.test(printed) || /^cr\.?$/i.test(side);
    if (dr) out = Math.abs(n);
    if (cr) incoming = Math.abs(n);
    if (!dr && !cr) {
      if (cols.card) out = n;
      else unsigned = n;
    }
  }
  if (out && /(?:dr\.?\)?|\))$/i.test(joined(cols.out))) out = Math.abs(out);
  const uncertain = !!(out && incoming) || (out ?? 0) < 0 || (incoming ?? 0) < 0 || /cr\.?\)?$/i.test(joined(cols.out))
    || (!!side && !/^(dr|cr)\.?$/i.test(side));
  return { out, in: incoming, unsigned, uncertain };
}

const openingLabel = /^(?:opening bal(?:ance)?|op\.? bal|bal(?:ance)? (?:b\/?f(?:wd)?|brought forward|as (?:on|of))|brought forward|b\/f)\b/i;
function openingAt(line: Word[], layout?: Layout) {
  if (!openingLabel.test(joined(line))) {
    if (layout?.balance === undefined) return;
    const row = cells(line, layout);
    if (!openingLabel.test(joined(row.note)) || row.out || row.in || row.amount) return;
  }
  for (let i = Math.max(1, line.length - 3); i < line.length; i++) {
    const printed = joined(line.slice(i));
    const n = money(printed);
    if (n !== undefined && /[.,]|dr|cr|₹|inr|rs/i.test(printed)) return { n, words: line.slice(i), line };
  }
}

function showMoney(words: Word[] | undefined, visible: Map<Word, string>) {
  if (!words || money(joined(words)) === undefined) return;
  for (const w of words) visible.set(w, w.text.replace(/^\((?=\d)/, '-').replace(/[()]/g, ''));
}

const cardHeading = /^(?:(?:primary|add[ -]?on|supplementary|credit) )?(?:credit )?card\s*(?:no\.?|number|ending|[:#*x\d])/i;
const cardCredit = /\b(?:payment (?:received|thank you)|(?:credit )?card bill payment|refund|reversal|autopay payment)\b/i;
const purchaseTotal = /^(?:total (?:of )?(?:retail )?purchases?|(?:retail )?purchases? total)\b\s*(?:\(INR\))?\s*:?\s*/i;

function readTables(pages: Word[][][], visible: Map<Word, string>) {
  let layout: Layout | undefined;
  let opening: ReturnType<typeof openingAt>;
  let account: string | undefined;
  let card = false;
  let section = 0;
  let cardLine = '';
  let cardAccount: string | undefined;
  const totals: { account?: string; amount?: number }[] = [];
  const tables = pages.map(lines => {
    const data: Cells[] = [];
    for (let i = 0; i < lines.length; i++) {
      const line = lines[i];
      const full = joined(line);
      if (cardHeading.test(full)) {
        cardLine = full;
        if (account) cardAccount = statementCard(account, full);
        section++;
        continue;
      }
      if (purchaseTotal.test(full)) {
        const printed = full.replace(purchaseTotal, '');
        const amount = money(printed || joined(lines[i + 1]));
        if (!printed && amount !== undefined) i++;
        totals.push({ account: cardAccount, amount });
        continue;
      }
      if (/^(?:(?:available |total )?(?:credit limit|cash limit|(?:reward )?points)|(?:domestic|international) transactions|(?:minimum |total )?amount due|payment due date|statement date|customer (?:no|id)|cardholder|credit available)\b/i.test(full)) continue;
      const start = /\b(?:bal(?:ance)?|brought|b\/f)\b/i.test(full) && openingAt(line, layout);
      if (start) {
        if (!card) opening ??= start;
        continue;
      }
      const head = heading(lines, i, visible);
      if (head) {
        const title = layout ? '' : lines.slice(0, i).map(joined).join('\n');
        if (!layout) account = statementBank(title);
        layout = head.layout;
        card = layout.amount !== undefined && layout.balance === undefined
          && (card || !!cardLine || /\b(?:credit card|card statement|credit limit|reward points)\b/i.test(title));
        if (card && account) cardAccount = statementCard(account, cardLine || title);
        i = head.end;
        continue;
      }
      if (!layout || /^(?:statement summary|transaction totals?|(?:grand |page |sub ?)?totals?|closing balance|page \d|end of statement|carried forward|balance c\/?f)\b/i.test(full)) continue;
      const row: Cells = cells(line, layout);
      if (card) Object.assign(row, { card, account: cardAccount, section });
      data.push(row);
    }
    return data;
  });
  if (opening && layout?.balance !== undefined) {
    showMoney(opening.words, visible);
    for (const w of opening.line) if (/^(?:opening|balance|brought|forward)$/i.test(w.text)) visible.set(w, w.text);
  }
  return { tables, opening: opening?.n, account, totals };
}

function combine(a: Cells, b: Cells): Cells {
  return { ...a, ...b, date: a.date, note: [...(a.note ?? []), ...(b.note ?? [])] };
}

/** Locate fields on the page. A recognised column alone never makes its contents safe to publish. */
export function locate(pages: Word[][], today = new Date(Date.now() + 5.5 * 3_600_000).toISOString().slice(0, 10)) {
  const visible = new Map<Word, string>();
  const lines = pages.map(linesOf);
  const period = periodOf(lines[0]?.slice(0, 25).map(joined) ?? [], today);
  const { tables, opening, account, totals } = readTables(lines, visible);
  const entries: Entry[] = [];
  const missed = new Set<string>();
  let partial = pages.some(p => !p.length);
  let previous: string | undefined;
  let fragment: Cells | undefined;
  let lastSection: number | undefined;
  for (const data of tables) {
    const date = pageDates(data.map(c => joined(c.date)), period);
    for (let i = 0; i < data.length; i++) {
      let cols = data[i];
      if (cols.section !== lastSection) {
        if (fragment) partial = true;
        fragment = undefined;
        previous = undefined;
        lastSection = cols.section;
      }
      const next = data[i + 1];
      let printed = joined(cols.date);
      if (printed && next?.date && next.section === cols.section && (!hasAmount(cols) || !hasAmount(next))) {
        const combined = printed + (/[./-]$/.test(printed) ? '' : ' ') + joined(next.date);
        if (date(combined)) {
          printed = combined;
          cols = combine(cols, next);
          i++;
        }
      }
      if (fragment) {
        if (printed) partial = true;
        else {
          cols = combine(fragment, cols);
          printed = joined(cols.date);
        }
        fragment = undefined;
      }
      if (printed && date(printed) && !hasAmount(cols)) {
        fragment = cols;
        continue;
      }
      const note = joined(cols.note);
      const last = entries.at(-1);
      if (!printed && !hasAmount(cols)) {
        if (note && last && last.note.length < 512) {
          last.note += (/[/-]$/.test(last.note) ? '' : ' ') + note;
          last.words.push(...cols.note!);
        }
        continue;
      }
      if (printed) previous = date(printed);
      const day = previous;
      const balance = money(joined(cols.balance));
      const { out, in: incoming, unsigned, uncertain } = amounts(cols);
      if (cols.card && cardCredit.test(note)) continue;
      if (!day || (!printed && !note)) {
        if (hasAmount(cols)) {
          partial = true;
          if (last) last.balance = undefined;
        }
        continue;
      }
      if (!out && !incoming && !unsigned) {
        missed.add(day);
        entries.push({ day, balance, note: '', words: [] });
        continue;
      }
      if (!printed && (cols.card || balance === undefined)) {
        entries.push({ day, card: cols.card, account: cols.account, uncertain: true, note, words: [], out, in: incoming, unsigned });
        continue;
      }
      if (cols.date) visible.set(cols.date[0], day);
      const value = date(joined(cols.value));
      if (value) visible.set(cols.value![0], value);
      for (const k of ['balance', 'out', 'in', 'amount'] as const) showMoney(cols[k], visible);
      if (cols.side && /^(?:dr|cr)\.?$/i.test(joined(cols.side))) visible.set(cols.side[0], joined(cols.side));
      entries.push({ day, date: cols.date, card: cols.card, account: cols.account, uncertain, note, words: cols.note ?? [], ref: joined(cols.ref), out, in: incoming, unsigned, balance });
    }
  }
  if (fragment) partial = true;
  if (entries.length > 1 && (entries[0].day > entries.at(-1)!.day || reversedDay(entries, opening))) entries.reverse();
  const totalsMatch = totals.every(total => {
    const purchases = entries.filter(e => e.card && (totals.length === 1 || e.account === total.account));
    return total.amount === purchases.reduce((sum, e) => sum + (e.out ?? 0), 0);
  });
  return { entries, opening, account, missed, partial, visible, totalsMatch };
}

function reconciles(before: number | undefined, row: Entry, debit = row.out) {
  return before !== undefined && row.balance !== undefined && !!(debit || row.in)
    && before - (debit ?? 0) + (row.in ?? 0) === row.balance;
}

function reversedDay(entries: Entry[], opening?: number) {
  return opening !== undefined && !reconciles(opening, entries[0]) && entries.every((row, i) =>
    row.day === entries[0].day && reconciles(i + 1 === entries.length ? opening : entries[i + 1].balance, row));
}

export function payment(row: Entry, account?: string): Candidate | undefined {
  account = row.account ?? account;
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
  const card = row.card || method === 'POS' || (!!account && isCard(account));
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
    if (row.card && row.in && !row.out) continue;
    const read = answer?.get(row);
    const candidate = candidates[i];
    const incoming = row.unsigned && before !== undefined && before + row.unsigned === row.balance;
    const debit = row.out ?? (read && !incoming ? row.unsigned : undefined);
    // Cards have no balance. Require a second reading of this day and paise, plus every printed purchase total.
    const valid = !row.uncertain && (row.card ? !!read && fields.totalsMatch : incoming || reconciles(before, row, debit));
    before = row.balance;
    if (valid) result.checked++;
    else missed.add(row.day);
    if (!candidate || incoming) continue;
    const spend = candidate.spend;
    if (spend.ref && uses.get(spend.ref)! > 1) delete spend.ref;
    // The balance distinguishes equal purchases even when a shorter statement starts mid-day.
    const key = ['bank', spend.account, row.day, candidate.paise, row.balance ?? spend.ref ?? spend.merchant].join('-');
    const n = (seen.get(key) ?? 0) + 1;
    seen.set(key, n);
    spend.id = key + '-' + n;
    if (valid && (!answer || read)) result.proved.push(spend);
    else {
      if (answer && !read) result.partial = true;
      result.pending.push(candidate);
    }
  }
  result.unchecked = [...missed];
  return result;
}
