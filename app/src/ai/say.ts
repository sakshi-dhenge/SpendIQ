import type { Ledger } from '../core/ask.ts';
import { rupees } from '../core/format.ts';
import { placeFor } from '../core/merchants.ts';
import { leading, REST, sizeOf, type Drawn } from '../core/screen.ts';
import type { Lang } from '../core/types.ts';
import { partName } from '../i18n/screen.ts';
import { categoryWords, mr } from '../i18n/words.ts';
import type { Names } from './names.ts';
import { spokenText } from './spoken.ts';
import type { Brief } from './wire.ts';
import { mayBeSaid, SLOT } from './words.ts';

/** `text` is exact and for the screen. `aloud` has rounded amounts in words. It may name a person, and then `coach.speak` uses the phone's own voice. */
export type Say = { text: string; aloud: string };
type About = { brief?: Brief; drawn?: Drawn; names: Names; ledger: Ledger; lang: Lang };

/** What stands in a slot: an amount, a count, or a name with the form it takes before an ending. */
type Value = { amount: number } | { count: number } | { name: string; inside?: string; stem?: string };

function topOf(d: Drawn, l: Ledger, lang: Lang): { value: Value; amount: number } | undefined {
  if (d.as === 'list') {
    const s = l.spends.filter((x) => d.ids.includes(x.id)).sort((a, b) => b.amount - a.amount)[0];
    return s && { value: { name: placeFor(s)?.name ?? s.merchant, stem: placeFor(s)?.name ?? s.merchant }, amount: s.amount };
  }
  const top = d.as === 'split' ? d.parts[0] : undefined;
  if (d.as !== 'split' || !top || top.key === REST) return undefined;
  const budget = l.categories.find((c) => d.by === 'budget' && c.id === top.key);
  const words = budget && categoryWords(lang, budget);
  const name = partName(top, d.by, l, lang);
  // "खाना" is "खाने" and "खाणं" is "खाण्या" before an ending, which is what "on food" is made of.
  return { value: words ? { name, inside: words.inline, stem: words.on.replace(/ ?(पर|वर)$/, '') } : { name, ...(d.by !== 'budget' && { stem: name }) }, amount: top.amount };
}

function valueOf(slot: string, { brief, drawn: d, names, ledger, lang }: About): Value | undefined {
  const [ref, field] = slot.split('.');
  if (ref === 'goal') {
    const { goal } = brief ?? {};
    return !goal ? undefined : field === 'left' ? { amount: goal.target - goal.saved } : field || !ledger.goal.name.trim() ? undefined : { name: ledger.goal.name, stem: ledger.goal.name };
  }
  const budget = brief?.budgets.find((b) => b.ref === ref);
  if (budget) return field === 'left' ? { amount: budget.left } : field === 'spent' ? { amount: budget.spent } : undefined;
  const place = brief?.places.find((p) => p.ref === ref);
  if (place) {
    if (field === 'now') return { amount: place.now };
    if (field === 'times') return { count: place.times };
    // Nothing is said about a month we haven't seen whole.
    if (field === 'last') return sawLastMonth(brief!) ? { amount: place.last } : undefined;
    const name = names.real.get(place.who) ?? place.who;
    return field ? undefined : { name, stem: name };
  }
  if (!d) return undefined;
  if (slot === 'top' || slot === 'top.amount') { const top = topOf(d, ledger, lang); return top && (slot === 'top' ? top.value : { amount: top.amount }); }
  if (d.as === 'sum') return slot === 'answer' ? (d.unit ? { count: leading(d) } : { amount: leading(d) }) : !d.count ? undefined : slot === 'total' ? { amount: d.amount } : slot === 'count' ? { count: d.count } : undefined;
  if (d.as === 'versus') {
    const [a, b] = d.slices.map((x) => sizeOf(x, d.show));
    const size = (n: number): Value => (d.show === 'times' ? { count: n } : { amount: n });
    return slot === 'total' ? size(a) : !d.whole ? undefined : slot === 'before' ? size(b) : slot === 'diff' ? size(Math.abs(a - b)) : undefined;
  }
  return slot === 'total' ? { amount: d.amount } : slot === 'count' ? { count: d.as === 'list' ? d.ids.length : d.count } : undefined;
}
const sawLastMonth = ({ today, months }: Brief) => { const [y, m] = today.split('-').map(Number); return months[0]?.month === (m > 1 ? `${y}-${String(m - 1).padStart(2, '0')}` : `${y - 1}-12`); };

/** What may follow a slot and bends the word before it. */
const ENDS: Record<Lang, RegExp> = {
  'en-IN': /^(?!)/,
  'hi-IN': /^ ?(में|का|की|के|से|को|पर|ने|तक)(?=[\s,.।!?]|$)/,
  'mr-IN': /^ ?(मध्ये|मधून|साठी|पेक्षा|पर्यंत|वरचा|वरची|वरचे|वरचं|वर|ला|चं|चे|चा|ची|च्या|ने|नी|त)(?=[\s,.।!?]|$)/,
};
const MORE = /\b(more|higher|up|zyada|jyada|jast)\b|ज़्यादा|ज्यादा|जास्त|बढ़|वाढ/i;
const LESS = /\b(less|lower|down|fewer|kam|kami)\b|(^|\s)कमी?(?=[\s,.।!?]|$)|घट/i;

/** Puts the real names and amounts into the model's sentence. Undefined when it breaks a rule, and then the phone uses its own. */
export function fill(sentence: string | undefined, about: About): Say | undefined {
  const { lang, drawn: d } = about;
  const said = sentence?.trim();
  if (!said || !mayBeSaid(said, d ? 'picture' : 'nothing')) return undefined;
  const words = said.replace(SLOT, ' ');
  if (said.includes('{diff}') && d?.as === 'versus' && MORE.test(words) !== LESS.test(words) && MORE.test(words) !== sizeOf(d.slices[0], d.show) > sizeOf(d.slices[1], d.show)) return undefined;

  let text = '';
  let rest = said;
  const next = () => new RegExp(SLOT.source).exec(rest);
  for (let m = next(); m; m = next()) {
    const value = valueOf(m[1], about);
    // "₹0 left" and "₹-300 left" are never what a sentence meant.
    if (!value || ('amount' in value && value.amount <= 0) || ('count' in value && value.count < 2)) return undefined;
    text += rest.slice(0, m.index);
    rest = rest.slice(m.index + m[0].length);
    const end = ENDS[lang].exec(rest);
    if (!end && /^[\p{L}\p{M}]/u.test(rest)) return undefined;
    if (end) rest = rest.slice(end[0].length);
    const ending = (word: string) => (!end ? word : lang === 'mr-IN' ? mr(word, end[1]) : `${word} ${end[1]}`);
    if ('name' in value) {
      if (end && !value.stem) return undefined;
      text += end ? ending(value.stem!) : text ? value.inside ?? value.name : value.name;
    } else text += ending('amount' in value ? rupees(value.amount) : String(value.count));
  }
  text += rest;
  text = text.charAt(0).toUpperCase() + text.slice(1);
  return { text, aloud: spokenText(text, lang) ?? text };
}
