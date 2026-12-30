import { rupees } from '../../core/format.ts';
import { meaning } from './switch.ts';

/**
 * An answer as it is written: paragraphs, short lists and a few words in bold. Everything that shows, says or keeps an answer
 * reads it here, so it looks the same everywhere, and anything else a model puts around its words is gone.
 */
export type Span = { text: string; bold?: true };
export type Block = { is: 'text' | 'item'; spans: Span[] };

const ITEM = /^(?:[-•*]|\d{1,2}[.)])\s+/;

const HINGLISH = /\b(?:hai|hain|ho|ka|ke|ki|ko|mein|me|se|par|kar\w*|rah\w*|nahi|yeh?|woh|toh|aur|kharch\w*|sakt\w*)\b/i;
/** "Yes, aap already keep more" is an English sentence with one word that isn't. */
const inOneTongue = (say: string) => say.replace(/[^.!?\n]*\baap\b[^.!?\n]*/g, (x) => (HINGLISH.test(x.replace(/\b(?:Aap|aap)\b/g, '')) || /[^\x00-\x7F₹’“”‘]/.test(x) ? x : x.replace(/\baap\b/g, 'you')));

/** Puts a model's own habits of writing into ours: no headings, tables or code, "- " for every kind of list, no minus before an amount. */
export function tidy(raw: string): string {
  // The model sometimes writes a new line as the letter n: "n n- **Card**".
  const lines = raw.replace(/\r|\\r/g, '').replace(/\\n/g, '\n').replace(/(?:^|\s+)(?:n\s+)*n\s?(?=- )/g, '\n').replace(/\s+n\s+n\s*(?=[^\sa-z])/g, '\n\n').replace(/`+/g, '').replace(/\[([^\]]+)\]\([^)]*\)/g, '$1').split('\n').map((line) => {
    const heading = /^\s*#{1,6}\s+(.*)$/.exec(line);
    let x = (heading ? `**${heading[1].replace(/\*/g, '').replace(/:$/, '')}**` : line).trim();
    const item = ITEM.test(x) && !/^\*\*/.test(x);
    if (item) x = x.replace(ITEM, '');
    x = x.replace(/__(.+?)__/g, '**$1**').replace(/(?<!\*)\*(?!\*)([^*\n]+)\*(?!\*)/g, '$1')
      .replace(/\s*[—–]\s*(?=\D)/g, ', ').replace(/[-−]\s?(?=₹)|(₹)\s?[-−]/g, '$1').replace(/\s+/g, ' ').trim();
    // A star that opens nothing would be read as a star.
    if ((x.match(/\*\*/g)?.length ?? 0) % 2) x = x.replace(/\*\*/g, '');
    return item && x ? `- ${x}` : x;
  });
  // What was left out of a row of sentences can leave its stops behind.
  return inOneTongue(lines.join('\n')).replace(/([।.!?])(?:[ \t]+[।.])+/g, '$1').replace(/।{2,}/g, '।').replace(/\n{3,}/g, '\n\n').replace(/(^|\n)(- [^\n]*)\n\n(?=- )/g, '$1$2\n').trim();
}

const same = (x: string) => x.toLowerCase().replace(/[^\p{L}\p{M}\d]+/gu, ' ').trim();
/** What to ask next stands under the words as something to tap. A model also writes it at the end of them, and one question they are asked stays. */
export function apart(say: string, next: string[]): { say: string; next: string[] } {
  const asks: string[] = [];
  const offered = new Set(next.map(same));
  let rest = say.trimEnd();
  for (let m; (m = /(?:^|(?<=[.!?।]\**)\s+|\n+)([^.!?।\n]+[?？])$/u.exec(rest)) && !m[1].startsWith('- ');) { asks.unshift(m[1].trim()); rest = rest.slice(0, m.index).trimEnd(); }
  if (!rest || !asks.length || (asks.length === 1 && !offered.has(same(asks[0])))) return { say, next };
  return { say: rest, next: next.length ? next : asks.slice(0, 2) };
}

const LONG = 34;
const HOLDS = 2;
/** A paragraph longer than a glance becomes several, two sentences in each. Lists and short ones stay as they are. */
export function inParts(say: string): string {
  return say.split('\n').map((line) => {
    if (line.startsWith('- ') || line.split(/\s+/).length <= LONG) return line;
    const sentences = line.split(/(?<=[.!?।]\**)\s+(?=[\p{L}\p{N}₹*"“])/u).reduce<string[]>((all, x) => {
      const last = all.at(-1);
      // Bold that runs over two sentences stays in one piece, and "Rs." ends nothing.
      if (last !== undefined && ((last.match(/\*\*/g)?.length ?? 0) % 2 || /\b(?:Rs|vs|No|approx)\.$/i.test(last))) all[all.length - 1] = `${last} ${x}`;
      else all.push(x);
      return all;
    }, []);
    if (sentences.length <= HOLDS) return line;
    const parts: string[] = [];
    for (let i = 0; i < sentences.length; i += HOLDS) parts.push(sentences.slice(i, i + HOLDS).join(' '));
    return parts.join('\n\n');
  }).join('\n');
}

export function blocksOf(say: string): Block[] {
  return say.split('\n').filter((x) => x.trim()).map((line): Block => {
    const item = line.startsWith('- ');
    const spans = (item ? line.slice(2) : line).split(/(\*\*[^*]+\*\*)/).filter(Boolean)
      .map((x): Span => (x.startsWith('**') ? { text: x.slice(2, -2), bold: true } : { text: x }));
    return { is: item ? 'item' : 'text', spans };
  });
}
/** The first sentence by itself, when others follow it: it is the answer, and they explain it. */
export function ledBy(blocks: Block[], most: number): Block[] {
  const [first, ...rest] = blocks;
  if (first?.is !== 'text') return blocks;
  const all = flat(first);
  const end = /^.{12,}?[.?!।](?=\s+\S)/s.exec(all)?.[0].length ?? 0;
  if (!end || end > most) return blocks;
  const cut: [Span[], Span[]] = [[], []];
  let at = 0;
  for (const x of first.spans) {
    const here = Math.max(0, Math.min(x.text.length, end - at));
    if (here) cut[0].push({ ...x, text: x.text.slice(0, here) });
    if (here < x.text.length) cut[1].push({ ...x, text: cut[1].length ? x.text.slice(here) : x.text.slice(here).trimStart() });
    at += x.text.length;
  }
  return [{ is: 'text', spans: cut[0] }, { is: 'text', spans: cut[1].filter((x) => x.text) }, ...rest];
}
const AMOUNT = /^((?:(?:about|around|करीब|लगभग|सुमारे|साधारण)\s)?₹[\d,.]*\d(?:\s(?:lakh|crore|लाख|करोड़|कोटी))?)(?:\s((?:a|per|each)\s(?:month|year)|हर महीने|महीने में|महीना|महिन्याला|दर महिन्याला))?(?=$|[\s,.;:(])/i;
export type Line = { name: string; amount?: string; /** "a month", under the amount. */ per?: string; note?: string };
/** "**One online order**: about ₹1,210 a month, the largest of them" as a row: its name, its amount, and the reason under it. */
export function rowOf(b: Block): Line | undefined {
  if (b.is !== 'item') return undefined;
  const all = flat(b);
  const named = b.spans[0]?.bold && !/₹/.test(b.spans[0].text) ? b.spans[0].text : /^([^:₹]{2,48}):\s/.exec(all)?.[1];
  if (!named) return undefined;
  const rest = all.slice(named.length).replace(/^[\s:,.]+/, '');
  const [whole = '', amount, per] = AMOUNT.exec(rest) ?? [];
  const note = rest.slice(whole.length).replace(/^[\s:,.;]+/, '').replace(/^\((.*)\)\.?$/, '$1').replace(/^([^.।]*)[.।]$/, '$1').trim();
  return { name: named.replace(/[:,.\s]+$/, ''), ...(amount && { amount }), ...(per && { per }), ...(note && { note: note.charAt(0).toUpperCase() + note.slice(1) }) };
}
const flat = (b: Block) => b.spans.map((s) => s.text).join('');
/** Without marks, for a sentence that is kept, sent back or compared. */
/** An amount with its commas in odd places, "₹1,3731", as India writes it. */
/** "Our month" is theirs: he has none. */
const THEIRS: [RegExp, string][] = [[/आमच(?=[ाीें]|्या)/g, 'तुमच'], [/हमार(?=[ाीे])/g, 'आपक'], [/\bhamar(?=[aie]\b)/g, 'aapk'], [/\bHamar(?=[aie]\b)/g, 'Aapk'],
  // What is free is extra and never "faltu", useless. And he speaks to them, not of them.
  [/(₹[\d,]+\**(?: \w+){0,2}) faltu\b/g, '$1 extra'], [/(^|[.!?\n]\s*)They (?=(?:have |had )?(?:spent|paid|saved|set aside)\b)/g, '$1You ']];
export const tidied = (all: string) => THEIRS.reduce((s, [mine, yours]) => s.replace(mine, yours), all).replace(/₹(\s?)(\d[\d,]*,[\d,]*\d)(?![\d.]*\d)/g, (all, gap: string, n: string) => (Number(n.replaceAll(',', '')) ? `₹${gap}${rupees(Number(n.replaceAll(',', ''))).slice(1)}` : all));
export const plainOf = (say: string) => blocksOf(say).map(flat).join('\n');
const [ROWS, ROW_WORDS] = [4, 14];
/** The part worth hearing: the sentences, and what each row of a list is, since the steps of a plan are the answer. A reason under a row is for the eyes. */
export function aloudOf(say: string): string {
  const all = blocksOf(say);
  const list = all.findIndex((b) => b.is === 'item');
  if (list < 0 || !meaning.on) return (list > 0 ? all.slice(0, list) : all).map(flat).join(' ').replace(/:$/, '.');
  const rows = all.slice(list).filter((b) => b.is === 'item').slice(0, ROWS).map((b) => {
    const row = rowOf(b);
    const text = (row ? [row.name, [row.amount, row.per].filter(Boolean).join(' ')].filter(Boolean).join(': ') : flat(b)).replace(/[.।\s]+$/, '');
    // Half a row could lose the word that says what its amount is.
    return row || text.split(/\s+/).length <= ROW_WORDS ? text : /^[^.।;]+/.exec(text)![0];
  });
  return [...all.slice(0, list).map(flat), `${rows.join('; ')}${/[\u0900-\u097f]/.test(rows.join('')) && /।/.test(say) ? '।' : '.'}`].filter((x) => x.length > 1).join(' ');
}
export const wordsIn = (say: string) => plainOf(say).split(/\s+/).filter(Boolean).length;
/** Cut after a whole sentence or a whole line, never in the middle of one. */
export function cutTo(say: string, most: number): string {
  if (wordsIn(say) <= most) return say;
  const out: string[] = [];
  let n = 0;
  for (const line of say.split('\n')) {
    const words = wordsIn(line);
    if (n + words <= most) { out.push(line); n += words; continue; }
    if (line.startsWith('- ') || n) break;
    let kept = '';
    for (const s of line.match(/[^.!?।]+(?:[.!?।]+(?=\s|$|\*)|[.](?=\S)|$)+\**\s*/g) ?? []) { if (wordsIn(kept + s) > most) break; kept += s; }
    out.push((kept.match(/\*\*/g)?.length ?? 0) % 2 ? kept.replace(/\*\*/g, '') : kept);
    break;
  }
  return out.join('\n').trim();
}
