import { shopNames } from '../names/shops.ts';
import { checkRows, locate, payment, type Extracted, type Fields, type Word } from './read.ts';

// The directory supplies public spellings. No free text from the narration enters the new document.
const shops = new Set(shopNames.filter(([kind, name]) => kind !== 'health' && /^[A-Za-z&.' -]{2,32}$/.test(name)).map(([, name]) => name));
const methods = new Set(['UPI', 'NEFT', 'POS', 'ATM', 'IMPS', 'RTGS', 'DR', 'CR']);
const copies = new WeakMap<object, string>();
type Mark = { x: number; y: number; w: number; text?: string };
export type Sheet = { width: number; height: number; marks: Mark[] };
type Entry = Fields['entries'][number];
const round = (n: number) => Math.round(n * 100) / 100;
export const sizeOf = (m: Mark) => round(Math.min(11, m.w / (0.6 * (m.text?.length || 1))));

/** Each run is in one of two states. A grey rectangle has no text object at all, even below it. */
function draw(m: Mark, height: number) {
  const y = round(height - m.y);
  if (!m.text) return `0.7 g ${m.x} ${y} ${m.w} 6 re f\n`;
  if (!/^[A-Za-z0-9.,&' _/-]+$/.test(m.text) || /\d{6}/.test(m.text)) throw new Error('Unsafe PDF text');
  return `0 g BT /F ${sizeOf(m)} Tf ${m.x} ${y} Td (${m.text}) Tj ET\n`;
}

function pdf(sheets: Sheet[]) {
  const objects = [
    '<< /Type /Catalog /Pages 2 0 R >>',
    `<< /Type /Pages /Count ${sheets.length} /Kids [${sheets.map((_, i) => (4 + 2 * i) + ' 0 R').join(' ')}] >>`,
    '<< /Type /Font /Subtype /Type1 /BaseFont /Courier >>',
  ];
  for (const { width, height, marks } of sheets) {
    const stream = marks.map((m) => draw(m, height)).join('');
    objects.push(`<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${width} ${height}] /Resources << /Font << /F 3 0 R >> >> /Contents ${objects.length + 2} 0 R >>`,
      `<< /Length ${stream.length} >>\nstream\n${stream}endstream`);
  }
  // The allow list is ASCII, so every character is exactly one byte.
  let body = '%PDF-1.4\n';
  let offsets = '0000000000 65535 f \n';
  objects.forEach((obj, i) => {
    offsets += String(body.length).padStart(10, '0') + ' 00000 n \n';
    body += `${i + 1} 0 obj\n${obj}\nendobj\n`;
  });
  return body + `xref\n0 ${objects.length + 1}\n${offsets}trailer\n<< /Size ${objects.length + 1} /Root 1 0 R >>\nstartxref\n${body.length}\n%%EOF\n`;
}

function mark(word: Word, text?: string): Mark {
  const { x, y, w } = word;
  return { x: round(x), y: round(y), w: round(Math.max(w, 1)), ...(text && { text }) };
}

/** Split a joined UPI narration in place. Codes, handles and any unrecognised words become bars. */
function narration(words: Word[], payee: string | undefined, marks: Map<Word, Mark[]>) {
  let named = false;
  for (const word of words) {
    const parts: Mark[] = [];
    for (const token of word.text.matchAll(/[^/|\s-]+/g)) {
      const raw = token[0].toUpperCase();
      let text: string | undefined;
      if (methods.has(raw)) text = raw;
      else if (payee && !named && !/@|\d{4}|^P2[AMP]/.test(raw) && /\p{L}/u.test(raw) && !/^(?:TO|TRANSFER|BY)$/.test(raw)) {
        text = payee;
        named = true;
      }
      const unit = word.w / word.text.length;
      parts.push(mark({ ...word, x: word.x + token.index * unit, w: token[0].length * unit }, text));
    }
    if (parts.length) marks.set(word, parts);
  }
}

/** Only recognise fields here. Direction, reconciliation and import are decided after Extract replies. */
export function preview(pages: Word[][], sizes: [number, number][]) {
  if (!pages.length || pages.length > 15 || pages.some((p) => !p.length) || sizes.length !== pages.length) return;
  if (sizes.some((s) => s.some((n) => !Number.isFinite(n) || n <= 0 || n > 5000))) return;
  const fields = locate(pages);
  const names = new Map<string, string>();
  const rows = new Set<Entry>();
  const marks = new Map<Word, Mark[]>();
  for (const entry of fields.entries) {
    if (entry.date && entry.date.length > 1) {
      const first = entry.date[0], last = entry.date.at(-1)!;
      marks.set(first, [mark({ ...first, w: last.x + last.w - first.x }, entry.day)]);
      for (const rest of entry.date.slice(1)) marks.set(rest, []);
    }
    const candidate = payment(entry, fields.account);
    const who = candidate?.spend.merchant;
    if (who && !shops.has(who) && !names.has(who)) names.set(who, 'person_' + (names.size + 1));
    const payee = who && (names.get(who) ?? who);
    narration(entry.words, payee, marks);
    if (payee) rows.add(entry);
  }
  if (!rows.size) return;
  const sheets = pages.map((page, i) => {
    const [width, height] = sizes[i].map(round);
    return { width, height, marks: page.flatMap((word) => {
      const allowed = fields.visible.get(word)?.replace(/^(?:₹|rs\.?|inr)\s*(?=\d)/i, '');
      // An ungrouped number could be an identifier. Do not allow it through even in a numeric column.
      const safe = allowed && !/\d{6}|[^A-Za-z0-9.,&' _/-]/.test(allowed) ? allowed : undefined;
      return marks.get(word) ?? [mark(word, safe)];
    }) };
  });
  if (sheets.some((s) => s.marks.some((m) => ![m.x, m.y, m.w].every(Number.isFinite) || m.x < 0 || m.y < 0 || m.x > s.width || m.y > s.height || m.w > s.width))) return;
  const file = Object.freeze({ uri: '', mime: 'application/pdf', name: 'payments.pdf' });
  copies.set(file, pdf(sheets));
  return { file, sheets, fields, rows };
}
export type Preview = NonNullable<ReturnType<typeof preview>>;

/** A picked file, even one with the same name, can never be uploaded as a statement. */
export function statementPdf(file: object): string {
  const body = copies.get(file);
  if (!body) throw new Error('Only a statement preview may be sent');
  return body;
}

/** Match numbers once. The returned payee may include a fragment of the previous page. */
export function restore(prepared: Preview, answer: Extracted[]) {
  const matched = new Map<Entry, Extracted>();
  const rows = [...prepared.rows];
  for (const row of answer) {
    const check = row.check;
    if (!check?.dated || row.amount !== Math.round(check.debit / 100)) continue;
    const entry = rows.find(e => !matched.has(e) && e.day === row.at && (e.card ? null : e.balance) === check.balance
      && check.debit === (e.out ?? e.unsigned));
    if (entry) matched.set(entry, row);
  }
  // Equal card purchases have no balance to tell them apart. A partial answer identifies neither.
  for (const e of rows) {
    if (!e.card || matched.has(e)) continue;
    for (const other of rows) if (other.card && other.day === e.day && other.out === e.out) matched.delete(other);
  }
  const result = checkRows(prepared.fields, false, matched);
  result.partial ||= matched.size !== answer.length;
  return result;
}
